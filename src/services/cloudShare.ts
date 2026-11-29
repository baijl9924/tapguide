import {
  buildEncryptedShareUrl,
  decryptPayload,
  encryptPayload,
  isWebCryptoAvailable,
  type EncryptedEnvelope,
} from '../core/crypto';
import { deserializeTutorial, serializeTutorial } from '../core/serialization';
import type { Tutorial } from '../core/types';
import { hydrateTutorialMedia } from './media';

const LOCAL_RECORDS_KEY = 'tapguide_cloud_shares_v1';

export type CloudTtlDays = 1 | 7 | 30;
export type PublishStage = 'hydrating' | 'encrypting' | 'uploading';

export interface CloudShareRecord {
  tutorialId: string;
  shortId: string;
  shareUrl: string;
  deleteToken: string;
  createdAt: number;
  expiresAt: number;
  ttlDays: number;
  sizeBytes: number;
}

export interface CloudHealthInfo {
  available: boolean;
  maxBytes?: number;
  allowedTtlDays?: number[];
}

export type CloudFetchResult =
  | { ok: true; tutorial: Tutorial; expiresAt: number; shortId: string }
  | {
      ok: false;
      reason: 'missing_key' | 'expired' | 'not_found' | 'bad_key' | 'network' | 'invalid_data';
      message: string;
    };

function getApiBase(): string {
  const configured =
    typeof import.meta !== 'undefined' &&
    import.meta.env &&
    typeof import.meta.env.VITE_CLOUD_API_BASE === 'string'
      ? import.meta.env.VITE_CLOUD_API_BASE.trim()
      : '';
  return configured.replace(/\/+$/, '');
}

