let sharedAudioCtx: AudioContext | null = null;
let sharedAudioElement: HTMLAudioElement | null = null;
let speechPrimed = false;
let audioElementPrimed = false;
let playGeneration = 0;

/** Minimal 44-byte silent PCM WAV to unlock HTML5 <audio> inside iOS Safari / WeChat user gestures. */
const SILENT_WAV_DATA_URL =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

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

function getSharedAudioElement(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!sharedAudioElement) {
    sharedAudioElement = new Audio();
    sharedAudioElement.preload = 'auto';
  }
  return sharedAudioElement;
}

function setPreservesPitch(audio: HTMLAudioElement): void {
  const anyAudio = audio as HTMLAudioElement & {
    preservesPitch?: boolean;
    mozPreservesPitch?: boolean;
    webkitPreservesPitch?: boolean;
  };
  try {
    anyAudio.preservesPitch = true;
    anyAudio.mozPreservesPitch = true;
    anyAudio.webkitPreservesPitch = true;
  } catch {
    // ignore unsupported flags
  }
}

/**
 * Must be invoked directly inside a user gesture handler (e.g. "开始学习（带声音）" click).
 * Unlocks Web Audio API, reusable HTML5 <audio> element, and SpeechSynthesis on iOS Safari & WeChat.
 */
export function unlockAudioOnGesture(): void {
  try {
    const ctx = getAudioContext();
    if (ctx) {
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    }
  } catch {
    // Graceful no-op
  }

  // Prime one reusable HTMLAudioElement inside the user click gesture so step 2..N
  // human-voice MP3s auto-play reliably on iOS Safari and WeChat built-in browser.
  if (!audioElementPrimed) {
    try {
      const audio = getSharedAudioElement();
      if (audio) {
        audio.src = SILENT_WAV_DATA_URL;
        audio.muted = true;
        const p = audio.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            audio.pause();
            audio.muted = false;
            audioElementPrimed = true;
          }).catch(() => {
            audio.muted = false;
          });
        } else {
          audio.muted = false;
          audioElementPrimed = true;
        }
      }
    } catch {
      // Graceful no-op
    }
  }

  try {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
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
  playGeneration += 1;
  if (sharedAudioElement) {
    try {
      sharedAudioElement.onplay = null;
      sharedAudioElement.onended = null;
      sharedAudioElement.onerror = null;
      sharedAudioElement.pause();
      sharedAudioElement.currentTime = 0;
    } catch {
      // ignore
    }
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

/**
 * Ranks available Chinese SpeechSynthesis voices so fallback TTS (for unrecorded custom
 * steps) prefers natural neural/online voices over robotic legacy SAPI voices.
 */
function pickBestChineseVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const zhVoices = voices.filter((v) => v.lang.toLowerCase().startsWith('zh'));
  if (zhVoices.length === 0) return null;

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const name = v.name.toLowerCase();
    const lang = v.lang.toLowerCase();
    let score = 0;
    if (lang.startsWith('zh-cn') || lang.startsWith('zh_cn')) score += 20;
    if (/xiaoxiao|xiaoyi|yunxi|yunyang/.test(name)) score += 100;
    if (/natural|online|neural/.test(name)) score += 80;
    if (/google\s*普通话|tingting|ting-ting|mei-jia|sin-ji|yu-shu/.test(name)) score += 60;
    if (/huihui|kangkang|yaoyao/.test(name)) score -= 40;
    return score;
  };

  return zhVoices.sort((a, b) => scoreVoice(b) - scoreVoice(a))[0];
}

export function speakChineseText(
  text: string,
  options?: { rate?: number; onStart?: () => void; onEnd?: () => void },
): void {
  stopAllVoice();
  const gen = playGeneration;
  if (!isSpeechSynthesisAvailable()) {
    options?.onEnd?.();
    return;
  }
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'zh-CN';
    utterance.rate = options?.rate ?? 0.85;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices?.() ?? [];
    const best = pickBestChineseVoice(voices);
    if (best) {
      utterance.voice = best;
    }

    utterance.onstart = () => {
      if (gen === playGeneration) options?.onStart?.();
    };
    utterance.onend = () => {
      if (gen === playGeneration) options?.onEnd?.();
    };
    utterance.onerror = () => {
      if (gen === playGeneration) options?.onEnd?.();
    };
    window.speechSynthesis.speak(utterance);
  } catch {
    options?.onEnd?.();
  }
}

/**
 * Plays a human-voice MP3 or recorded DataURL clip through the gesture-unlocked shared
 * audio element (preserving natural pitch at slow/normal playback speeds), and falls
 * back gracefully to Chinese TTS if audio fails or is unavailable.
 */
export function playClipWithTtsFallback(
  audioUrl: string | undefined,
  fallbackText: string,
  options?: {
    playbackRate?: number;
    ttsRate?: number;
    onStart?: () => void;
    onEnd?: () => void;
  },
): void {
  stopAllVoice();
  const gen = playGeneration;

  if (audioUrl) {
    try {
      const audio = getSharedAudioElement();
      if (audio) {
        audio.muted = false;
        audio.src = audioUrl;
        audio.playbackRate = options?.playbackRate ?? 1.0;
        setPreservesPitch(audio);

        const fallbackToTts = () => {
          if (gen !== playGeneration) return;
          speakChineseText(fallbackText, {
            rate: options?.ttsRate ?? 0.85,
            onStart: options?.onStart,
            onEnd: options?.onEnd,
          });
        };

        audio.onplay = () => {
          if (gen === playGeneration) options?.onStart?.();
        };
        audio.onended = () => {
          if (gen === playGeneration) options?.onEnd?.();
        };
        audio.onerror = fallbackToTts;

        const playPromise = audio.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(fallbackToTts);
        }
        return;
      }
    } catch {
      // Fall through to TTS
    }
  }

  speakChineseText(fallbackText, {
    rate: options?.ttsRate ?? 0.85,
    onStart: options?.onStart,
    onEnd: options?.onEnd,
  });
}

/**
 * Dual-channel elder voice player:
 * 1. Plays human-voice MP3 (built-in neural daughter voice) or child's recorded dialect audio.
 * 2. Automatically degrades to best available Chinese speechSynthesis if missing/blocked.
 * 3. Degrades silently to large on-screen text if browser has no TTS support (zero errors).
 */
export function playStepVoice(params: {
  audioDataUrl?: string;
  text: string;
  stepNumber?: number;
  rate?: number;
  playbackRate?: number;
  onStart?: () => void;
  onEnd?: () => void;
}): void {
  const spokenText =
    params.stepNumber !== undefined
      ? `第${params.stepNumber}步，${params.text}`
      : params.text;

  playClipWithTtsFallback(params.audioDataUrl, spokenText, {
    playbackRate: params.playbackRate ?? 1.0,
    ttsRate: params.rate ?? 0.85,
    onStart: params.onStart,
    onEnd: params.onEnd,
  });
}
