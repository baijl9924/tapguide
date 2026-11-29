import type { Tutorial } from '../core/types';

export interface CompressedImageResult {
  dataUrl: string;
  width: number;
  height: number;
  originalKB: number;
  compressedKB: number;
}

export interface MosaicBrushPoint {
  /** Normalized 0..1 image coordinate */
  x: number;
  y: number;
  /** Brush radius normalized to short side (default ~0.045) */
  r: number;
}

/**
 * Loads an image File and compresses it so its longest side is <= maxLongEdge (default 1280px).
 * Outputs WebP if supported by browser canvas, otherwise falls back cleanly to JPEG.
 */
export async function compressImageFile(
  file: File,
  maxLongEdge = 1280,
): Promise<CompressedImageResult> {
  const originalKB = Math.max(1, Math.round(file.size / 1024));
  const objectUrl = URL.createObjectURL(file);

  try {
    const img = await loadImage(objectUrl);
    const srcW = img.naturalWidth || img.width || 540;
    const srcH = img.naturalHeight || img.height || 960;

    const scale = Math.min(1, maxLongEdge / Math.max(srcW, srcH));
    const width = Math.max(1, Math.round(srcW * scale));
    const height = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('浏览器画布初始化失败');
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    // Prefer WebP for smaller offline HTML & IndexedDB footprint, fallback to JPEG
    let dataUrl = canvas.toDataURL('image/webp', 0.82);
    if (!dataUrl.startsWith('data:image/webp')) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.82);
    }

    const compressedKB = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
    return { dataUrl, width, height, originalKB, compressedKB };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('图片读取失败，请选择常见 PNG/JPG/WebP 截图'));
    img.src = src;
  });
}

async function urlToDataUrl(url: string): Promise<string> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const blob = await res.blob();
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () =>
      typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('encode failed'));
    reader.onerror = () => reject(new Error('read failed'));
    reader.readAsDataURL(blob);
  });
}

/**
 * Hydrates any relative built-in screenshot URLs (e.g. `./screens/*.jpg`) into
 * self-contained Base64 DataURLs so exported offline HTML and `.tapguide.json`
 * files work 100% offline with zero network dependencies.
 */
export async function hydrateTutorialMedia(tutorial: Tutorial): Promise<Tutorial> {
  const steps = await Promise.all(
    tutorial.steps.map(async (step) => {
      let nextStep = step;
      if (step.imageDataUrl && !step.imageDataUrl.startsWith('data:')) {
        try {
          const embeddedImg = await urlToDataUrl(step.imageDataUrl);
          nextStep = { ...nextStep, imageDataUrl: embeddedImg };
        } catch {
          // keep original path
        }
      }
      if (step.audioDataUrl && !step.audioDataUrl.startsWith('data:')) {
        try {
          const embeddedAudio = await urlToDataUrl(step.audioDataUrl);
          nextStep = { ...nextStep, audioDataUrl: embeddedAudio };
        } catch {
          // keep original path
        }
      }
      return nextStep;
    }),
  );
  return { ...tutorial, steps };
}

/**
 * Permanently applies pixelated privacy mosaic blocks onto an image DataURL
 * to conceal phone numbers, bank balances, or account IDs locally in the browser.
 */
export async function applyMosaicToImage(
  imageDataUrl: string,
  points: MosaicBrushPoint[],
): Promise<{ dataUrl: string; width: number; height: number }> {
  const img = await loadImage(imageDataUrl);
  const w = img.naturalWidth || 540;
  const h = img.naturalHeight || 960;

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { dataUrl: imageDataUrl, width: w, height: h };
  }

  ctx.drawImage(img, 0, 0, w, h);

  if (points.length > 0) {
    const blockSize = Math.max(10, Math.round(Math.min(w, h) / 36));
    const shortSide = Math.min(w, h);

    // Create a pixelated version offscreen for crisp mosaic sampling
    const smallW = Math.max(4, Math.ceil(w / blockSize));
    const smallH = Math.max(4, Math.ceil(h / blockSize));
    const tinyCanvas = document.createElement('canvas');
    tinyCanvas.width = smallW;
    tinyCanvas.height = smallH;
    const tinyCtx = tinyCanvas.getContext('2d');
    if (tinyCtx) {
      tinyCtx.drawImage(canvas, 0, 0, smallW, smallH);

      const mosaicCanvas = document.createElement('canvas');
      mosaicCanvas.width = w;
      mosaicCanvas.height = h;
      const mosaicCtx = mosaicCanvas.getContext('2d');
      if (mosaicCtx) {
        mosaicCtx.imageSmoothingEnabled = false;
        mosaicCtx.drawImage(tinyCanvas, 0, 0, smallW, smallH, 0, 0, w, h);

        ctx.save();
        ctx.beginPath();
        for (const pt of points) {
          const cx = pt.x * w;
          const cy = pt.y * h;
          const rad = Math.max(14, pt.r * shortSide);
          ctx.moveTo(cx + rad, cy);
          ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        }
        ctx.clip();
        ctx.drawImage(mosaicCanvas, 0, 0);
        ctx.restore();
      }
    }
  }

  let out = canvas.toDataURL('image/webp', 0.85);
  if (!out.startsWith('data:image/webp')) {
    out = canvas.toDataURL('image/jpeg', 0.85);
  }
  return { dataUrl: out, width: w, height: h };
}

