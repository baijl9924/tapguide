let sharedAudioCtx: AudioContext | null = null;
let currentAudioElement: HTMLAudioElement | null = null;
let speechPrimed = false;

function getAudioContext(): AudioContext | null {
  try {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AC();
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

/**
 * Must be invoked directly inside a user gesture handler (e.g. "开始练习（带声音）" click).
 * Unlocks Web Audio API and SpeechSynthesis on iOS Safari and WeChat built-in browser.
 */
export function unlockAudioOnGesture(): void {
  try {
    const ctx = getAudioContext();
    if (ctx) {
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      // Play a silent 1-sample buffer to satisfy strict iOS/WeChat autoplay gates
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    }
  } catch {
    // Graceful no-op
  }

  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      // iOS Safari / WeChat-iOS only allow speechSynthesis after a speak() call made
      // synchronously inside a user gesture. Prime it once with a silent utterance.
      if (!speechPrimed && typeof SpeechSynthesisUtterance !== 'undefined') {
        const primer = new SpeechSynthesisUtterance(' ');
        primer.volume = 0;
        primer.lang = 'zh-CN';
        window.speechSynthesis.speak(primer);
        speechPrimed = true;
      }
    }
  } catch {
    // Graceful no-op
  }
}

export function stopAllVoice(): void {
  if (currentAudioElement) {
    try {
      currentAudioElement.pause();
      currentAudioElement.currentTime = 0;
    } catch {
      // ignore
    }
    currentAudioElement = null;
  }
  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // ignore
  }
}

export function playSuccessChime(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99]; // C5 - E5 - G5 warm triad
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.075;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(0.14, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.26);
    });
  } catch {
    // Safe fallback
  }
}

export function playGentleMissTone(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const notes = [330, 277];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t0 = now + idx * 0.09;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(0.1, t0 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.2);
    });
  } catch {
    // Safe fallback
  }
}

export function playVictoryFanfare(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') void ctx.resume();
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t0 = now + idx * 0.1;
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.001, t0);
      gain.gain.exponentialRampToValueAtTime(0.15, t0 + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.36);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.38);
    });
  } catch {
    // Safe fallback
  }
}

export function isSpeechSynthesisAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function speakChineseText(
  text: string,
  options?: { rate?: number; onStart?: () => void; onEnd?: () => void },
): void {
  stopAllVoice();
  if (!isSpeechSynthesisAvailable()) {
    options?.onEnd?.();
    return;
  }
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = options?.rate ?? 0.8;
    utterance.pitch = 1.0;

    // Pick a zh-CN voice if available
    const voices = window.speechSynthesis.getVoices?.() ?? [];
    const zhVoice =
      voices.find((v) => v.lang.toLowerCase().startsWith('zh-cn')) ??
      voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
    if (zhVoice) {
      utterance.voice = zhVoice;
    }

    utterance.onstart = () => options?.onStart?.();
    utterance.onend = () => options?.onEnd?.();
    utterance.onerror = () => options?.onEnd?.();
    window.speechSynthesis.speak(utterance);
  } catch {
    // Never throw when TTS engine is missing or blocked
    options?.onEnd?.();
  }
}

/**
 * Dual-channel elder voice player:
 * 1. Plays child's recorded dialect audio when present.
 * 2. Automatically degrades to slow Chinese speechSynthesis if no audio or playback is blocked.
 * 3. Degrades silently to text-only if browser has no TTS support (zero errors).
 */
export function playStepVoice(params: {
  audioDataUrl?: string;
  text: string;
  stepNumber?: number;
  rate?: number;
  onStart?: () => void;
  onEnd?: () => void;
}): void {
  stopAllVoice();
  const spokenText =
    params.stepNumber !== undefined
      ? `第${params.stepNumber}步，${params.text}`
      : params.text;

  if (params.audioDataUrl) {
    try {
      const audio = new Audio(params.audioDataUrl);
      currentAudioElement = audio;
      audio.onplay = () => params.onStart?.();
      audio.onended = () => {
        if (currentAudioElement === audio) currentAudioElement = null;
        params.onEnd?.();
      };
      audio.onerror = () => {
        if (currentAudioElement === audio) currentAudioElement = null;
        speakChineseText(spokenText, {
          rate: params.rate ?? 0.8,
          onStart: params.onStart,
          onEnd: params.onEnd,
        });
      };
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          speakChineseText(spokenText, {
            rate: params.rate ?? 0.8,
            onStart: params.onStart,
            onEnd: params.onEnd,
          });
        });
      }
      return;
    } catch {
      // Fallback to TTS below
    }
  }

  speakChineseText(spokenText, {
    rate: params.rate ?? 0.8,
    onStart: params.onStart,
    onEnd: params.onEnd,
  });
}
