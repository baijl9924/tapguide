import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type PointerEvent,
} from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Eraser,
  ImagePlus,
  Mic,
  Play,
  Plus,
  Printer,
  RotateCcw,
  Share2,
  ShieldAlert,
  Square,
  Target,
  Trash2,
  Undo2,
  Volume2,
  Wand2,
} from 'lucide-react';
import {
  clampTarget,
  computeContainRect,
  screenToImagePoint,
  screenToImagePointClamped,
  targetToScreenCircle,
} from '../core/geometry';
import { normalizeStepText, RECOMMENDED_MAX_TEXT_LENGTH } from '../core/serialization';
import {
  CURRENT_SCHEMA_VERSION,
  type Size,
  type Step,
  type Tutorial,
} from '../core/types';
import { BUILTIN_TEMPLATES } from '../data/templates';
import {
  playStepVoice,
  speakChineseText,
  stopAllVoice,
  unlockAudioOnGesture,
} from '../services/audio';
import {
  applyMosaicToImage,
  compressImageFile,
  isRecordingSupported,
  MAX_RECORDING_SECONDS,
  VoiceRecorderSession,
  type MosaicBrushPoint,
} from '../services/media';

interface CreatorStudioViewProps {
  initialTutorial?: Tutorial | null;
  onBack: () => void;
  onSave: (tutorial: Tutorial) => Promise<Tutorial>;
  onPreviewElder: (tutorial: Tutorial) => void;
  onOpenPrint: (tutorial: Tutorial) => void;
  onOpenShare: (tutorial: Tutorial) => void;
}

type EditorTool = 'target' | 'mosaic';

const QUICK_PHRASES = [
  '点右下角的「我」',
  '点右上角绿色「发送」',
  '点这里确认',
  '点这个绿色按钮',
  '点屏幕最底下按钮',
  '往下滑找到这一项',
];

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function makeBlankDraft(initial?: Tutorial | null): Tutorial {
  if (initial) {
    return {
      ...initial,
      id: initial.isTemplate ? createId('tut') : initial.id,
      isTemplate: false,
      title: initial.isTemplate ? `${initial.title}（我的定制版）` : initial.title,
      steps: initial.steps.map((s) => ({ ...s, target: { ...s.target } })),
    };
  }
  return {
    id: createId('tut'),
    version: CURRENT_SCHEMA_VERSION,
    title: '',
    subtitle: '跟着红圈点，点错了也不会扣费',
    createdAt: Date.now(),
    isTemplate: false,
    steps: [],
  };
}

