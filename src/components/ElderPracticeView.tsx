import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
  type PointerEvent,
} from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Home,
  MessageCircleHeart,
  Play,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Type,
  Volume2,
} from 'lucide-react';
import {
  computeContainRect,
  targetToScreenCircle,
} from '../core/geometry';
import { hitTestScreen } from '../core/hitTest';
import {
  createPracticeState,
  getDurationSeconds,
  getProgressLabel,
  practiceReducer,
} from '../core/stateMachine';
import type { Point, PracticeMode, Size, Tutorial } from '../core/types';
import {
  playGentleMissTone,
  playStepVoice,
  playSuccessChime,
  playVictoryFanfare,
  speakChineseText,
  stopAllVoice,
  unlockAudioOnGesture,
} from '../services/audio';
import { shareOrCopyText } from '../services/share';
import { buildMasteryMessage } from '../core/masteryMessage';

interface ElderPracticeViewProps {
  tutorial: Tutorial;
  startInDemo?: boolean;
  onExit: () => void;
  onOpenPrint?: () => void;
}

export function ElderPracticeView({
  tutorial,
  startInDemo = false,
  onExit,
  onOpenPrint,
}: ElderPracticeViewProps) {
  const [state, dispatch] = useReducer(
    practiceReducer,
    tutorial.steps.length,
    (count) => createPracticeState(count, 'guided'),
  );
  const [xlFont, setXlFont] = useState(false);
  const [slowVoice, setSlowVoice] = useState(true);
  const [spotlightOn, setSpotlightOn] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [toast, setToast] = useState<{ text: string; kind: 'ok' | 'warn' } | null>(null);
  const [containerSize, setContainerSize] = useState<Size>({ width: 0, height: 0 });
  const [naturalImageSize, setNaturalImageSize] = useState<Size>({
    width: 780,
    height: 1688,
  });
  const [imgLoadFailed, setImgLoadFailed] = useState(false);
  const [reportStatus, setReportStatus] = useState<'idle' | 'shared' | 'copied' | 'failed'>(
    'idle',
  );
  const [missRipple, setMissRipple] = useState<{ point: Point; key: number } | null>(
    null,
  );
  // Demo gliding virtual finger state: 'entering' -> 'gliding' -> 'pressing'
  const [demoStage, setDemoStage] = useState<'entering' | 'gliding' | 'pressing'>(
    'entering',
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const demoTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  const currentStep = tutorial.steps[state.currentStepIndex];

  // Measure stage dimensions synchronously before paint for instant zero-flash alignment
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        setContainerSize({ width: el.clientWidth, height: el.clientHeight });
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    window.addEventListener('resize', updateSize);
    return () => {
      ro.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, [state.phase]);

  const clearDemoTimers = useCallback(() => {
    demoTimersRef.current.forEach((t) => clearTimeout(t));
    demoTimersRef.current = [];
  }, []);

  useEffect(() => {
    return () => {
      stopAllVoice();
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      clearDemoTimers();
    };
  }, [clearDemoTimers]);

  useEffect(() => {
    if (startInDemo && state.phase === 'intro' && tutorial.steps.length > 0) {
      dispatch({ type: 'START_DEMO' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Preload all step images on mount so stepping 1->N is 0ms instant & resilient
  useEffect(() => {
    const preloaded: HTMLImageElement[] = [];
    for (const step of tutorial.steps) {
      if (step.imageDataUrl) {
        const img = new Image();
        img.src = step.imageDataUrl;
        preloaded.push(img);
      }
    }
    return () => {
      preloaded.length = 0;
    };
  }, [tutorial.steps]);

  useEffect(() => {
    if (!currentStep) return;
    setImgLoadFailed(false);
    setNaturalImageSize({
      width: currentStep.imageWidth || 780,
      height: currentStep.imageHeight || 1688,
    });
  }, [currentStep]);

  const showToast = useCallback((text: string, kind: 'ok' | 'warn') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ text, kind });
    toastTimerRef.current = setTimeout(() => setToast(null), 1300);
  }, []);

  const speakCurrentStep = useCallback(() => {
    if (!currentStep) return;
    playStepVoice({
      audioDataUrl: currentStep.audioDataUrl,
      text: currentStep.text,
      stepNumber: state.currentStepIndex + 1,
      rate: slowVoice ? 0.78 : 1.0,
      onStart: () => setIsSpeaking(true),
      onEnd: () => setIsSpeaking(false),
    });
  }, [currentStep, state.currentStepIndex, slowVoice]);

  useEffect(() => {
    if (state.phase === 'practicing' || state.phase === 'demo') {
      speakCurrentStep();
    }
  }, [state.phase, state.currentStepIndex, speakCurrentStep]);

  // Choreographed Gliding Finger Demo Sequence
  useEffect(() => {
    clearDemoTimers();
    if (state.phase !== 'demo') return;

    setDemoStage('entering');
    const t1 = setTimeout(() => setDemoStage('gliding'), 260);
    const t2 = setTimeout(() => {
      setDemoStage('pressing');
      playSuccessChime();
    }, 1500);
    const t3 = setTimeout(() => {
      dispatch({ type: 'DEMO_ADVANCE' });
    }, 2900);

    demoTimersRef.current = [t1, t2, t3];
    return clearDemoTimers;
  }, [state.phase, state.currentStepIndex, clearDemoTimers]);

  useEffect(() => {
    if (state.phase === 'completed') {
      playVictoryFanfare();
      const timer = setTimeout(() => {
        speakChineseText(
          state.mode === 'blind'
            ? '太厉害了，不看红圈全都点对了，您彻底学会啦！'
            : '太棒了，第一遍学会啦！再关掉红圈试一遍吧！',
          { rate: 0.86 },
        );
      }, 360);
      return () => clearTimeout(timer);
    }
  }, [state.phase, state.mode]);

  const renderedRect = useMemo(() => {
    const pad = 14;
    const innerContainer = {
      width: Math.max(0, containerSize.width - pad * 2),
      height: Math.max(0, containerSize.height - pad * 2),
    };
    const raw = computeContainRect(innerContainer, naturalImageSize);
    return {
      x: raw.x + pad,
      y: raw.y + pad,
      width: raw.width,
      height: raw.height,
    };
  }, [containerSize, naturalImageSize]);

  const screenTarget = useMemo(() => {
    if (!currentStep || renderedRect.width <= 0) return null;
    return targetToScreenCircle(currentStep.target, renderedRect);
  }, [currentStep, renderedRect]);

  const handleStartPractice = (mode: PracticeMode = 'guided') => {
    unlockAudioOnGesture();
    clearDemoTimers();
    dispatch({ type: 'START_PRACTICE', now: Date.now(), mode });
  };

  const handleStartDemo = () => {
    unlockAudioOnGesture();
    dispatch({ type: 'START_DEMO' });
  };

  /** "看不懂？" mid-practice: demo just this step, then resume right here. */
  const handleDemoCurrentStep = () => {
    unlockAudioOnGesture();
    if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
    if (state.phase === 'practicing') {
      dispatch({ type: 'DEMO_CURRENT_STEP' });
    } else {
      dispatch({ type: 'START_DEMO' });
    }
  };

  const handleStopDemo = () => {
    unlockAudioOnGesture();
    clearDemoTimers();
    if (state.demoScope === 'step') {
      dispatch({ type: 'DEMO_STOP' });
    } else {
      handleStartPractice('guided');
    }
  };

  const handleRestart = (mode?: PracticeMode) => {
    unlockAudioOnGesture();
    setReportStatus('idle');
    dispatch({ type: 'RESTART', now: Date.now(), mode });
  };

  const handleStageTap = (e: PointerEvent<HTMLDivElement>) => {
    if (state.phase !== 'practicing' || !currentStep || !stageRef.current) return;
    const box = stageRef.current.getBoundingClientRect();
    const tapPoint: Point = {
      x: e.clientX - box.left,
      y: e.clientY - box.top,
    };

    const result = hitTestScreen(tapPoint, currentStep.target, renderedRect);

    if (result.hit) {
      playSuccessChime();
      showToast(
        state.mode === 'blind' && state.stepWrongCount === 0
          ? '记真牢！盲练一次过 ✓'
          : '对啦！真棒 ✓',
        'ok',
      );
      dispatch({ type: 'TAP_HIT', now: Date.now() });
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = setTimeout(() => {
        dispatch({ type: 'ADVANCE_STEP', now: Date.now() });
      }, 820);
    } else {
      playGentleMissTone();
      const nextWrongCount = state.stepWrongCount + 1;
      setMissRipple({ point: tapPoint, key: Date.now() });

      if (state.mode === 'blind' && nextWrongCount === 1) {
        showToast('再想想，刚才那个按钮在哪儿？', 'warn');
      } else if (state.mode === 'blind' && nextWrongCount === 2) {
        showToast('没关系，已为您亮出红框提示！', 'warn');
      } else if (nextWrongCount >= 3) {
        showToast('看小手指这里，点亮着的框！', 'warn');
      } else {
        showToast('点亮着的红框里面哦', 'warn');
      }

      dispatch({ type: 'TAP_MISS', point: tapPoint });
      speakCurrentStep();
    }
  };

  /* -------------------------------------------------------------------------
   * 1. Intro Gate Screen (Audio Unlock + 2-Stage Mode Selector)
   * ----------------------------------------------------------------------- */
  if (state.phase === 'intro') {
    return (
      <div className="flex min-h-[100dvh] flex-col bg-white text-[#111827]">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => {
              stopAllVoice();
              onExit();
            }}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 text-base font-bold text-[#111827] transition hover:bg-[#F5F6F8]"
          >
            <ArrowLeft className="h-5 w-5" />
            返回首页
          </button>

          {onOpenPrint && (
            <button
              type="button"
              onClick={onOpenPrint}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#E5E7EB] bg-white px-4 text-base font-bold text-[#374151] transition hover:bg-[#F5F6F8]"
            >
              <Printer className="h-5 w-5" />
              打印 A4 折页
            </button>
          )}
        </div>

        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-5 pb-10 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#F3F4F6] px-4 py-1.5 text-sm font-bold text-[#374151]">
            <Sparkles className="h-4 w-4 text-[#07C160]" />
            模拟演练 · 共 {tutorial.steps.length} 步
          </div>

          <h1 className="mt-5 text-3xl font-black leading-tight tracking-tight text-[#111827] sm:text-5xl">
            {tutorial.title}
          </h1>

          <p className="mt-3.5 text-lg font-medium leading-relaxed text-[#4B5563] sm:text-xl">
            {tutorial.subtitle || '第 1 遍跟着红框点，第 2 遍自己试，练完就记住！'}
          </p>

          {/* Primary Gesture-Unlock CTAs — kept above the fold on small phones */}
          <div className="mt-7 w-full space-y-3">
            <button
              type="button"
              onClick={() => handleStartPractice('guided')}
              className="flex min-h-[72px] w-full items-center justify-center gap-3 rounded-2xl bg-[#07C160] px-6 py-4 text-2xl font-black text-white shadow-lg shadow-[#07C160]/25 transition hover:bg-[#059669] active:scale-[0.98]"
            >
              <Play className="h-7 w-7 fill-current" />
              开始学习（带声音）
            </button>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={handleStartDemo}
                className="flex min-h-[58px] items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border-2 border-[#E5E7EB] bg-white px-3 py-3 text-base font-extrabold text-[#111827] transition hover:border-[#111827] hover:bg-[#F9FAFB] sm:text-lg"
              >
                <Eye className="h-5 w-5 shrink-0 text-[#E5252A]" />
                先看演示
              </button>

              <button
                type="button"
                onClick={() => handleStartPractice('blind')}
                className="flex min-h-[58px] items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border-2 border-[#E5E7EB] bg-white px-3 py-3 text-base font-extrabold text-[#111827] transition hover:border-[#111827] hover:bg-[#F9FAFB] sm:text-lg"
              >
                <Flame className="h-5 w-5 shrink-0 text-amber-600" />
                盲练考核
              </button>
            </div>
          </div>

          <div className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#ECFDF5] px-4 py-2.5 text-base font-bold text-[#059669]">
            <ShieldCheck className="h-5 w-5 shrink-0" />
            模拟练习放心点，点错了也不会扣费
          </div>

          {/* Full-text step roadmap: elders must be able to read every step, never "点左上角「预…」" */}
          <section className="mt-8 w-full text-left" aria-label="要学的步骤">
            <h2 className="mb-2.5 text-base font-black text-[#374151]">
              一共要点 {tutorial.steps.length} 下：
            </h2>
            <ol className="grid w-full grid-cols-1 gap-2 sm:grid-cols-2 sm:gap-2.5">
              {tutorial.steps.map((s, idx) => (
                <li
                  key={s.id}
                  className="flex items-start gap-2.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3.5 py-2.5 text-base font-bold leading-snug text-[#1F2937]"
                >
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E5252A] text-xs font-black text-white">
                    {idx + 1}
                  </span>
                  <span className="min-w-0 break-words">{s.text}</span>
                </li>
              ))}
            </ol>
          </section>
        </main>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
   * 2. Completion Screen with 2-Stage Mastery Challenge
   * ----------------------------------------------------------------------- */
  if (state.phase === 'completed') {
    const durationSec = getDurationSeconds(state);
    const isBlindMastery = state.mode === 'blind';
    const masteryMessage = buildMasteryMessage({
      title: tutorial.title,
      mode: state.mode,
      totalSteps: state.totalSteps,
      firstTrySteps: state.firstTrySteps,
      durationSec,
    });

    const handleTellChild = async () => {
      const outcome = await shareOrCopyText(masteryMessage, '我学会啦');
      setReportStatus(outcome === 'cancelled' ? 'idle' : outcome);
    };

    // Close the loop: parent tells the child "我学会了" (system share / copy → WeChat)
    const tellChildBlock = (
      <div className="rounded-2xl border-2 border-[#07C160]/40 bg-[#F0FDF4] p-3.5 text-left">
        <button
          type="button"
          data-testid="tell-child-btn"
          onClick={() => void handleTellChild()}
          className="flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#07C160] px-5 text-xl font-black text-white shadow-md shadow-[#07C160]/25 transition hover:bg-[#059669] active:scale-[0.98]"
        >
          <MessageCircleHeart className="h-6 w-6 shrink-0" />
          告诉孩子：我学会了
        </button>
        <p
          data-testid="tell-child-status"
          className="mt-2.5 text-base font-bold leading-relaxed text-[#065F46]"
          aria-live="polite"
        >
          {reportStatus === 'copied'
            ? '已复制好啦！打开微信，在和孩子的聊天框里长按 → 点「粘贴」→ 发送。'
            : reportStatus === 'shared'
              ? '已经发出去啦，孩子收到会很开心！'
              : reportStatus === 'failed'
                ? '没复制成功，可以直接截个屏发给孩子。'
                : `会发这句话：“${masteryMessage}”`}
        </p>
      </div>
    );

    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#F5F6F8] px-5 py-8 text-center text-[#111827]">
        <div className="w-full max-w-lg rounded-3xl border border-[#E5E7EB] bg-white p-7 shadow-xl sm:p-9">
          <div
            className={`mx-auto flex h-24 w-24 items-center justify-center rounded-full ${
              isBlindMastery
                ? 'bg-amber-100 text-amber-600'
                : 'bg-[#E7F8EE] text-[#07C160]'
            }`}
          >
            {isBlindMastery ? (
              <Award className="h-14 w-14" />
            ) : (
              <CheckCircle2 className="h-14 w-14" />
            )}
          </div>

          <div className="mt-4 inline-block rounded-full bg-[#F3F4F6] px-3.5 py-1 text-sm font-extrabold text-[#4B5563]">
            {isBlindMastery ? '第 2 遍盲练巩固通关' : '第 1 遍红框带练完成'}
          </div>

          <h1 className="mt-3 text-4xl font-black text-[#111827]">
            {isBlindMastery ? '彻底学会啦！' : '学会啦！您真棒！'}
          </h1>
          <p className="mt-2.5 text-xl font-medium text-[#4B5563]">
            {isBlindMastery
              ? `不看红圈也能独立点完「${tutorial.title}」，真手机上放心用吧！`
              : `「${tutorial.title}」全部 ${state.totalSteps} 步都顺利完成啦！`}
          </p>

          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#F5F6F8] p-3.5">
              <div className="text-2xl font-black text-[#111827]">
                {state.totalSteps} 步
              </div>
              <div className="mt-0.5 text-sm font-bold text-[#6B7280]">全部练完</div>
            </div>
            <div className="rounded-2xl bg-[#ECFDF5] p-3.5">
              <div className="text-2xl font-black text-[#059669]">
                {state.firstTrySteps} 步
              </div>
              <div className="mt-0.5 text-sm font-bold text-[#065F46]">一次点对</div>
            </div>
            <div className="rounded-2xl bg-[#F5F6F8] p-3.5">
              <div className="text-2xl font-black text-[#111827]">
                {durationSec} 秒
              </div>
              <div className="mt-0.5 text-sm font-bold text-[#6B7280]">本次用时</div>
            </div>
          </div>

          <div className="mt-7 space-y-3">
            {isBlindMastery && tellChildBlock}
            {!isBlindMastery ? (
              <>
                <button
                  type="button"
                  data-testid="blind-challenge-btn"
                  onClick={() => handleRestart('blind')}
                  className="flex min-h-[66px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#111827] px-6 text-2xl font-black text-white shadow-lg transition hover:bg-[#07C160] active:scale-[0.98]"
                >
                  <Flame className="h-6 w-6 text-amber-400" />
                  关掉红圈，盲练一遍巩固！
                </button>
                {tellChildBlock}
                <button
                  type="button"
                  onClick={() => handleRestart('guided')}
                  className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#E5E7EB] bg-[#F9FAFB] px-5 text-xl font-extrabold text-[#111827] transition hover:bg-[#F3F4F6]"
                >
                  <RotateCcw className="h-5 w-5" />
                  再跟着红圈练一遍
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => handleRestart('blind')}
                className="flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-2xl border-2 border-[#E5E7EB] bg-[#F9FAFB] px-6 text-xl font-extrabold text-[#111827] transition hover:bg-[#F3F4F6]"
              >
                <RotateCcw className="h-6 w-6" />
                再盲练一遍（更熟练）
              </button>
            )}

            <div className="grid grid-cols-2 gap-3">
              {onOpenPrint && (
                <button
                  type="button"
                  onClick={onOpenPrint}
                  className="flex min-h-[54px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#E5E7EB] bg-white px-4 text-lg font-extrabold text-[#111827] transition hover:bg-[#F9FAFB]"
                >
                  <Printer className="h-5 w-5" />
                  A4 折页
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  stopAllVoice();
                  onExit();
                }}
                className={`flex min-h-[54px] items-center justify-center gap-1.5 rounded-2xl border-2 border-[#E5E7EB] bg-white px-4 text-lg font-extrabold text-[#374151] transition hover:bg-[#F9FAFB] ${
                  onOpenPrint ? '' : 'col-span-2'
                }`}
              >
                <Home className="h-5 w-5" />
                返回首页
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
   * 3. Fullscreen Single-Step Practice & Gliding Auto-Demo Screen
   * ----------------------------------------------------------------------- */
  const isDemo = state.phase === 'demo';
  const isStepSuccess = state.phase === 'step_success';
  const isBlind = state.mode === 'blind';
  const showTargetGuide = state.guideRevealed || isDemo || isStepSuccess;
  const fingerAbove = currentStep ? currentStep.target.y > 0.74 : false;
  const isRectTarget = screenTarget?.shape === 'rect';

  // Compute demo gliding finger position (starts near bottom center, glides smoothly to target)
  const demoFingerPos = screenTarget
    ? demoStage === 'entering'
      ? {
          x: renderedRect.x + renderedRect.width * 0.5,
          y: renderedRect.y + renderedRect.height * 0.85,
        }
      : { x: screenTarget.cx, y: screenTarget.cy }
    : null;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#0D1A14] text-white select-none">
      {/* High-Contrast Deep Pine Top Bar */}
      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#12241C] px-3 py-2.5 sm:px-5">
        <button
          type="button"
          onClick={() => {
            stopAllVoice();
            onExit();
          }}
          className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-white/10 px-3.5 text-base font-bold text-white transition hover:bg-white/20"
        >
          <ArrowLeft className="h-5 w-5" />
          退出
        </button>

        <div className="flex flex-col items-center">
          <div className="flex items-center gap-2">
            {isBlind && (
              <span className="rounded-md bg-amber-400/20 px-2 py-0.5 text-xs font-black text-amber-300">
                盲练巩固
              </span>
            )}
            <span className="text-lg font-black tracking-wide text-[#FDE68A] sm:text-xl">
              {getProgressLabel(state)}
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1.5">
            {tutorial.steps.map((s, idx) => (
              <span
                key={s.id}
                className={`h-2 rounded-full transition-all ${
                  idx < state.currentStepIndex
                    ? 'w-5 bg-emerald-400'
                    : idx === state.currentStepIndex
                      ? 'w-7 bg-[#EF4444]'
                      : 'w-2.5 bg-white/25'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {!isBlind && (
            <button
              type="button"
              onClick={() => setSpotlightOn((v) => !v)}
              title="切换聚光灯聚焦"
              className={`hidden min-h-[48px] items-center gap-1 rounded-xl px-3 text-sm font-bold transition sm:inline-flex ${
                spotlightOn
                  ? 'bg-white/15 text-amber-200'
                  : 'bg-white/8 text-white/70 hover:bg-white/15'
              }`}
            >
              {spotlightOn ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
              聚光
            </button>
          )}
          <button
            type="button"
            onClick={() => setXlFont((v) => !v)}
            className={`inline-flex min-h-[48px] shrink-0 items-center gap-1 whitespace-nowrap rounded-xl px-3 text-base font-bold transition ${
              xlFont
                ? 'bg-[#07C160] text-white'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
            aria-label="切换特大字"
          >
            <Type className="h-4 w-4" />
            <span>{xlFont ? '标准字' : '特大字'}</span>
          </button>
        </div>
      </header>

      {/* Auto-Demo Mode Strip */}
      {isDemo && (
        <div className="flex shrink-0 items-center justify-between gap-2 bg-amber-300 px-4 py-2 text-[#451A03]">
          <span className="text-base font-extrabold sm:text-lg">
            {state.demoScope === 'step'
              ? `看小手怎么点第 ${state.currentStepIndex + 1} 步，看完接着练`
              : '自动演示中：看小手点哪里，看完就能自己试！'}
          </span>
          <button
            type="button"
            onClick={handleStopDemo}
            className="min-h-[48px] shrink-0 rounded-xl bg-[#1E1B18] px-4 text-base font-extrabold text-white"
          >
            我自己来点
          </button>
        </div>
      )}

      {/* Center Interactive Smartphone Stage */}
      <div
        ref={stageRef}
        onPointerDown={handleStageTap}
        className="relative flex-1 cursor-pointer overflow-hidden touch-manipulation"
        data-testid="elder-practice-stage"
      >
        {/* High-Contrast Floating Feedback Pill */}
        {toast && (
          <div
            className={`pointer-events-none absolute top-3 left-1/2 z-40 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-white/80 px-6 py-2 text-xl font-black text-white shadow-2xl ${
              toast.kind === 'ok' ? 'bg-emerald-600' : 'bg-[#EA580C]'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* Realistic Sleek Phone Frame + Screen */}
        {currentStep && renderedRect.width > 0 && (
          <div
            key={`screen-${state.currentStepIndex}`}
            style={{
              left: `${renderedRect.x}px`,
              top: `${renderedRect.y}px`,
              width: `${renderedRect.width}px`,
              height: `${renderedRect.height}px`,
            }}
            className="tg-step-enter pointer-events-none absolute overflow-hidden rounded-[26px] bg-[#F5F6F8] ring-[5px] ring-[#332E29] shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
          >
            {imgLoadFailed ? (
              <div className="flex h-full w-full flex-col items-center justify-center p-6 text-center text-[#374151]">
                <p className="text-base font-extrabold text-[#111827]">
                  画面加载中断
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-[#6B7280]">
                  请检查本地预览服务是否开启，或刷新页面后重试。
                </p>
              </div>
            ) : (
              <img
                src={currentStep.imageDataUrl}
                alt={`第 ${state.currentStepIndex + 1} 步操作画面`}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                    setNaturalImageSize({
                      width: img.naturalWidth,
                      height: img.naturalHeight,
                    });
                  }
                }}
                onError={() => setImgLoadFailed(true)}
                draggable={false}
                className="h-full w-full object-fill"
              />
            )}

            {/* SVG Cutout Spotlight Mask: softly dims background while keeping target button 100% crystal bright! */}
            {screenTarget && showTargetGuide && spotlightOn && !isStepSuccess && (
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full"
                viewBox={`0 0 ${renderedRect.width} ${renderedRect.height}`}
                preserveAspectRatio="none"
              >
                <defs>
                  <mask id={`spot-mask-${state.currentStepIndex}`}>
                    <rect
                      x="0"
                      y="0"
                      width={renderedRect.width}
                      height={renderedRect.height}
                      fill="white"
                    />
                    {isRectTarget ? (
                      <rect
                        x={screenTarget.cx - renderedRect.x - screenTarget.widthPx / 2 - 4}
                        y={screenTarget.cy - renderedRect.y - screenTarget.heightPx / 2 - 4}
                        width={screenTarget.widthPx + 8}
                        height={screenTarget.heightPx + 8}
                        rx="18"
                        fill="black"
                      />
                    ) : (
                      <circle
                        cx={screenTarget.cx - renderedRect.x}
                        cy={screenTarget.cy - renderedRect.y}
                        r={Math.max(26, screenTarget.radiusPx) + 4}
                        fill="black"
                      />
                    )}
                  </mask>
                </defs>
                <rect
                  x="0"
                  y="0"
                  width={renderedRect.width}
                  height={renderedRect.height}
                  fill="rgba(16, 14, 12, 0.42)"
                  mask={`url(#spot-mask-${state.currentStepIndex})`}
                />
              </svg>
            )}
          </div>
        )}

        {/* Wrong-tap Ripple Indicator */}
        {missRipple && (
          <div
            key={missRipple.key}
            style={{
              left: `${missRipple.point.x}px`,
              top: `${missRipple.point.y}px`,
            }}
            className="tg-miss-ripple pointer-events-none absolute z-20 h-12 w-12 rounded-full border-4 border-amber-300"
          />
        )}

        {/* Hollow Unobstructed Target Highlight (Circle or Rounded Rect — NEVER covers button text!) */}
        {screenTarget && showTargetGuide && (
          <div
            key={`ring-${state.currentStepIndex}-${state.feedbackNonce}`}
            data-testid="target-red-circle"
            style={{
              left: `${screenTarget.cx}px`,
              top: `${screenTarget.cy}px`,
              width: `${Math.max(54, screenTarget.widthPx)}px`,
              height: `${Math.max(50, screenTarget.heightPx)}px`,
              borderRadius: isRectTarget ? '18px' : '9999px',
            }}
            className={`tg-ring-base pointer-events-none absolute z-20 border-[4.5px] ${
              isStepSuccess
                ? 'tg-ring-success border-emerald-400 bg-emerald-500/15 ring-4 ring-white shadow-xl'
                : state.feedbackNonce > 0 && state.stepWrongCount > 0
                  ? 'tg-ring-alert border-[#EF4444] bg-transparent'
                  : 'tg-ring-breathe border-[#EF4444] bg-transparent'
            }`}
          >
            {/* High-contrast Corner Success Badge (never blends into green cards!) */}
            {isStepSuccess && (
              <div className="absolute -top-4 -right-4 flex h-10 w-10 items-center justify-center rounded-full border-[3px] border-white bg-emerald-600 text-white shadow-lg">
                <Check className="h-6 w-6 stroke-[3.2]" />
              </div>
            )}
          </div>
        )}

        {/* Gliding Animated Virtual Fingertip (Auto-Demo Mode) */}
        {isDemo && demoFingerPos && (
          <>
            {demoStage === 'pressing' && (
              <div
                style={{
                  left: `${demoFingerPos.x}px`,
                  top: `${demoFingerPos.y}px`,
                }}
                className="tg-demo-tap-ring pointer-events-none absolute z-30 h-16 w-16 rounded-full border-4 border-amber-300 bg-amber-300/25"
              />
            )}
            <div
              style={{
                left: `${demoFingerPos.x}px`,
                top: `${demoFingerPos.y}px`,
                transform: `translate(-24%, -10%) scale(${demoStage === 'pressing' ? 0.88 : 1})`,
              }}
              className="pointer-events-none absolute z-30 transition-all duration-1000 ease-out"
            >
              <svg
                width="60"
                height="68"
                viewBox="0 0 60 68"
                className="drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]"
              >
                <path
                  d="M22 8 C22 4 28 4 28 8 L28 28 L33 25 C36 23 40 25 40 29 L40 31 L45 29 C48 28 51 30 51 34 L51 45 C51 56 43 63 32 63 C22 63 16 57 12 48 L7 38 C5 34 8 30 12 32 L18 35 L18 14 C18 9 22 8 22 8 Z"
                  fill="#FFF7ED"
                  stroke="#1E1B18"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <circle cx="23" cy="11" r="6" fill="#EF4444" fillOpacity="0.35" />
              </svg>
            </div>
          </>
        )}

        {/* Escalated Pointing Finger Arrow (after 3 wrong taps) */}
        {screenTarget && state.showFingerHint && !isStepSuccess && !isDemo && (
          <div
            data-testid="finger-hint-arrow"
            style={{
              left: `${screenTarget.cx}px`,
              top: fingerAbove
                ? `${Math.max(20, screenTarget.cy - screenTarget.heightPx / 2 - 54)}px`
                : `${screenTarget.cy + screenTarget.heightPx / 2 + 10}px`,
            }}
            className={`pointer-events-none absolute z-30 flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-white bg-[#DC2626] px-4 py-1.5 text-lg font-black text-white shadow-xl ${
              fingerAbove ? 'tg-finger-down' : 'tg-finger-up'
            }`}
          >
            <span>{fingerAbove ? '↓' : '↑'}</span>
            <span>点这里</span>
          </div>
        )}
      </div>

      {/* Bottom High-Contrast Giant Elder Prompt Bar */}
      {currentStep && (
        <section className="shrink-0 border-t-4 border-[#E5E7EB] bg-white px-4 py-3.5 text-[#111827] sm:px-6 sm:py-4">
          <div className="mx-auto max-w-2xl">
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                onClick={() => {
                  unlockAudioOnGesture();
                  speakCurrentStep();
                }}
                aria-label="再听一遍语音提示"
                className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl font-extrabold transition active:scale-95 ${
                  isSpeaking
                    ? 'bg-[#07C160] text-white shadow-md'
                    : 'bg-[#FEE2E2] text-[#E5252A] hover:bg-[#FECACA]'
                }`}
              >
                <Volume2 className="h-7 w-7" />
                <span className="mt-0.5 text-xs">
                  {currentStep.audioDataUrl ? '原声' : '重听'}
                </span>
              </button>

              <div className="min-w-0 flex-1">
                <p
                  data-testid="elder-step-prompt"
                  className={`font-black leading-snug text-[#111827] ${
                    xlFont ? 'text-[34px]' : 'text-[28px]'
                  }`}
                >
                  第 {state.currentStepIndex + 1} 步：{currentStep.text}
                </p>
              </div>
            </div>

            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-[#6B7280]">
              <div className="flex flex-wrap items-center gap-2">
                {!isDemo && (
                  <button
                    type="button"
                    data-testid="demo-current-step-btn"
                    onClick={handleDemoCurrentStep}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-[#FEF3C7] px-3.5 text-base font-extrabold text-[#92400E] hover:bg-[#FDE68A] active:scale-[0.98]"
                  >
                    <Eye className="h-5 w-5 shrink-0" />
                    看不懂？看小手点一遍
                  </button>
                )}
                {!currentStep.audioDataUrl && (
                  <button
                    type="button"
                    onClick={() => setSlowVoice((v) => !v)}
                    aria-pressed={slowVoice}
                    className="inline-flex min-h-[48px] items-center rounded-xl bg-[#F3F4F6] px-3.5 text-base font-extrabold text-[#374151] hover:bg-[#E5E7EB]"
                  >
                    {slowVoice ? '慢速朗读' : '正常语速'}
                  </button>
                )}
              </div>

              <span className="hidden items-center gap-1 text-sm font-bold text-[#059669] sm:inline-flex">
                <ShieldCheck className="h-4 w-4" />
                {isBlind
                  ? '盲练考核中 · 错 2 次自动亮提示'
                  : '模拟演练 · 点错不扣费'}
              </span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
