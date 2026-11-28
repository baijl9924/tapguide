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
  CheckCircle2,
  Eye,
  Home,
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
import type { Point, Size, Tutorial } from '../core/types';
import {
  playGentleMissTone,
  playStepVoice,
  playSuccessChime,
  playVictoryFanfare,
  speakChineseText,
  stopAllVoice,
  unlockAudioOnGesture,
} from '../services/audio';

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
    createPracticeState,
  );
  const [xlFont, setXlFont] = useState(false);
  const [slowVoice, setSlowVoice] = useState(true);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [toast, setToast] = useState<{ text: string; kind: 'ok' | 'warn' } | null>(null);
  const [containerSize, setContainerSize] = useState<Size>({ width: 0, height: 0 });
  const [naturalImageSize, setNaturalImageSize] = useState<Size>({
    width: 540,
    height: 960,
  });
  const [missRipple, setMissRipple] = useState<{ point: Point; key: number } | null>(
    null,
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const advanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const demoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const currentStep = tutorial.steps[state.currentStepIndex];

  // Measure stage dimensions synchronously before paint for instant alignment
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => {
      setContainerSize({ width: el.clientWidth, height: el.clientHeight });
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

  // Cleanup audio and timers on unmount
  useEffect(() => {
    return () => {
      stopAllVoice();
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (demoTimerRef.current) clearTimeout(demoTimerRef.current);
    };
  }, []);

  // Optional auto-demo trigger if user clicked "先看演示" from home
  useEffect(() => {
    if (startInDemo && state.phase === 'intro' && tutorial.steps.length > 0) {
      dispatch({ type: 'START_DEMO' });
    }
    // Only run on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update natural size fallback when step changes
  useEffect(() => {
    if (!currentStep) return;
    setNaturalImageSize({
      width: currentStep.imageWidth || 540,
      height: currentStep.imageHeight || 960,
    });
  }, [currentStep]);

  const showToast = useCallback((text: string, kind: 'ok' | 'warn') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast({ text, kind });
    toastTimerRef.current = setTimeout(() => setToast(null), 1250);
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

  // Auto-speak whenever entering a new step in practicing or demo mode
  useEffect(() => {
    if (state.phase === 'practicing' || state.phase === 'demo') {
      speakCurrentStep();
    }
  }, [state.phase, state.currentStepIndex, speakCurrentStep]);

  // Demo auto-progression timer
  useEffect(() => {
    if (demoTimerRef.current) {
      clearTimeout(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    if (state.phase !== 'demo') return;
    demoTimerRef.current = setTimeout(() => {
      dispatch({ type: 'DEMO_ADVANCE' });
    }, 3000);
    return () => {
      if (demoTimerRef.current) clearTimeout(demoTimerRef.current);
    };
  }, [state.phase, state.currentStepIndex]);

  // Celebration audio on completion
  useEffect(() => {
    if (state.phase === 'completed') {
      playVictoryFanfare();
      const timer = setTimeout(() => {
        speakChineseText('太棒了，全学会啦！', { rate: 0.88 });
      }, 360);
      return () => clearTimeout(timer);
    }
  }, [state.phase]);

  // Compute exact rendered image rect inside stage with 10px breathing margin
  const renderedRect = useMemo(() => {
    const pad = 10;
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

  const screenCircle = useMemo(() => {
    if (!currentStep || renderedRect.width <= 0) return null;
    return targetToScreenCircle(currentStep.target, renderedRect);
  }, [currentStep, renderedRect]);

  const handleStartPractice = () => {
    unlockAudioOnGesture();
    dispatch({ type: 'START_PRACTICE', now: Date.now() });
  };

  const handleStartDemo = () => {
    unlockAudioOnGesture();
    dispatch({ type: 'START_DEMO' });
  };

  const handleRestart = () => {
    unlockAudioOnGesture();
    dispatch({ type: 'RESTART', now: Date.now() });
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
      showToast('对啦！真棒 ✓', 'ok');
      dispatch({ type: 'TAP_HIT', now: Date.now() });
      if (advanceTimerRef.current) clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = setTimeout(() => {
        dispatch({ type: 'ADVANCE_STEP', now: Date.now() });
      }, 850);
    } else {
      playGentleMissTone();
      const nextWrongCount = state.stepWrongCount + 1;
      setMissRipple({ point: tapPoint, key: Date.now() });
      showToast(
        nextWrongCount >= 3 ? '看小手指这里，点红圈！' : '点亮着的红圈里面哦',
        'warn',
      );
      dispatch({ type: 'TAP_MISS', point: tapPoint });
      // Replay step voice to guide elder immediately
      speakCurrentStep();
    }
  };

  /* -------------------------------------------------------------------------
   * 1. Intro Screen (Unlocks WeChat / iOS Safari Audio via giant Start CTA)
   * ----------------------------------------------------------------------- */
  if (state.phase === 'intro') {
    return (
      <div className="flex min-h-[100dvh] flex-col bg-[#FAF6F0] text-[#1C1917]">
        <div className="flex items-center justify-between px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => {
              stopAllVoice();
              onExit();
            }}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-[#E2D8C8] bg-white px-4 text-base font-bold text-[#1C1917] shadow-xs transition hover:bg-[#F5EFE6]"
          >
            <ArrowLeft className="h-5 w-5" />
            返回首页
          </button>

          {onOpenPrint && (
            <button
              type="button"
              onClick={onOpenPrint}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border border-[#E2D8C8] bg-white px-4 text-base font-bold text-[#44403C] transition hover:bg-[#F5EFE6]"
            >
              <Printer className="h-5 w-5" />
              打印 A4 折页
            </button>
          )}
        </div>

        <main className="mx-auto flex w-full max-w-xl flex-1 flex-col items-center justify-center px-5 pb-10 text-center">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#FEE2E2] px-4 py-2 text-base font-extrabold text-[#B91C1C]">
            <Sparkles className="h-5 w-5" />
            长辈交互演练 · 共 {tutorial.steps.length} 步
          </div>

          <h1 className="mt-5 text-3xl font-black leading-tight tracking-tight text-[#1C1917] sm:text-5xl">
            {tutorial.title}
          </h1>

          <p className="mt-3.5 text-lg font-medium leading-relaxed text-[#57534E] sm:text-xl">
            {tutorial.subtitle || '跟着红圈一步步点，练两遍就记住啦！'}
          </p>

          {/* Clean Responsive Step Strip (no horizontal overflow or clipping) */}
          <div className="mt-6 grid w-full grid-cols-2 gap-2.5">
            {tutorial.steps.slice(0, 6).map((s, idx) => (
              <div
                key={s.id}
                className="flex items-center gap-2 rounded-2xl border border-[#E8DFD3] bg-white px-3 py-2.5 text-left text-sm font-bold text-[#44403C] shadow-xs"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#E0533C] text-xs font-black text-white">
                  {idx + 1}
                </span>
                <span className="truncate">{s.text}</span>
              </div>
            ))}
          </div>

          {/* Primary Gesture-Unlock Start Button */}
          <div className="mt-8 w-full space-y-3.5">
            <button
              type="button"
              onClick={handleStartPractice}
              className="flex min-h-[72px] w-full items-center justify-center gap-3 rounded-3xl bg-[#E0533C] px-6 py-4 text-2xl font-black text-white shadow-xl shadow-[#E0533C]/30 transition hover:bg-[#C8422C] active:scale-[0.98]"
            >
              <Play className="h-7 w-7 fill-current" />
              开始学习（带声音）
            </button>

            <button
              type="button"
              onClick={handleStartDemo}
              className="flex min-h-[60px] w-full items-center justify-center gap-2.5 rounded-3xl border-2 border-[#D6CCC2] bg-white px-6 py-3 text-xl font-extrabold text-[#1C1917] transition hover:bg-[#F5EFE6] active:scale-[0.99]"
            >
              <Eye className="h-6 w-6 text-[#E0533C]" />
              先看一遍怎么点（自动演示）
            </button>
          </div>

          <div className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-[#ECFDF5] px-4 py-2.5 text-base font-bold text-[#15803D]">
            <ShieldCheck className="h-5 w-5 shrink-0" />
            模拟练习放心点，点错了也不会扣费！
          </div>
        </main>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
   * 2. Completion Celebration Screen
   * ----------------------------------------------------------------------- */
  if (state.phase === 'completed') {
    const durationSec = getDurationSeconds(state);
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-[#FAF6F0] px-5 py-8 text-center text-[#1C1917]">
        <div className="w-full max-w-lg rounded-[32px] border border-[#E8DFD3] bg-white p-7 shadow-xl sm:p-9">
          <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-14 w-14" />
          </div>

          <h1 className="mt-5 text-4xl font-black text-[#1C1917]">
            学会啦！您真棒！
          </h1>
          <p className="mt-3 text-xl font-medium text-[#57534E]">
            「{tutorial.title}」全部 {state.totalSteps} 步都顺利完成啦！
          </p>

          {/* Encouraging Stats */}
          <div className="mt-6 grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-[#FAF6F0] p-3.5">
              <div className="text-2xl font-black text-[#E0533C]">
                {state.totalSteps} 步
              </div>
              <div className="mt-0.5 text-sm font-bold text-[#78716C]">全部练完</div>
            </div>
            <div className="rounded-2xl bg-[#ECFDF5] p-3.5">
              <div className="text-2xl font-black text-[#15803D]">
                {state.firstTrySteps} 步
              </div>
              <div className="mt-0.5 text-sm font-bold text-[#166534]">一次点对</div>
            </div>
            <div className="rounded-2xl bg-[#FEF3C7] p-3.5">
              <div className="text-2xl font-black text-[#B45309]">
                {durationSec} 秒
              </div>
              <div className="mt-0.5 text-sm font-bold text-[#92400E]">本次用时</div>
            </div>
          </div>

          <div className="mt-7 space-y-3">
            <button
              type="button"
              onClick={handleRestart}
              className="flex min-h-[64px] w-full items-center justify-center gap-2.5 rounded-2xl bg-[#E0533C] px-6 text-2xl font-black text-white shadow-lg shadow-[#E0533C]/25 transition hover:bg-[#C8422C] active:scale-[0.98]"
            >
              <RotateCcw className="h-6 w-6" />
              再练一遍（巩固记忆）
            </button>

            {onOpenPrint && (
              <button
                type="button"
                onClick={onOpenPrint}
                className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#E2D8C8] bg-[#FAF6F0] px-5 text-xl font-extrabold text-[#1C1917] transition hover:bg-[#F3ECE2]"
              >
                <Printer className="h-5 w-5" />
                打印 A4 纸质备忘折页
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                stopAllVoice();
                onExit();
              }}
              className="flex min-h-[56px] w-full items-center justify-center gap-2 rounded-2xl border-2 border-[#E2D8C8] bg-white px-5 text-xl font-extrabold text-[#44403C] transition hover:bg-[#FAF6F0]"
            >
              <Home className="h-5 w-5" />
              返回首页换个教程
            </button>
          </div>

          <p className="mt-5 text-base font-medium text-[#78716C]">
            回到真手机上，按刚才点过的位置操作就行！
          </p>
        </div>
      </div>
    );
  }

  /* -------------------------------------------------------------------------
   * 3. Fullscreen Single-Step Practice & Auto-Demo Screen
   * ----------------------------------------------------------------------- */
  const isDemo = state.phase === 'demo';
  const isStepSuccess = state.phase === 'step_success';
  const fingerAbove = currentStep ? currentStep.target.y > 0.78 : false;

  return (
    <div className="flex h-[100dvh] flex-col overflow-hidden bg-[#151311] text-white select-none">
      {/* Top Bar */}
      <header className="flex shrink-0 items-center justify-between gap-2 bg-[#1F1C19] px-3 py-2.5 sm:px-5">
        <button
          type="button"
          onClick={() => {
            stopAllVoice();
            onExit();
          }}
          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-xl bg-white/10 px-3.5 text-base font-bold text-white transition hover:bg-white/20"
        >
          <ArrowLeft className="h-5 w-5" />
          退出
        </button>

        <div className="flex flex-col items-center">
          <div className="text-lg font-black tracking-wide text-[#FDE68A] sm:text-xl">
            {getProgressLabel(state)}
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

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setXlFont((v) => !v)}
            className={`inline-flex min-h-[48px] items-center gap-1 rounded-xl px-3 text-base font-bold transition ${
              xlFont
                ? 'bg-[#E0533C] text-white'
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
            👀 正在演示每一步点哪里…
          </span>
          <button
            type="button"
            onClick={handleStartPractice}
            className="min-h-[40px] rounded-xl bg-[#1C1917] px-4 text-sm font-extrabold text-white"
          >
            我自己来点
          </button>
        </div>
      )}

      {/* Center Interactive Screenshot Stage */}
      <div
        ref={stageRef}
        onPointerDown={handleStageTap}
        className="relative flex-1 cursor-pointer overflow-hidden touch-manipulation"
        data-testid="elder-practice-stage"
      >
        {/* Toast Feedback */}
        {toast && (
          <div
            className={`pointer-events-none absolute top-3 left-1/2 z-30 -translate-x-1/2 whitespace-nowrap rounded-full px-6 py-2.5 text-xl font-black text-white shadow-xl ${
              toast.kind === 'ok' ? 'bg-emerald-600' : 'bg-orange-600'
            }`}
          >
            {toast.text}
          </div>
        )}

        {/* Exact-aligned Screenshot */}
        {currentStep && renderedRect.width > 0 && (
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
            draggable={false}
            style={{
              left: `${renderedRect.x}px`,
              top: `${renderedRect.y}px`,
              width: `${renderedRect.width}px`,
              height: `${renderedRect.height}px`,
            }}
            className="pointer-events-none absolute rounded-2xl shadow-2xl"
          />
        )}

        {/* Wrong-tap Ripple Indicator */}
        {missRipple && (
          <div
            key={missRipple.key}
            style={{
              left: `${missRipple.point.x}px`,
              top: `${missRipple.point.y}px`,
            }}
            className="tg-miss-ripple pointer-events-none absolute z-10 h-12 w-12 rounded-full border-4 border-amber-300"
          />
        )}

        {/* Breathing Red Target Circle */}
        {screenCircle && (
          <div
            key={`ring-${state.currentStepIndex}-${state.feedbackNonce}`}
            data-testid="target-red-circle"
            style={{
              left: `${screenCircle.cx}px`,
              top: `${screenCircle.cy}px`,
              width: `${Math.max(48, screenCircle.radiusPx * 2)}px`,
              height: `${Math.max(48, screenCircle.radiusPx * 2)}px`,
            }}
            className={`tg-ring-base pointer-events-none absolute z-20 flex items-center justify-center rounded-full border-[5px] ${
              isStepSuccess
                ? 'tg-ring-success border-emerald-500 bg-emerald-500/30'
                : state.feedbackNonce > 0 && state.stepWrongCount > 0
                  ? 'tg-ring-alert border-[#EF4444] bg-[#EF4444]/30'
                  : 'tg-ring-breathe border-[#EF4444] bg-[#EF4444]/18'
            }`}
          >
            {isStepSuccess ? (
              <span className="text-3xl font-black text-white drop-shadow">✓</span>
            ) : (
              <span className="h-3.5 w-3.5 rounded-full bg-[#EF4444] ring-4 ring-white/85" />
            )}
          </div>
        )}

        {/* Escalated Pointing Finger Arrow (after 3 wrong taps OR in Auto-Demo) */}
        {screenCircle && (state.showFingerHint || isDemo) && !isStepSuccess && (
          <div
            data-testid="finger-hint-arrow"
            style={{
              left: `${screenCircle.cx}px`,
              top: fingerAbove
                ? `${Math.max(24, screenCircle.cy - Math.max(30, screenCircle.radiusPx) - 48)}px`
                : `${screenCircle.cy + Math.max(30, screenCircle.radiusPx) + 6}px`,
            }}
            className={`pointer-events-none absolute z-30 flex items-center gap-1 whitespace-nowrap drop-shadow-lg ${
              fingerAbove ? 'tg-finger-down' : 'tg-finger-up'
            }`}
          >
            <span className="text-4xl">{fingerAbove ? '👇' : '👆'}</span>
            <span className="rounded-full bg-[#DC2626] px-3.5 py-1 text-lg font-black text-white shadow">
              点这里
            </span>
          </div>
        )}
      </div>

      {/* Bottom High-Contrast Giant Prompt Card */}
      {currentStep && (
        <section className="shrink-0 border-t-4 border-[#E8DFD3] bg-[#FFFDF9] px-4 py-3.5 text-[#1C1917] sm:px-6 sm:py-4">
          <div className="mx-auto max-w-2xl">
            <div className="flex items-center gap-3.5">
              {/* Giant Speaker Button (>= 64px) */}
              <button
                type="button"
                onClick={() => {
                  unlockAudioOnGesture();
                  speakCurrentStep();
                }}
                aria-label="再听一遍语音提示"
                className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl font-extrabold transition active:scale-95 ${
                  isSpeaking
                    ? 'bg-[#E0533C] text-white shadow-md'
                    : 'bg-[#FEE2E2] text-[#B91C1C] hover:bg-[#FECACA]'
                }`}
              >
                <Volume2 className="h-7 w-7" />
                <span className="mt-0.5 text-xs">
                  {currentStep.audioDataUrl ? '原声' : '重听'}
                </span>
              </button>

              {/* Giant Elder Prompt Text (>= 28px) */}
              <div className="min-w-0 flex-1">
                <p
                  data-testid="elder-step-prompt"
                  className={`font-black leading-snug text-[#1C1917] ${
                    xlFont ? 'text-[34px]' : 'text-[28px]'
                  }`}
                >
                  第 {state.currentStepIndex + 1} 步：{currentStep.text}
                </p>
              </div>
            </div>

            {/* Subtle Helper Bar */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-[#78716C]">
              <div className="flex items-center gap-2">
                {!currentStep.audioDataUrl && (
                  <button
                    type="button"
                    onClick={() => setSlowVoice((v) => !v)}
                    className="rounded-lg bg-[#F3ECE2] px-2.5 py-1 text-xs font-extrabold text-[#44403C] hover:bg-[#E8DFD3]"
                  >
                    语速：{slowVoice ? '慢速（推荐）' : '正常'}
                  </button>
                )}
                {!isDemo && (
                  <button
                    type="button"
                    onClick={handleStartDemo}
                    className="rounded-lg bg-[#FEF3C7] px-2.5 py-1 text-xs font-extrabold text-[#92400E] hover:bg-[#FDE68A]"
                  >
                    看不懂？看一遍演示
                  </button>
                )}
              </div>

              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                <ShieldCheck className="h-4 w-4" />
                模拟演练 · 点错不扣费
              </span>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