export function CreatorStudioView({
  initialTutorial,
  onBack,
  onSave,
  onPreviewElder,
  onOpenPrint,
  onOpenShare,
}: CreatorStudioViewProps) {
  const [draft, setDraft] = useState<Tutorial>(() => makeBlankDraft(initialTutorial));
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [tool, setTool] = useState<EditorTool>('target');
  const [isDraggingTarget, setIsDraggingTarget] = useState(false);
  const [isDrawingMosaic, setIsDrawingMosaic] = useState(false);
  const [mosaicPreviewPoints, setMosaicPreviewPoints] = useState<MosaicBrushPoint[]>([]);
  const [originalImages, setOriginalImages] = useState<Record<string, string>>({});
  const [uploadStatus, setUploadStatus] = useState<string>('');
  const [saveToast, setSaveToast] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [canvasSize, setCanvasSize] = useState<Size>({ width: 0, height: 0 });
  const [naturalSize, setNaturalSize] = useState<Size>({ width: 540, height: 960 });

  // Voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [micLevel, setMicLevel] = useState(0);
  const [isPlayingVoice, setIsPlayingVoice] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasBoxRef = useRef<HTMLDivElement | null>(null);
  const recorderRef = useRef<VoiceRecorderSession | null>(null);
  const recordIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeMosaicPointsRef = useRef<MosaicBrushPoint[]>([]);

  const currentStep = draft.steps[activeIndex];
  const recordingAvailable = isRecordingSupported();

  // Measure canvas container synchronously before first paint to avoid blank frame
  useLayoutEffect(() => {
    const el = canvasBoxRef.current;
    if (!el) return;
    const sync = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        setCanvasSize({ width: el.clientWidth, height: el.clientHeight });
      }
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(el);
    window.addEventListener('resize', sync);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', sync);
    };
  }, [draft.steps.length, activeIndex]);

  useEffect(() => {
    if (!currentStep) return;
    setNaturalSize({
      width: currentStep.imageWidth || 540,
      height: currentStep.imageHeight || 960,
    });
  }, [currentStep]);

  useEffect(() => {
    return () => {
      stopAllVoice();
      recorderRef.current?.cancel();
      if (recordIntervalRef.current) clearInterval(recordIntervalRef.current);
    };
  }, []);

  const renderedRect = useMemo(() => {
    const pad = 12;
    const inner = {
      width: Math.max(0, canvasSize.width - pad * 2),
      height: Math.max(0, canvasSize.height - pad * 2),
    };
    const raw = computeContainRect(inner, naturalSize);
    return {
      x: raw.x + pad,
      y: raw.y + pad,
      width: raw.width,
      height: raw.height,
    };
  }, [canvasSize, naturalSize]);

  const screenCircle = useMemo(() => {
    if (!currentStep || renderedRect.width <= 0) return null;
    return targetToScreenCircle(currentStep.target, renderedRect);
  }, [currentStep, renderedRect]);

  const updateCurrentStep = (patch: Partial<Step>) => {
    setDraft((prev) => ({
      ...prev,
      steps: prev.steps.map((s, idx) =>
        idx === activeIndex ? { ...s, ...patch } : s,
      ),
    }));
  };

  const handleUploadFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;

    setErrorMsg('');
    setUploadStatus(`正在智能压缩 ${files.length} 张截图…`);
    try {
      const newSteps: Step[] = [];
      let totalSavedKB = 0;

      for (const file of files) {
        const compressed = await compressImageFile(file, 1280);
        totalSavedKB += Math.max(0, compressed.originalKB - compressed.compressedKB);
        newSteps.push({
          id: createId('step'),
          imageId: createId('img'),
          imageDataUrl: compressed.dataUrl,
          imageWidth: compressed.width,
          imageHeight: compressed.height,
          target: { x: 0.5, y: 0.5, r: 0.11 },
          text: `点红圈里的按钮`,
        });
      }

      setDraft((prev) => {
        const startIdx = prev.steps.length;
        setActiveIndex(startIdx);
        return {
          ...prev,
          title: prev.title || '给爸妈的手机操作教程',
          steps: [...prev.steps, ...newSteps],
        };
      });

      setUploadStatus(
        `已添加 ${newSteps.length} 步（自动优化至 ≤1280px${totalSavedKB > 0 ? `，省下 ${totalSavedKB} KB` : ''}）`,
      );
      setTimeout(() => setUploadStatus(''), 3500);
    } catch (err) {
      setUploadStatus('');
      setErrorMsg(err instanceof Error ? err.message : '图片处理失败，请重试');
    }
  };

  const handleLoadTemplateIntoEditor = (tpl: Tutorial) => {
    setErrorMsg('');
    setDraft(makeBlankDraft(tpl));
    setActiveIndex(0);
    setSaveToast(`已载入「${tpl.title}」，您可以自由拖动红圈、改大白话或录方言！`);
    setTimeout(() => setSaveToast(''), 3500);
  };

  const handleMoveStep = (idx: number, delta: -1 | 1) => {
    const targetIdx = idx + delta;
    if (targetIdx < 0 || targetIdx >= draft.steps.length) return;
    setDraft((prev) => {
      const next = [...prev.steps];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return { ...prev, steps: next };
    });
    setActiveIndex(targetIdx);
  };

  const handleDeleteStep = (idx: number) => {
    setDraft((prev) => {
      const next = prev.steps.filter((_, i) => i !== idx);
      setActiveIndex(Math.max(0, Math.min(idx, next.length - 1)));
      return { ...prev, steps: next };
    });
  };

  /* Canvas Pointer Interaction: Target Placement / Drag OR Mosaic Brush */
  const getCanvasLocalPoint = (e: PointerEvent<HTMLDivElement>) => {
    const box = canvasBoxRef.current?.getBoundingClientRect();
    if (!box) return null;
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  };

  const handleCanvasPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (!currentStep) return;
    const localPt = getCanvasLocalPoint(e);
    if (!localPt) return;

    if (tool === 'target') {
      const norm = screenToImagePointClamped(localPt, renderedRect);
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsDraggingTarget(true);
      updateCurrentStep({
        target: clampTarget({ ...currentStep.target, x: norm.x, y: norm.y }),
      });
    } else if (tool === 'mosaic') {
      const norm = screenToImagePoint(localPt, renderedRect);
      if (!norm) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsDrawingMosaic(true);
      const pt: MosaicBrushPoint = { x: norm.x, y: norm.y, r: 0.055 };
      activeMosaicPointsRef.current = [pt];
      setMosaicPreviewPoints([pt]);
    }
  };

  const handleCanvasPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!currentStep) return;
    const localPt = getCanvasLocalPoint(e);
    if (!localPt) return;

    if (tool === 'target' && isDraggingTarget) {
      const norm = screenToImagePointClamped(localPt, renderedRect);
      updateCurrentStep({
        target: clampTarget({ ...currentStep.target, x: norm.x, y: norm.y }),
      });
    } else if (tool === 'mosaic' && isDrawingMosaic) {
      const norm = screenToImagePoint(localPt, renderedRect);
      if (!norm) return;
      const pt: MosaicBrushPoint = { x: norm.x, y: norm.y, r: 0.055 };
      activeMosaicPointsRef.current = [...activeMosaicPointsRef.current, pt];
      setMosaicPreviewPoints(activeMosaicPointsRef.current);
    }
  };

  const handleCanvasPointerUp = async () => {
    if (isDraggingTarget) {
      setIsDraggingTarget(false);
    }
    if (isDrawingMosaic && currentStep?.imageDataUrl) {
      setIsDrawingMosaic(false);
      const pointsToBake = activeMosaicPointsRef.current;
      activeMosaicPointsRef.current = [];
      setMosaicPreviewPoints([]);

      if (pointsToBake.length > 0) {
        // Backup original image once per step for easy undo
        if (!originalImages[currentStep.id]) {
          setOriginalImages((prev) => ({
            ...prev,
            [currentStep.id]: currentStep.imageDataUrl || '',
          }));
        }
        try {
          const baked = await applyMosaicToImage(
            currentStep.imageDataUrl,
            pointsToBake,
          );
          updateCurrentStep({
            imageDataUrl: baked.dataUrl,
            imageWidth: baked.width,
            imageHeight: baked.height,
          });
        } catch {
          setErrorMsg('马赛克打码失败，请重试');
        }
      }
    }
  };

  const handleUndoMosaic = () => {
    if (!currentStep) return;
    const backup = originalImages[currentStep.id];
    if (!backup) return;
    updateCurrentStep({ imageDataUrl: backup });
    setOriginalImages((prev) => {
      const copy = { ...prev };
      delete copy[currentStep.id];
      return copy;
    });
  };

  /* Dialect Voice Recorder */
  const handleStartRecord = async () => {
    setErrorMsg('');
    stopAllVoice();
    const session = new VoiceRecorderSession();
    recorderRef.current = session;
    setRecordSeconds(0);
    setMicLevel(0);

    try {
      await session.start({
        maxSeconds: MAX_RECORDING_SECONDS,
        onLevel: (lvl) => setMicLevel(lvl),
        onAutoStop: (result) => {
          setIsRecording(false);
          if (recordIntervalRef.current) clearInterval(recordIntervalRef.current);
          updateCurrentStep({
            audioId: createId('aud'),
            audioDataUrl: result.audioDataUrl,
            audioDurationSec: result.durationSec,
          });
        },
      });
      setIsRecording(true);
      recordIntervalRef.current = setInterval(() => {
        setRecordSeconds((s) => Math.min(MAX_RECORDING_SECONDS, s + 1));
      }, 1000);
    } catch (err) {
      setIsRecording(false);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : '无法访问麦克风，您可以直接写大白话，演练时会自动慢速朗读',
      );
    }
  };

  const handleStopRecord = async () => {
    if (recordIntervalRef.current) {
      clearInterval(recordIntervalRef.current);
      recordIntervalRef.current = null;
    }
    setIsRecording(false);
    setMicLevel(0);
    const res = await recorderRef.current?.stop();
    if (res) {
      updateCurrentStep({
        audioId: createId('aud'),
        audioDataUrl: res.audioDataUrl,
        audioDurationSec: res.durationSec,
      });
    }
  };

  /* Save / Validate & Dispatch */
  const buildReadyTutorial = (): Tutorial | null => {
    setErrorMsg('');
    if (draft.steps.length === 0) {
      setErrorMsg('请先上传至少 1 张手机截图，或套用下方内置模板开始制作');
      return null;
    }
    const cleanTitle = draft.title.trim() || '给爸妈的手机操作教程';
    const cleanSteps = draft.steps.map((s, idx) => ({
      ...s,
      text: s.text.trim() || `点第 ${idx + 1} 步红圈位置`,
      target: clampTarget(s.target),
    }));
    return {
      ...draft,
      title: cleanTitle,
      steps: cleanSteps,
      updatedAt: Date.now(),
    };
  };

  const persistAndRun = async (after?: (saved: Tutorial) => void) => {
    const ready = buildReadyTutorial();
    if (!ready) return;
    const saved = await onSave(ready);
    setDraft(saved);
    if (after) {
      after(saved);
    } else {
      setSaveToast('已保存到「我的教程库」');
      setTimeout(() => setSaveToast(''), 2500);
    }
  };

  const textMeta = currentStep
    ? normalizeStepText(currentStep.text)
    : { text: '', length: 0, isLong: false };

  return (
    <div className="min-h-screen bg-[#FAF6F0] pb-14 text-[#1C1917]">
      {/* Hidden Multi-Image File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleUploadFiles}
        className="hidden"
      />

      {/* Sticky Top Header */}
      <header className="sticky top-0 z-30 border-b border-[#E8DFD3] bg-white/95 px-4 py-3 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => {
                stopAllVoice();
                onBack();
              }}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#E2D8C8] bg-white px-3.5 text-sm font-bold text-[#1C1917] transition hover:bg-[#FAF6F0]"
            >
              <ArrowLeft className="h-4 w-4" />
              首页
            </button>

            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
              placeholder="输入教程标题，如：教爸妈给家里交电费"
              className="min-w-[180px] flex-1 rounded-xl border border-[#E2D8C8] bg-[#FAF6F0] px-3.5 py-2.5 text-base font-extrabold text-[#1C1917] placeholder:font-medium placeholder:text-[#A8A29E] focus:border-[#E0533C] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void persistAndRun((saved) => onPreviewElder(saved))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2D8C8] bg-white px-4 text-sm font-extrabold text-[#1C1917] transition hover:bg-[#FAF6F0]"
            >
              <Play className="h-4 w-4 text-[#E0533C]" />
              长辈视角试玩
            </button>

            <button
              type="button"
              onClick={() => void persistAndRun((saved) => onOpenPrint(saved))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2D8C8] bg-white px-4 text-sm font-extrabold text-[#1C1917] transition hover:bg-[#FAF6F0]"
            >
              <Printer className="h-4 w-4" />
              A4 折页
            </button>

            <button
              type="button"
              onClick={() => void persistAndRun((saved) => onOpenShare(saved))}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#E0533C] px-5 text-sm font-extrabold text-white shadow-md shadow-[#E0533C]/25 transition hover:bg-[#C8422C]"
            >
              <Share2 className="h-4 w-4" />
              生成与交付
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-4">
        {/* Mandatory Privacy Reminder Banner */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-950">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600" />
            <span>
              <strong>隐私提醒：</strong>
              上传截图前请注意遮住<strong>手机号、账户余额、身份证号</strong>等个人信息，也可在画布上方切换「马赛克打码笔」直接本地涂抹（截图仅保存在您本机，不上传云端）。
            </span>
          </div>
          {uploadStatus && (
            <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-extrabold text-emerald-800">
              {uploadStatus}
            </span>
          )}
          {saveToast && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3 py-1 text-xs font-extrabold text-white">
              <Check className="h-3.5 w-3.5" />
              {saveToast}
            </span>
          )}
        </div>

        {errorMsg && (
          <div className="mb-4 flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* Empty State: 30-second Fast Start */}
        {draft.steps.length === 0 ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border-2 border-dashed border-[#D6C8B8] bg-white p-8 text-center shadow-xs lg:col-span-7">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-[#FFF1EE] text-[#E0533C]">
                <ImagePlus className="h-10 w-10" />
              </div>
              <h2 className="mt-5 text-2xl font-black text-[#1C1917]">
                第一步：上传几张手机截图
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#57534E]">
                支持一次多选 2~6 张手机操作截图，系统会自动压缩到长边 1280px 以内，体积小、离线打得开。
              </p>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-6 inline-flex min-h-[56px] items-center justify-center gap-2 rounded-2xl bg-[#E0533C] px-8 text-lg font-extrabold text-white shadow-lg shadow-[#E0533C]/25 transition hover:bg-[#C8422C]"
              >
                <ImagePlus className="h-5 w-5" />
                选择手机截图（支持多选）
              </button>

              <p className="mt-4 text-xs text-[#78716C]">
                支持 PNG / JPG / WebP · 全程本地浏览器处理，安全无泄露
              </p>
            </div>

            <div className="rounded-3xl border border-[#E8DFD3] bg-white p-6 lg:col-span-5">
              <div className="flex items-center gap-2 text-base font-extrabold text-[#1C1917]">
                <Wand2 className="h-5 w-5 text-[#E0533C]" />
                手头没有截图？直接套用模板秒体验制作端
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#78716C]">
                点下面任意一套模板载入画布，立即体验拖动红圈、马赛克打码、录方言语音和导出离线 HTML / A4 折页：
              </p>

              <div className="mt-4 space-y-2.5">
                {BUILTIN_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleLoadTemplateIntoEditor(tpl)}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#E8DFD3] bg-[#FAF6F0] p-3 text-left transition hover:border-[#E0533C] hover:bg-[#FFF5F2]"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-extrabold text-[#1C1917]">
                        {tpl.title}
                      </div>
                      <div className="mt-0.5 text-xs text-[#78716C]">
                        {tpl.category} · {tpl.steps.length} 张示意图
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-extrabold text-[#E0533C] shadow-xs">
                      载入编辑
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Active 3-Column Studio Workspace */
          <div className="grid gap-5 lg:grid-cols-12">
            {/* LEFT RAIL: Steps Order Manager */}
            <aside className="rounded-3xl border border-[#E8DFD3] bg-white p-4 lg:col-span-3">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#1C1917]">
                  操作步骤（共 {draft.steps.length} 步）
                </h2>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#FFF1EE] px-2.5 py-1.5 text-xs font-extrabold text-[#C8422C] transition hover:bg-[#FFE3DC]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  加截图
                </button>
              </div>

              <div className="space-y-2.5">
                {draft.steps.map((step, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <div
                      key={step.id}
                      onClick={() => setActiveIndex(idx)}
                      className={`group flex cursor-pointer items-center gap-2.5 rounded-2xl border p-2.5 transition ${
                        isActive
                          ? 'border-[#E0533C] bg-[#FFF5F2] shadow-xs'
                          : 'border-[#E8DFD3] bg-[#FAF6F0]/60 hover:bg-[#FAF6F0]'
                      }`}
                    >
                      <div className="relative h-16 w-10 shrink-0 overflow-hidden rounded-lg border border-[#D6CCC2] bg-[#1C1917]">
                        {step.imageDataUrl && (
                          <img
                            src={step.imageDataUrl}
                            alt={`步骤 ${idx + 1}`}
                            className="h-full w-full object-contain"
                          />
                        )}
                        <span
                          style={{
                            left: `${step.target.x * 100}%`,
                            top: `${step.target.y * 100}%`,
                          }}
                          className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-[#EF4444]"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-md bg-[#1C1917] px-1.5 py-0.5 text-[10px] font-black text-white">
                            第 {idx + 1} 步
                          </span>
                          {step.audioDataUrl && (
                            <span className="inline-flex items-center gap-0.5 rounded-md bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                              <Mic className="h-2.5 w-2.5" />
                              原声
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-xs font-bold text-[#1C1917]">
                          {step.text || '（未填提示语）'}
                        </p>
                      </div>

                      <div
                        className="flex flex-col gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveStep(idx, -1)}
                          className="rounded p-1 text-[#78716C] hover:bg-white hover:text-[#1C1917] disabled:opacity-30"
                          aria-label="上移步骤"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.steps.length - 1}
                          onClick={() => handleMoveStep(idx, 1)}
                          className="rounded p-1 text-[#78716C] hover:bg-white hover:text-[#1C1917] disabled:opacity-30"
                          aria-label="下移步骤"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteStep(idx)}
                          className="rounded p-1 text-[#A8A29E] hover:bg-red-50 hover:text-red-600"
                          aria-label="删除步骤"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#D6C8B8] text-sm font-bold text-[#57534E] transition hover:border-[#E0533C] hover:text-[#E0533C]"
              >
                <ImagePlus className="h-4 w-4" />
                上传下一张截图
              </button>
            </aside>

            {/* CENTER: Interactive Target & Mosaic Canvas */}
            <section className="flex flex-col rounded-3xl border border-[#E8DFD3] bg-white p-4 lg:col-span-5">
              {/* Tool Selector & Radius Control */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex rounded-xl bg-[#F3ECE2] p-1">
                  <button
                    type="button"
                    onClick={() => setTool('target')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                      tool === 'target'
                        ? 'bg-[#E0533C] text-white shadow-xs'
                        : 'text-[#57534E]'
                    }`}
                  >
                    <Target className="h-3.5 w-3.5" />
                    点一下放红圈
                  </button>
                  <button
                    type="button"
                    onClick={() => setTool('mosaic')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold transition ${
                      tool === 'mosaic'
                        ? 'bg-[#1C1917] text-white shadow-xs'
                        : 'text-[#57534E]'
                    }`}
                  >
                    <Eraser className="h-3.5 w-3.5" />
                    马赛克打码笔
                  </button>
                </div>

                {currentStep && originalImages[currentStep.id] && (
                  <button
                    type="button"
                    onClick={handleUndoMosaic}
                    className="inline-flex items-center gap-1 rounded-lg border border-[#E2D8C8] px-2.5 py-1.5 text-xs font-bold text-[#57534E] hover:bg-[#FAF6F0]"
                  >
                    <Undo2 className="h-3.5 w-3.5" />
                    撤回打码
                  </button>
                )}
              </div>

              {/* Interactive Phone Stage */}
              <div
                ref={canvasBoxRef}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={() => void handleCanvasPointerUp()}
                onPointerCancel={() => void handleCanvasPointerUp()}
                data-testid="creator-canvas"
                className={`relative h-[500px] w-full overflow-hidden rounded-2xl bg-[#181614] select-none touch-none ${
                  tool === 'mosaic' ? 'cursor-cell' : 'cursor-crosshair'
                }`}
              >
                {currentStep && renderedRect.width > 0 && (
                  <img
                    src={currentStep.imageDataUrl}
                    alt="当前步骤截图"
                    draggable={false}
                    onLoad={(e) => {
                      const img = e.currentTarget;
                      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                        setNaturalSize({
                          width: img.naturalWidth,
                          height: img.naturalHeight,
                        });
                      }
                    }}
                    style={{
                      left: `${renderedRect.x}px`,
                      top: `${renderedRect.y}px`,
                      width: `${renderedRect.width}px`,
                      height: `${renderedRect.height}px`,
                    }}
                    className="pointer-events-none absolute rounded-xl shadow-lg"
                  />
                )}

                {/* Live Mosaic Stroke Preview */}
                {mosaicPreviewPoints.map((pt, i) => (
                  <div
                    key={i}
                    style={{
                      left: `${renderedRect.x + pt.x * renderedRect.width}px`,
                      top: `${renderedRect.y + pt.y * renderedRect.height}px`,
                      width: `${Math.max(20, pt.r * Math.min(renderedRect.width, renderedRect.height) * 2)}px`,
                      height: `${Math.max(20, pt.r * Math.min(renderedRect.width, renderedRect.height) * 2)}px`,
                    }}
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/55 backdrop-blur-sm"
                  />
                ))}

                {/* Interactive Red Target Ring */}
                {screenCircle && (
                  <div
                    data-testid="creator-red-circle"
                    style={{
                      left: `${screenCircle.cx}px`,
                      top: `${screenCircle.cy}px`,
                      width: `${Math.max(40, screenCircle.radiusPx * 2)}px`,
                      height: `${Math.max(40, screenCircle.radiusPx * 2)}px`,
                    }}
                    className={`tg-ring-base pointer-events-none absolute flex items-center justify-center rounded-full border-4 border-[#EF4444] bg-[#EF4444]/18 ${
                      tool === 'target' ? 'tg-ring-breathe opacity-100' : 'opacity-45'
                    }`}
                  >
                    <span className="h-3 w-3 rounded-full bg-[#EF4444] ring-2 ring-white" />
                  </div>
                )}
              </div>

              {/* Unobstructed Canvas Helper Bar */}
              <p className="mt-2 text-center text-xs font-bold text-[#78716C]">
                {tool === 'target'
                  ? '💡 在上方截图中点击或拖动，把红圈套住爸妈要点的按钮'
                  : '🧱 在手机号 / 余额区域涂抹，松手自动永久打码保护隐私'}
              </p>

              {/* Circle Size Slider */}
              {currentStep && (
                <div className="mt-3 flex items-center gap-3 rounded-2xl bg-[#FAF6F0] px-4 py-2.5">
                  <span className="shrink-0 text-xs font-extrabold text-[#44403C]">
                    红圈大小
                  </span>
                  <input
                    type="range"
                    min={0.05}
                    max={0.24}
                    step={0.005}
                    value={currentStep.target.r}
                    onChange={(e) =>
                      updateCurrentStep({
                        target: clampTarget({
                          ...currentStep.target,
                          r: Number(e.target.value),
                        }),
                      })
                    }
                    className="h-2 flex-1 cursor-pointer accent-[#E0533C]"
                  />
                  <span className="w-12 text-right text-xs font-black text-[#E0533C]">
                    {Math.round(currentStep.target.r * 100)}%
                  </span>
                </div>
              )}
            </section>

            {/* RIGHT PANEL: Plain Language Instruction + Dialect Recorder */}
            {currentStep && (
              <section className="space-y-4 lg:col-span-4">
                {/* Step Plain Language Card */}
                <div className="rounded-3xl border border-[#E8DFD3] bg-white p-5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="step-prompt-input"
                      className="text-base font-extrabold text-[#1C1917]"
                    >
                      第 {activeIndex + 1} 步大白话提示
                    </label>
                    <span
                      className={`text-xs font-bold ${
                        textMeta.isLong ? 'text-amber-600' : 'text-[#78716C]'
                      }`}
                    >
                      {textMeta.length} / {RECOMMENDED_MAX_TEXT_LENGTH} 字
                    </span>
                  </div>

                  <textarea
                    id="step-prompt-input"
                    rows={3}
                    value={currentStep.text}
                    onChange={(e) => updateCurrentStep({ text: e.target.value })}
                    placeholder="像跟爸妈聊天一样写一句大白话，如：点右下角的「我」"
                    className="mt-2.5 w-full resize-none rounded-2xl border border-[#E2D8C8] bg-[#FAF6F0] p-3.5 text-lg font-bold text-[#1C1917] placeholder:text-sm placeholder:font-medium placeholder:text-[#A8A29E] focus:border-[#E0533C] focus:bg-white focus:outline-none"
                  />

                  {textMeta.isLong && (
                    <p className="mt-1.5 text-xs font-bold text-amber-700">
                      💡 提示语稍长（超过 20 字），建议精简成一句大白话，爸妈大字版一眼就能读完！
                    </p>
                  )}

                  {/* Quick Phrase Chips */}
                  <div className="mt-3">
                    <div className="mb-1.5 text-xs font-bold text-[#78716C]">
                      一键填入常用大白话：
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_PHRASES.map((phrase) => (
                        <button
                          key={phrase}
                          type="button"
                          onClick={() => updateCurrentStep({ text: phrase })}
                          className="rounded-xl border border-[#E8DFD3] bg-[#FAF6F0] px-2.5 py-1 text-xs font-bold text-[#44403C] transition hover:border-[#E0533C] hover:text-[#C8422C]"
                        >
                          {phrase}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Dialect Voice Recording Card */}
                <div className="rounded-3xl border border-[#E8DFD3] bg-white p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-extrabold text-[#1C1917]">
                      录一句自己的方言语音（可选）
                    </h3>
                    <span className="rounded-full bg-[#FAF6F0] px-2.5 py-0.5 text-xs font-bold text-[#78716C]">
                      最长 {MAX_RECORDING_SECONDS} 秒
                    </span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#78716C]">
                    用家乡话录一句“妈，点右下角那个我字儿”，爸妈听着比机器音亲切十倍！不录也没关系，演练时会自动慢速朗读上面的大白话。
                  </p>

                  {/* Active Recording State */}
                  {isRecording ? (
                    <div className="mt-4 rounded-2xl border border-red-200 bg-red-50 p-4">
                      <div className="flex items-center justify-between text-sm font-extrabold text-red-700">
                        <span className="inline-flex items-center gap-2">
                          <span className="h-2.5 w-2.5 animate-ping rounded-full bg-red-600" />
                          正在录音…
                        </span>
                        <span>
                          {recordSeconds}s / {MAX_RECORDING_SECONDS}s
                        </span>
                      </div>

                      {/* Animated Level Bars */}
                      <div className="my-3 flex h-10 items-end justify-center gap-1.5">
                        {Array.from({ length: 12 }).map((_, i) => {
                          const wave = Math.max(
                            0.18,
                            Math.min(
                              1,
                              micLevel * (0.65 + ((i * 7) % 5) * 0.14) + 0.12,
                            ),
                          );
                          return (
                            <span
                              key={i}
                              style={{ height: `${Math.round(wave * 100)}%` }}
                              className="w-2 rounded-full bg-[#E0533C] transition-all duration-100"
                            />
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleStopRecord()}
                        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-extrabold text-white transition hover:bg-red-700"
                      >
                        <Square className="h-4 w-4 fill-current" />
                        录好了，停止录音
                      </button>
                    </div>
                  ) : currentStep.audioDataUrl ? (
                    /* Recorded Voice Card */
                    <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-emerald-800">
                          <Mic className="h-4 w-4" />
                          已录制子女原声（{currentStep.audioDurationSec ?? 3} 秒）
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateCurrentStep({
                              audioId: undefined,
                              audioDataUrl: undefined,
                              audioDurationSec: undefined,
                            })
                          }
                          className="text-xs font-bold text-red-600 hover:underline"
                        >
                          删除录音
                        </button>
                      </div>

                      <div className="mt-3 flex gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            unlockAudioOnGesture();
                            playStepVoice({
                              audioDataUrl: currentStep.audioDataUrl,
                              text: currentStep.text,
                              onStart: () => setIsPlayingVoice(true),
                              onEnd: () => setIsPlayingVoice(false),
                            });
                          }}
                          className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 text-sm font-extrabold text-white hover:bg-emerald-700"
                        >
                          <Volume2 className="h-4 w-4" />
                          {isPlayingVoice ? '播放中…' : '试听原声'}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleStartRecord()}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 text-sm font-bold text-emerald-800 hover:bg-emerald-100"
                        >
                          <RotateCcw className="h-4 w-4" />
                          重录
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Idle Recorder Buttons */
                    <div className="mt-4 space-y-2.5">
                      <button
                        type="button"
                        disabled={!recordingAvailable}
                        onClick={() => void handleStartRecord()}
                        className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E0533C] px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#C8422C] disabled:cursor-not-allowed disabled:bg-[#D6CCC2]"
                      >
                        <Mic className="h-4 w-4" />
                        {recordingAvailable
                          ? '开始录一句方言语音'
                          : '当前浏览器不支持录音（自动朗读文字）'}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          unlockAudioOnGesture();
                          speakChineseText(
                            `第${activeIndex + 1}步，${currentStep.text || '请先填写提示语'}`,
                            { rate: 0.78 },
                          );
                        }}
                        className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl border border-[#E2D8C8] bg-[#FAF6F0] px-4 text-xs font-extrabold text-[#44403C] transition hover:bg-[#F3ECE2]"
                      >
                        <Volume2 className="h-4 w-4 text-[#E0533C]" />
                        试听系统慢速语音朗读
                      </button>
                    </div>
                  )}
                </div>

                {/* Quick Bottom Save & Next Bar */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void persistAndRun()}
                    className="flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-2xl border border-[#E2D8C8] bg-white text-sm font-extrabold text-[#1C1917] transition hover:bg-[#FAF6F0]"
                  >
                    <Check className="h-4 w-4 text-emerald-600" />
                    仅保存草稿
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void persistAndRun((saved) => onOpenShare(saved))
                    }
                    className="flex min-h-[48px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#1C1917] text-sm font-extrabold text-white transition hover:bg-[#332E2A]"
                  >
                    <Share2 className="h-4 w-4" />
                    一键交付给爸妈
                  </button>
                </div>
              </section>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