export interface RecordedAudioResult {
  audioDataUrl: string;
  durationSec: number;
}

export const MAX_RECORDING_SECONDS = 15;

export function isRecordingSupported(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'
  );
}

function pickSupportedAudioMime(): string | undefined {
  if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) {
    return undefined;
  }
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return undefined;
}

export class VoiceRecorderSession {
  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private startedAt = 0;
  private autoStopTimer: ReturnType<typeof setTimeout> | null = null;
  private analyser: AnalyserNode | null = null;
  private audioCtx: AudioContext | null = null;
  private rafId: number | null = null;

  async start(options: {
    maxSeconds?: number;
    onLevel?: (level01: number) => void;
    onAutoStop?: (result: RecordedAudioResult) => void;
  }): Promise<void> {
    if (!isRecordingSupported()) {
      throw new Error('当前浏览器不支持录音，可直接保存文字由系统语音朗读');
    }

    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const mimeType = pickSupportedAudioMime();
    this.chunks = [];
    this.startedAt = Date.now();

    this.mediaRecorder = mimeType
      ? new MediaRecorder(this.stream, { mimeType, audioBitsPerSecond: 32000 })
      : new MediaRecorder(this.stream);

    this.mediaRecorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        this.chunks.push(ev.data);
      }
    };

    // Live audio level feedback
    if (options.onLevel) {
      try {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AC) {
          this.audioCtx = new AC();
          const src = this.audioCtx.createMediaStreamSource(this.stream);
          this.analyser = this.audioCtx.createAnalyser();
          this.analyser.fftSize = 256;
          src.connect(this.analyser);
          const buf = new Uint8Array(this.analyser.frequencyBinCount);
          const tick = () => {
            if (!this.analyser) return;
            this.analyser.getByteFrequencyData(buf);
            let sum = 0;
            for (let i = 0; i < buf.length; i++) sum += buf[i];
            const avg = sum / buf.length / 255;
            options.onLevel?.(Math.min(1, avg * 2.4));
            this.rafId = requestAnimationFrame(tick);
          };
          this.rafId = requestAnimationFrame(tick);
        }
      } catch {
        // Optional meter only
      }
    }

    this.mediaRecorder.start(200);

    const limitSec = options.maxSeconds ?? MAX_RECORDING_SECONDS;
    this.autoStopTimer = setTimeout(() => {
      this.stop().then((res) => {
        if (res) options.onAutoStop?.(res);
      });
    }, limitSec * 1000);
  }

  async stop(): Promise<RecordedAudioResult | null> {
    if (this.autoStopTimer) {
      clearTimeout(this.autoStopTimer);
      this.autoStopTimer = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.audioCtx) {
      try {
        await this.audioCtx.close();
      } catch {
        // ignore
      }
      this.audioCtx = null;
      this.analyser = null;
    }

    const recorder = this.mediaRecorder;
    if (!recorder || recorder.state === 'inactive') {
      this.cleanupStream();
      return null;
    }

    const durationSec = Math.max(
      1,
      Math.min(MAX_RECORDING_SECONDS, Math.round((Date.now() - this.startedAt) / 1000)),
    );

    const audioDataUrl = await new Promise<string>((resolve, reject) => {
      recorder.onstop = () => {
        const mime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(this.chunks, { type: mime });
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve(typeof reader.result === 'string' ? reader.result : '');
        };
        reader.onerror = () => reject(new Error('录音编码失败'));
        reader.readAsDataURL(blob);
      };
      try {
        recorder.stop();
      } catch (err) {
        reject(err);
      }
    });

    this.cleanupStream();
    this.mediaRecorder = null;
    if (!audioDataUrl) return null;
    return { audioDataUrl, durationSec };
  }

  cancel(): void {
    if (this.autoStopTimer) {
      clearTimeout(this.autoStopTimer);
      this.autoStopTimer = null;
    }
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      try {
        this.mediaRecorder.onstop = null;
        this.mediaRecorder.stop();
      } catch {
        // ignore
      }
    }
    this.mediaRecorder = null;
    this.cleanupStream();
  }

  private cleanupStream(): void {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }
  }
}
