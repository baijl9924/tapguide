import { clampTarget } from './geometry';
import {
  CURRENT_SCHEMA_VERSION,
  type Step,
  type Tutorial,
} from './types';

export const RECOMMENDED_MAX_TEXT_LENGTH = 20;

export type ValidationResult =
  | { ok: true; tutorial: Tutorial }
  | { ok: false; error: string };

export function normalizeStepText(raw: string): {
  text: string;
  length: number;
  isLong: boolean;
} {
  const trimmed = raw.trim();
  const length = Array.from(trimmed).length;
  return {
    text: trimmed,
    length,
    isLong: length > RECOMMENDED_MAX_TEXT_LENGTH,
  };
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateStep(raw: unknown, index: number): { ok: true; step: Step } | { ok: false; error: string } {
  if (!isPlainObject(raw)) {
    return { ok: false, error: `第 ${index + 1} 步数据格式无效` };
  }

  const imageId = typeof raw.imageId === 'string' && raw.imageId.trim()
    ? raw.imageId.trim()
    : `img-${index + 1}`;
  const id = typeof raw.id === 'string' && raw.id.trim()
    ? raw.id.trim()
    : `step-${index + 1}`;

  if (!isPlainObject(raw.target)) {
    return { ok: false, error: `第 ${index + 1} 步缺少红圈目标位置` };
  }

  const tx = Number(raw.target.x);
  const ty = Number(raw.target.y);
  const tr = Number(raw.target.r);

  if (!Number.isFinite(tx) || !Number.isFinite(ty) || !Number.isFinite(tr)) {
    return { ok: false, error: `第 ${index + 1} 步红圈坐标数值无效` };
  }

  const shape =
    raw.target.shape === 'rect'
      ? ('rect' as const)
      : raw.target.shape === 'circle'
        ? ('circle' as const)
        : undefined;
  const tw = typeof raw.target.w === 'number' && Number.isFinite(raw.target.w) ? raw.target.w : undefined;
  const th = typeof raw.target.h === 'number' && Number.isFinite(raw.target.h) ? raw.target.h : undefined;

  const text = typeof raw.text === 'string' ? raw.text.trim() : '';
  if (!text) {
    return { ok: false, error: `第 ${index + 1} 步缺少提示文字` };
  }

  const step: Step = {
    id,
    imageId,
    target: clampTarget({ x: tx, y: ty, r: tr, shape, w: tw, h: th }),
    text,
  };

  if (typeof raw.dialectHint === 'string' && raw.dialectHint.trim()) {
    step.dialectHint = raw.dialectHint.trim();
  }

  if (
    typeof raw.imageDataUrl === 'string' &&
    (raw.imageDataUrl.startsWith('data:image/') ||
      (raw.imageDataUrl.startsWith('./screens/') && !raw.imageDataUrl.includes('..')))
  ) {
    step.imageDataUrl = raw.imageDataUrl;
  }
  if (typeof raw.imageWidth === 'number' && raw.imageWidth > 0) {
    step.imageWidth = raw.imageWidth;
  }
  if (typeof raw.imageHeight === 'number' && raw.imageHeight > 0) {
    step.imageHeight = raw.imageHeight;
  }
  if (typeof raw.audioId === 'string' && raw.audioId.trim()) {
    step.audioId = raw.audioId.trim();
  }
  if (
    typeof raw.audioDataUrl === 'string' &&
    (raw.audioDataUrl.startsWith('data:audio') ||
      (raw.audioDataUrl.startsWith('./audio/') &&
        raw.audioDataUrl.endsWith('.mp3') &&
        !raw.audioDataUrl.includes('..')))
  ) {
    step.audioDataUrl = raw.audioDataUrl;
  }
  if (typeof raw.audioDurationSec === 'number' && raw.audioDurationSec > 0) {
    step.audioDurationSec = raw.audioDurationSec;
  }

  return { ok: true, step };
}

export function validateTutorial(raw: unknown): ValidationResult {
  if (!isPlainObject(raw)) {
    return { ok: false, error: '教程文件格式不正确（应为 JSON 对象）' };
  }

  const version = raw.version;
  if (typeof version !== 'number' || !Number.isInteger(version)) {
    return { ok: false, error: '缺少有效的 schema version 字段' };
  }
  if (version > CURRENT_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `教程版本 v${version} 高于当前支持版本 v${CURRENT_SCHEMA_VERSION}，请更新应用`,
    };
  }
  if (version < 1) {
    return { ok: false, error: `无效的教程版本号：${version}` };
  }

  const id = typeof raw.id === 'string' && raw.id.trim()
    ? raw.id.trim()
    : `tut-${Date.now()}`;

  const title = typeof raw.title === 'string' ? raw.title.trim() : '';
  if (!title) {
    return { ok: false, error: '教程标题不能为空' };
  }

  if (!Array.isArray(raw.steps) || raw.steps.length === 0) {
    return { ok: false, error: '教程至少需要包含 1 个步骤' };
  }

  const steps: Step[] = [];
  for (let i = 0; i < raw.steps.length; i++) {
    const res = validateStep(raw.steps[i], i);
    if (!res.ok) return res;
    steps.push(res.step);
  }

  const createdAt =
    typeof raw.createdAt === 'number' && Number.isFinite(raw.createdAt)
      ? raw.createdAt
      : Date.now();

  const tutorial: Tutorial = {
    id,
    version: CURRENT_SCHEMA_VERSION,
    title,
    createdAt,
    steps,
  };

  if (typeof raw.subtitle === 'string' && raw.subtitle.trim()) {
    tutorial.subtitle = raw.subtitle.trim();
  }
  if (typeof raw.category === 'string' && raw.category.trim()) {
    tutorial.category = raw.category.trim();
  }
  if (typeof raw.estimatedMinutes === 'number' && raw.estimatedMinutes > 0) {
    tutorial.estimatedMinutes = raw.estimatedMinutes;
  }
  if (typeof raw.updatedAt === 'number' && Number.isFinite(raw.updatedAt)) {
    tutorial.updatedAt = raw.updatedAt;
  }
  if (typeof raw.isTemplate === 'boolean') {
    tutorial.isTemplate = raw.isTemplate;
  }

  return { ok: true, tutorial };
}

export function serializeTutorial(tutorial: Tutorial): string {
  const validated = validateTutorial(tutorial);
  if (!validated.ok) {
    throw new Error(validated.error);
  }
  return JSON.stringify(validated.tutorial, null, 2);
}

export function deserializeTutorial(rawJson: string): ValidationResult {
  if (typeof rawJson !== 'string' || !rawJson.trim()) {
    return { ok: false, error: '教程内容为空' };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'JSON 解析失败，请检查文件是否完整' };
  }
  return validateTutorial(parsed);
}

export function estimatePayloadSizeKB(tutorial: Tutorial): number {
  try {
    const bytes = new TextEncoder().encode(JSON.stringify(tutorial)).length;
    return Math.max(1, Math.round(bytes / 1024));
  } catch {
    return 1;
  }
}