function readRecordMap(): Record<string, CloudShareRecord> {
  try {
    const raw = localStorage.getItem(LOCAL_RECORDS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CloudShareRecord>;
    if (!parsed || typeof parsed !== 'object') return {};
    const now = Date.now();
    const cleaned: Record<string, CloudShareRecord> = {};
    let pruned = false;
    for (const [k, rec] of Object.entries(parsed)) {
      if (rec && typeof rec.expiresAt === 'number' && rec.expiresAt > now && rec.shortId) {
        cleaned[k] = rec;
      } else {
        pruned = true;
      }
    }
    if (pruned) {
      localStorage.setItem(LOCAL_RECORDS_KEY, JSON.stringify(cleaned));
    }
    return cleaned;
  } catch {
    return {};
  }
}

function writeRecordMap(map: Record<string, CloudShareRecord>): void {
  try {
    localStorage.setItem(LOCAL_RECORDS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage errors
  }
}

export function getLocalCloudRecord(tutorialId: string): CloudShareRecord | null {
  const map = readRecordMap();
  return map[tutorialId] ?? null;
}

export function listLocalCloudRecords(): Record<string, CloudShareRecord> {
  return readRecordMap();
}

export function removeLocalCloudRecord(tutorialId: string): void {
  const map = readRecordMap();
  if (tutorialId in map) {
    delete map[tutorialId];
    writeRecordMap(map);
  }
}

/**
 * Probes `/api/health` to determine if the full-stack cloud storage backend is active.
 * Gracefully returns `{ available: false }` when hosted as a pure static site.
 */
export async function checkCloudHealth(): Promise<CloudHealthInfo> {
  const apiBase = getApiBase();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(`${apiBase}/api/health`, {
      method: 'GET',
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return { available: false };
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) return { available: false };
    const data = await res.json();
    if (data && data.ok === true && data.mode === 'e2ee-cloud') {
      return {
        available: true,
        maxBytes: typeof data.maxBytes === 'number' ? data.maxBytes : undefined,
        allowedTtlDays: Array.isArray(data.allowedTtlDays) ? data.allowedTtlDays : [1, 7, 30],
      };
    }
    return { available: false };
  } catch {
    return { available: false };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Hydrates media, encrypts the tutorial locally with AES-256-GCM, and uploads ONLY
 * the ciphertext to `/api/shares`. The decryption key stays strictly in `#k=...`.
 */
export async function publishEncryptedTutorial(
  tutorial: Tutorial,
  options?: {
    ttlDays?: CloudTtlDays;
    onStage?: (stage: PublishStage) => void;
  },
): Promise<CloudShareRecord> {
  if (!isWebCryptoAvailable()) {
    throw new Error('当前环境不支持端到端加密（请使用 HTTPS 正式链接或 localhost 打开）');
  }

  const ttlDays = options?.ttlDays ?? 30;
  options?.onStage?.('hydrating');
  const hydrated = await hydrateTutorialMedia(tutorial);
  const payloadTutorial: Tutorial = {
    ...hydrated,
    isTemplate: false,
  };

  options?.onStage?.('encrypting');
  const serialized = serializeTutorial(payloadTutorial);
  const { envelope, keyBase64Url } = await encryptPayload(serialized);

  options?.onStage?.('uploading');
  const apiBase = getApiBase();
  const res = await fetch(`${apiBase}/api/shares`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...envelope,
      ttlDays,
      meta: {
        stepCount: payloadTutorial.steps.length,
        hasVoice: payloadTutorial.steps.some((s) => Boolean(s.audioDataUrl)),
      },
    }),
  });

  if (!res.ok) {
    let errMsg = `云端保存失败（${res.status}）`;
    try {
      const errData = await res.json();
      if (typeof errData?.error === 'string') errMsg = errData.error;
    } catch {
      // ignore non-json error body
    }
    throw new Error(errMsg);
  }

  const created = (await res.json()) as {
    id: string;
    createdAt: number;
    expiresAt: number;
    ttlDays?: number;
    sizeBytes: number;
    deleteToken: string;
  };

  const base = `${window.location.origin}${window.location.pathname}`;
  const shareUrl = buildEncryptedShareUrl(base, created.id, keyBase64Url);

  const record: CloudShareRecord = {
    tutorialId: tutorial.id,
    shortId: created.id,
    shareUrl,
    deleteToken: created.deleteToken,
    createdAt: created.createdAt,
    expiresAt: created.expiresAt,
    ttlDays: created.ttlDays ?? ttlDays,
    sizeBytes: created.sizeBytes,
  };

  const map = readRecordMap();
  map[tutorial.id] = record;
  writeRecordMap(map);

  return record;
}

/**
 * Fetches ciphertext by `?s=<shortId>` and decrypts it locally with `#k=<key>`.
 */
export async function fetchAndDecryptCloudTutorial(
  shortId: string,
  keyBase64Url: string | null,
): Promise<CloudFetchResult> {
  if (!keyBase64Url) {
    return {
      ok: false,
      reason: 'missing_key',
      message: '链接缺少解密密钥，可能复制时被截断了，请让孩子重新完整发一次。',
    };
  }

  const apiBase = getApiBase();
  let res: Response;
  try {
    res = await fetch(`${apiBase}/api/shares/${encodeURIComponent(shortId)}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
  } catch {
    return {
      ok: false,
      reason: 'network',
      message: '网络不太顺畅，暂时连不上云端，请检查网络后重试。',
    };
  }

  if (res.status === 410) {
    return {
      ok: false,
      reason: 'expired',
      message: '这份练习卡片已超过有效期，系统为了保护隐私已自动销毁。',
    };
  }
  if (res.status === 404 || res.status === 400) {
    return {
      ok: false,
      reason: 'not_found',
      message: '找不到这份练习卡片，可能已被孩子撤回或链接有误。',
    };
  }
  if (!res.ok) {
    return {
      ok: false,
      reason: 'network',
      message: `暂时无法读取云端教程（错误码 ${res.status}），请稍后再试。`,
    };
  }

  let data: EncryptedEnvelope & { expiresAt?: number };
  try {
    data = await res.json();
  } catch {
    return {
      ok: false,
      reason: 'invalid_data',
      message: '云端返回的数据格式不正确。',
    };
  }

  let plainJson: string;
  try {
    plainJson = await decryptPayload(
      { v: data.v, alg: data.alg, iv: data.iv, ct: data.ct },
      keyBase64Url,
    );
  } catch {
    return {
      ok: false,
      reason: 'bad_key',
      message: '解密失败：链接末尾的密钥不完整或已损坏，请让孩子重新复制发一次。',
    };
  }

  const parsed = deserializeTutorial(plainJson);
  if (!parsed.ok) {
    return {
      ok: false,
      reason: 'invalid_data',
      message: `教程内容校验未通过：${parsed.error}`,
    };
  }

  return {
    ok: true,
    tutorial: { ...parsed.tutorial, isTemplate: false },
    expiresAt: typeof data.expiresAt === 'number' ? data.expiresAt : Date.now(),
    shortId,
  };
}

/**
 * Permanently destroys the encrypted ciphertext on the cloud server using the locally held delete token.
 */
export async function revokeCloudTutorial(record: CloudShareRecord): Promise<void> {
  const apiBase = getApiBase();
  const res = await fetch(`${apiBase}/api/shares/${encodeURIComponent(record.shortId)}`, {
    method: 'DELETE',
    headers: { 'X-Delete-Token': record.deleteToken },
  });
  if (!res.ok && res.status !== 404) {
    let errMsg = `撤回失败（${res.status}）`;
    try {
      const errData = await res.json();
      if (typeof errData?.error === 'string') errMsg = errData.error;
    } catch {
      // ignore
    }
    throw new Error(errMsg);
  }
  removeLocalCloudRecord(record.tutorialId);
}

export function formatExpiryDate(expiresAt: number): string {
  const d = new Date(expiresAt);
  const m = d.getMonth() + 1;
  const day = d.getDate();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${m} 月 ${day} 日 ${hh}:${mm}`;
}
