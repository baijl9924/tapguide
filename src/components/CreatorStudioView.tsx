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
  Circle,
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
  type TargetShape,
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
    subtitle: '第 1 遍跟着红框点，第 2 遍自己试，点错了也不扣费',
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
  const [spotlightPreview, setSpotlightPreview] = useState(true);
  const [isDraggingTarget, setIsDraggingTarget] = useState(false);
  const [isDrawingMosaic, setIsDrawingMosaic] = useState(false);
  const [mosaicPreviewPoints, setMosaicPreviewPoints] = useState<MosaicBrushPoint[]>([]);
  const [mosaicHistory, setMosaicHistory] = useState<Record<string, string[]>>({});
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

  // Synchronously measure workbench canvas before paint for instant zero-flash rendering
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
    const pad = 18;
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

  const screenTarget = useMemo(() => {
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

  const handleShapeChange = (shape: TargetShape) => {
    if (!currentStep) return;
    if (shape === 'rect') {
      updateCurrentStep({
        target: clampTarget({
          ...currentStep.target,
          shape: 'rect',
          w: currentStep.target.w ?? 0.42,
          h: currentStep.target.h ?? 0.12,
        }),
      });
    } else {
      updateCurrentStep({
        target: clampTarget({
          x: currentStep.target.x,
          y: currentStep.target.y,
          r: currentStep.target.r,
          shape: 'circle',
        }),
      });
    }
  };

  const handleUploadFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;

    setErrorMsg('');
    setUploadStatus(`正在压缩优化 ${files.length} 张截图…`);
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
          target: { x: 0.5, y: 0.5, r: 0.11, shape: 'circle' },
          text: `点红圈里的按钮`,
        });
      }

      setDraft((prev) => {
        const startIdx = prev.steps.length;
        setActiveIndex(startIdx);
        return {
          ...prev,
          title: prev.title || '给长辈的手机操作教程',
          steps: [...prev.steps, ...newSteps],
        };
      });

      setUploadStatus(
        `已添加 ${newSteps.length} 步（自动压缩至 ≤1280px${totalSavedKB > 0 ? `，省下 ${totalSavedKB} KB` : ''}）`,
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
    setSaveToast(`已载入「${tpl.title}」，可自由拖动红框、打马赛克或录家乡话！`);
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

  /* Canvas Pointer Interaction */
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
    if (isDraggingTarget) setIsDraggingTarget(false);
    if (isDrawingMosaic && currentStep?.imageDataUrl) {
      setIsDrawingMosaic(false);
      const pointsToBake = activeMosaicPointsRef.current;
      activeMosaicPointsRef.current = [];
      setMosaicPreviewPoints([]);

      if (pointsToBake.length > 0) {
        const previousImg = currentStep.imageDataUrl;
        setMosaicHistory((prev) => ({
          ...prev,
          [currentStep.id]: [...(prev[currentStep.id] ?? []), previousImg],
        }));
        try {
          const baked = await applyMosaicToImage(previousImg, pointsToBake);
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
    const stack = mosaicHistory[currentStep.id];
    if (!stack || stack.length === 0) return;
    const last = stack[stack.length - 1];
    updateCurrentStep({ imageDataUrl: last });
    setMosaicHistory((prev) => ({
      ...prev,
      [currentStep.id]: stack.slice(0, -1),
    }));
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
          : '无法访问麦克风，可直接保存大白话由系统慢速朗读',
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

  const buildReadyTutorial = (): Tutorial | null => {
    setErrorMsg('');
    if (draft.steps.length === 0) {
      setErrorMsg('请先上传至少 1 张手机截图，或套用右侧内置模板秒体验');
      return null;
    }
    const cleanTitle = draft.title.trim() || '给长辈的手机操作教程';
    const cleanSteps = draft.steps.map((s, idx) => ({
      ...s,
      text: s.text.trim() || `点第 ${idx + 1} 步红框位置`,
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
  const isRect = currentStep?.target.shape === 'rect';
  const currentUndoCount = currentStep
    ? (mosaicHistory[currentStep.id]?.length ?? 0)
    : 0;

  return (
    <div className="min-h-screen bg-[#F5F6F8] pb-14 text-[#111827]">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        onChange={handleUploadFiles}
        className="hidden"
      />

      {/* Sticky Studio Header */}
      <header className="sticky top-0 z-30 border-b border-[#E5E7EB] bg-white/95 px-4 py-3 backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => {
                stopAllVoice();
                onBack();
              }}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-3.5 text-sm font-bold text-[#111827] transition hover:bg-[#F5F6F8]"
            >
              <ArrowLeft className="h-4 w-4" />
              首页
            </button>

            <input
              type="text"
              value={draft.title}
              onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
              placeholder="输入教程标题，如：教长辈给家里交电费"
              className="min-w-[180px] flex-1 rounded-xl border border-[#E5E7EB] bg-[#F5F6F8] px-3.5 py-2.5 text-base font-extrabold text-[#111827] placeholder:font-medium placeholder:text-[#9CA3AF] focus:border-[#111827] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void persistAndRun((saved) => onPreviewElder(saved))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm font-extrabold text-[#111827] transition hover:border-[#111827]"
            >
              <Play className="h-4 w-4 text-[#07C160]" />
              长辈视角试玩
            </button>

            <button
              type="button"
              onClick={() => void persistAndRun((saved) => onOpenPrint(saved))}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E7EB] bg-white px-4 text-sm font-extrabold text-[#111827] transition hover:border-[#111827]"
            >
              <Printer className="h-4 w-4" />
              A4 / 长图
            </button>

            <button
              type="button"
              onClick={() => void persistAndRun((saved) => onOpenShare(saved))}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#111827] px-5 text-sm font-extrabold text-white transition hover:bg-[#07C160]"
            >
              <Share2 className="h-4 w-4" />
              生成与交付
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-4">
        {/* Privacy Notice */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-2.5 text-xs font-medium text-amber-950 sm:text-sm">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              <strong>隐私保护：</strong>
              上传截图前请遮挡手机号、账户余额等敏感信息，或用画布上方「马赛克打码笔」本地涂抹（截图仅存本机，不上传云端）。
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

        {/* Empty State */}
        {draft.steps.length === 0 ? (
          <div className="grid gap-6 md:grid-cols-12">
            <div className="rounded-3xl border-2 border-dashed border-[#D1D5DB] bg-white p-8 text-center md:col-span-7">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-[#F3F4F6] text-[#111827]">
                <ImagePlus className="h-10 w-10" />
              </div>
              <h2 className="mt-5 text-2xl font-black text-[#111827]">
                上传几张手机截图
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#4B5563]">
                支持一次多选 2~6 张手机截图，自动压缩至长边 1280px 以内，离线 HTML 轻巧秒开。
              </p>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mt-6 inline-flex min-h-[54px] items-center justify-center gap-2 rounded-xl bg-[#111827] px-8 text-base font-extrabold text-white transition hover:bg-[#07C160]"
              >
                <ImagePlus className="h-5 w-5" />
                选择手机截图（支持多选）
              </button>

              <p className="mt-4 text-xs text-[#6B7280]">
                支持 PNG / JPG / WebP · 全程浏览器本地压缩与打码
              </p>
            </div>

            <div className="rounded-3xl border border-[#E5E7EB] bg-white p-6 md:col-span-5">
              <div className="flex items-center gap-2 text-base font-extrabold text-[#111827]">
                <Wand2 className="h-5 w-5 text-[#07C160]" />
                手头没截图？套用模板秒体验制作台
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#6B7280]">
                点任意一套模板载入工作台，立即体验拖动红圈/红框、马赛克打码、方言录音与三端交付：
              </p>

              <div className="mt-4 max-h-[420px] space-y-2.5 overflow-y-auto pr-1">
                {BUILTIN_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() => handleLoadTemplateIntoEditor(tpl)}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-left transition hover:border-[#111827] hover:bg-white"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-extrabold text-[#111827]">
                        {tpl.title}
                      </div>
                      <div className="mt-0.5 text-xs text-[#6B7280]">
                        {tpl.category} · {tpl.steps.length} 张模拟手机屏
                      </div>
                    </div>
                    <span className="shrink-0 rounded-lg bg-[#111827] px-2.5 py-1 text-xs font-extrabold text-white">
                      载入编辑
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Ergonomic 3-Column Studio Workbench (triggers cleanly at md: 768px+ laptops!) */
          <div className="grid gap-4 md:grid-cols-12">
            {/* LEFT: Steps Manager */}
            <aside className="rounded-3xl border border-[#E5E7EB] bg-white p-3.5 md:col-span-3">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="text-sm font-extrabold text-[#111827]">
                  步骤顺序（{draft.steps.length} 步）
                </h2>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#F3F4F6] px-2.5 py-1.5 text-xs font-extrabold text-[#111827] transition hover:bg-[#111827] hover:text-white"
                >
                  <Plus className="h-3.5 w-3.5" />
                  加截图
                </button>
              </div>

              <div className="space-y-2">
                {draft.steps.map((step, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <div
                      key={step.id}
                      onClick={() => setActiveIndex(idx)}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-2xl border p-2 transition ${
                        isActive
                          ? 'border-[#111827] bg-[#F5F6F8] shadow-xs'
                          : 'border-[#E5E7EB] bg-white hover:bg-[#F9FAFB]'
                      }`}
                    >
                      <div className="relative h-14 w-9 shrink-0 overflow-hidden rounded-lg border border-[#D1D5DB] bg-white">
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
                          className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white bg-[#E5252A]"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="rounded bg-[#111827] px-1.5 py-0.5 text-[10px] font-black text-white">
                            第 {idx + 1} 步
                          </span>
                          {step.audioDataUrl && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[#E7F8EE] px-1.5 py-0.5 text-[10px] font-bold text-[#059669]">
                              <Mic className="h-2.5 w-2.5" />
                              原声
                            </span>
                          )}
                        </div>
                        <p className="mt-1 truncate text-xs font-bold text-[#111827]">
                          {step.text || '（未填提示语）'}
                        </p>
                      </div>

                      <div
                        className="flex flex-col gap-0.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveStep(idx, -1)}
                          className="rounded p-0.5 text-[#6B7280] hover:bg-white hover:text-[#111827] disabled:opacity-25"
                          aria-label="上移步骤"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.steps.length - 1}
                          onClick={() => handleMoveStep(idx, 1)}
                          className="rounded p-0.5 text-[#6B7280] hover:bg-white hover:text-[#111827] disabled:opacity-25"
                          aria-label="下移步骤"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteStep(idx)}
                          className="rounded p-0.5 text-[#9CA3AF] hover:bg-red-50 hover:text-[#E5252A]"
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
                className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-[#D1D5DB] text-xs font-extrabold text-[#4B5563] transition hover:border-[#111827] hover:text-[#111827]"
              >
                <ImagePlus className="h-4 w-4" />
                上传下一张截图
              </button>
            </aside>

            {/* CENTER: Architectural Dot-Grid Smartphone Workbench */}
            <section className="flex flex-col rounded-3xl border border-[#E5E7EB] bg-white p-4 md:col-span-5">
              {/* Tool + Shape Switcher */}
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex rounded-xl bg-[#F3F4F6] p-1">
                  <button
                    type="button"
                    onClick={() => setTool('target')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition ${
                      tool === 'target'
                        ? 'bg-[#E5252A] text-white shadow-xs'
                        : 'text-[#4B5563]'
                    }`}
                  >
                    <Target className="h-3.5 w-3.5" />
                    放红圈/红框
                  </button>
                  <button
                    type="button"
                    onClick={() => setTool('mosaic')}
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-extrabold transition ${
                      tool === 'mosaic'
                        ? 'bg-[#111827] text-white shadow-xs'
                        : 'text-[#4B5563]'
                    }`}
                  >
                    <Eraser className="h-3.5 w-3.5" />
                    马赛克笔
                  </button>
                </div>

                {tool === 'target' ? (
                  <div className="flex items-center gap-1 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-1">
                    <button
                      type="button"
                      onClick={() => handleShapeChange('circle')}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-extrabold ${
                        !isRect
                          ? 'bg-white text-[#E5252A] shadow-xs'
                          : 'text-[#6B7280]'
                      }`}
                    >
                      <Circle className="h-3 w-3" />
                      圆形
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShapeChange('rect')}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-extrabold ${
                        isRect
                          ? 'bg-white text-[#E5252A] shadow-xs'
                          : 'text-[#6B7280]'
                      }`}
                    >
                      <Square className="h-3 w-3" />
                      方框
                    </button>
                  </div>
                ) : (
                  currentUndoCount > 0 && (
                    <button
                      type="button"
                      onClick={handleUndoMosaic}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5E7EB] px-2.5 py-1.5 text-xs font-bold text-[#4B5563] hover:bg-[#F9FAFB]"
                    >
                      <Undo2 className="h-3.5 w-3.5" />
                      撤回 ({currentUndoCount})
                    </button>
                  )
                )}
              </div>

              {/* Clean Dot-Grid Studio Stage with Realistic Phone Bezel */}
              <div
                ref={canvasBoxRef}
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={() => void handleCanvasPointerUp()}
                onPointerCancel={() => void handleCanvasPointerUp()}
                data-testid="creator-canvas"
                className={`tg-studio-grid relative h-[500px] w-full overflow-hidden rounded-2xl border border-[#E4DBD0] select-none touch-none ${
                  tool === 'mosaic' ? 'cursor-cell' : 'cursor-crosshair'
                }`}
              >
                {currentStep && renderedRect.width > 0 && (
                  <div
                    style={{
                      left: `${renderedRect.x}px`,
                      top: `${renderedRect.y}px`,
                      width: `${renderedRect.width}px`,
                      height: `${renderedRect.height}px`,
                    }}
                    className="pointer-events-none absolute overflow-hidden rounded-[22px] bg-white ring-[5px] ring-[#262320] shadow-[0_18px_40px_rgba(30,27,24,0.22)]"
                  >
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
                      className="h-full w-full object-fill"
                    />

                    {/* Live Spotlight Preview inside Editor */}
                    {screenTarget && tool === 'target' && spotlightPreview && (
                      <svg
                        className="pointer-events-none absolute inset-0 h-full w-full"
                        viewBox={`0 0 ${renderedRect.width} ${renderedRect.height}`}
                        preserveAspectRatio="none"
                      >
                        <defs>
                          <mask id="editor-spot-mask">
                            <rect
                              width={renderedRect.width}
                              height={renderedRect.height}
                              fill="white"
                            />
                            {isRect ? (
                              <rect
                                x={screenTarget.cx - renderedRect.x - screenTarget.widthPx / 2 - 3}
                                y={screenTarget.cy - renderedRect.y - screenTarget.heightPx / 2 - 3}
                                width={screenTarget.widthPx + 6}
                                height={screenTarget.heightPx + 6}
                                rx="14"
                                fill="black"
                              />
                            ) : (
                              <circle
                                cx={screenTarget.cx - renderedRect.x}
                                cy={screenTarget.cy - renderedRect.y}
                                r={Math.max(22, screenTarget.radiusPx) + 3}
                                fill="black"
                              />
                            )}
                          </mask>
                        </defs>
                        <rect
                          width={renderedRect.width}
                          height={renderedRect.height}
                          fill="rgba(16,14,12,0.34)"
                          mask="url(#editor-spot-mask)"
                        />
                      </svg>
                    )}
                  </div>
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
                    className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/60 backdrop-blur-sm"
                  />
                ))}

                {/* Hollow Unobstructed Interactive Red Target */}
                {screenTarget && (
                  <div
                    data-testid="creator-red-circle"
                    style={{
                      left: `${screenTarget.cx}px`,
                      top: `${screenTarget.cy}px`,
                      width: `${Math.max(44, screenTarget.widthPx)}px`,
                      height: `${Math.max(42, screenTarget.heightPx)}px`,
                      borderRadius: isRect ? '16px' : '9999px',
                    }}
                    className={`tg-ring-base pointer-events-none absolute border-4 border-[#EF4444] bg-transparent ${
                      tool === 'target' ? 'tg-ring-breathe opacity-100' : 'opacity-40'
                    }`}
                  />
                )}
              </div>

              {/* Unobstructed Helper Caption */}
              <div className="mt-2.5 flex items-center justify-between gap-2 text-xs font-bold text-[#78716C]">
                <span>
                  {tool === 'target'
                    ? '点击或拖动即可精准套住目标按钮'
                    : '涂抹手机号/余额，松手永久本地打码'}
                </span>
                {tool === 'target' && (
                  <button
                    type="button"
                    onClick={() => setSpotlightPreview((v) => !v)}
                    className="shrink-0 text-[#D94832] hover:underline"
                  >
                    {spotlightPreview ? '关闭聚光预览' : '开启聚光预览'}
                  </button>
                )}
              </div>

              {/* Target Size Controls */}
              {currentStep && tool === 'target' && (
                <div className="mt-2.5 space-y-2 rounded-2xl bg-[#FBF8F3] px-3.5 py-2.5">
                  {!isRect ? (
                    <div className="flex items-center gap-3">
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
                        className="h-2 flex-1 cursor-pointer accent-[#D94832]"
                      />
                      <span className="w-10 text-right text-xs font-black text-[#D94832]">
                        {Math.round(currentStep.target.r * 100)}%
                      </span>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3">
                        <span className="w-14 shrink-0 text-xs font-extrabold text-[#44403C]">
                          红框宽度
                        </span>
                        <input
                          type="range"
                          min={0.14}
                          max={0.92}
                          step={0.02}
                          value={currentStep.target.w ?? 0.42}
                          onChange={(e) =>
                            updateCurrentStep({
                              target: clampTarget({
                                ...currentStep.target,
                                shape: 'rect',
                                w: Number(e.target.value),
                              }),
                            })
                          }
                          className="h-2 flex-1 cursor-pointer accent-[#D94832]"
                        />
                        <span className="w-10 text-right text-xs font-black text-[#D94832]">
                          {Math.round((currentStep.target.w ?? 0.42) * 100)}%
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="w-14 shrink-0 text-xs font-extrabold text-[#44403C]">
                          红框高度
                        </span>
                        <input
                          type="range"
                          min={0.06}
                          max={0.34}
                          step={0.01}
                          value={currentStep.target.h ?? 0.12}
                          onChange={(e) =>
                            updateCurrentStep({
                              target: clampTarget({
                                ...currentStep.target,
                                shape: 'rect',
                                h: Number(e.target.value),
                              }),
                            })
                          }
                          className="h-2 flex-1 cursor-pointer accent-[#D94832]"
                        />
                        <span className="w-10 text-right text-xs font-black text-[#D94832]">
                          {Math.round((currentStep.target.h ?? 0.12) * 100)}%
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </section>

            {/* RIGHT: Plain Language Prompt + Dialect Voice Studio */}
            {currentStep && (
              <section className="space-y-4 md:col-span-4">
                {/* Step Plain Language Card */}
                <div className="rounded-3xl border border-[#E7DFD4] bg-white p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="step-prompt-input"
                      className="text-base font-extrabold text-[#1E1B18]"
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
                    placeholder="像跟长辈说话一样写一句大白话"
                    className="mt-2.5 w-full resize-none rounded-2xl border border-[#E2D8C8] bg-[#FBF8F3] p-3 text-base font-extrabold text-[#1E1B18] placeholder:text-sm placeholder:font-medium placeholder:text-[#A8A29E] focus:border-[#D94832] focus:bg-white focus:outline-none"
                  />

                  {textMeta.isLong && (
                    <p className="mt-1.5 text-xs font-bold text-amber-700">
                      提示语超过 20 字，精简一点长辈大字版一眼就能读完！
                    </p>
                  )}

                  <div className="mt-3">
                    <div className="mb-1.5 text-xs font-bold text-[#78716C]">
                      快捷大白话：
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_PHRASES.map((phrase) => (
                        <button
                          key={phrase}
                          type="button"
                          onClick={() => updateCurrentStep({ text: phrase })}
                          className="rounded-xl border border-[#E7DFD4] bg-[#FBF8F3] px-2.5 py-1 text-xs font-bold text-[#44403C] transition hover:border-[#D94832] hover:text-[#BC3824]"
                        >
                          {phrase}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Dialect Voice Recording Studio */}
                <div className="rounded-3xl border border-[#E7DFD4] bg-white p-4 sm:p-5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-extrabold text-[#1E1B18]">
                      录一句家乡话语音（可选）
                    </h3>
                    <span className="rounded-full bg-[#FBF8F3] px-2.5 py-0.5 text-xs font-bold text-[#78716C]">
                      ≤ {MAX_RECORDING_SECONDS} 秒
                    </span>
                  </div>

                  {/* Conversational Dialect Teleprompter */}
                  <div className="mt-2.5 rounded-xl border border-[#EFE6DA] bg-[#FBF8F3] px-3 py-2 text-xs leading-relaxed text-[#5C564F]">
                    <span className="font-extrabold text-[#BC3824]">推荐口播台词：</span>
                    “{currentStep.dialectHint || `妈，看红框亮的地方，${currentStep.text}就行啦！`}”
                  </div>

                  {isRecording ? (
                    <div className="mt-3.5 rounded-2xl border border-red-200 bg-red-50 p-4">
                      <div className="flex items-center justify-between text-sm font-extrabold text-red-700">
                        <span className="inline-flex items-center gap-2">
                          <span className="h-2.5 w-2.5 animate-ping rounded-full bg-red-600" />
                          正在录制原声…
                        </span>
                        <span>
                          {recordSeconds}s / {MAX_RECORDING_SECONDS}s
                        </span>
                      </div>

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
                              className="w-2 rounded-full bg-[#D94832] transition-all duration-100"
                            />
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        onClick={() => void handleStopRecord()}
                        className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-red-600 text-sm font-extrabold text-white hover:bg-red-700"
                      >
                        <Square className="h-4 w-4 fill-current" />
                        录好了，停止录音
                      </button>
                    </div>
                  ) : currentStep.audioDataUrl ? (
                    <div className="mt-3.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-emerald-800">
                          <Mic className="h-4 w-4" />
                          {currentStep.audioDataUrl.startsWith('data:audio')
                            ? `已录制子女原声（${currentStep.audioDurationSec ?? 3} 秒）`
                            : '已配真人示范语音（可试听或重录成你的声音）'}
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
                          删除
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
                    <div className="mt-3.5 space-y-2">
                      <button
                        type="button"
                        disabled={!recordingAvailable}
                        onClick={() => void handleStartRecord()}
                        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#07C160] px-4 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#059669] disabled:cursor-not-allowed disabled:bg-[#D1D5DB]"
                      >
                        <Mic className="h-4 w-4" />
                        {recordingAvailable
                          ? '按一下录一句方言语音'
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
                        className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] px-4 text-xs font-extrabold text-[#374151] transition hover:bg-[#F3F4F6]"
                      >
                        <Volume2 className="h-4 w-4 text-[#07C160]" />
                        试听系统慢速语音朗读
                      </button>
                    </div>
                  )}
                </div>

                {/* Bottom Actions */}
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void persistAndRun()}
                    className="flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-2xl border border-[#E2D8C8] bg-white text-sm font-extrabold text-[#1E1B18] transition hover:bg-[#FBF8F3]"
                  >
                    <Check className="h-4 w-4 text-emerald-600" />
                    保存草稿
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void persistAndRun((saved) => onOpenShare(saved))
                    }
                    className="flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-2xl bg-[#1E1B18] text-sm font-extrabold text-white transition hover:bg-[#332E2A]"
                  >
                    <Share2 className="h-4 w-4" />
                    一键交付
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
