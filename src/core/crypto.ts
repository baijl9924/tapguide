/**
 * Zero-knowledge client-side encryption for TapGuide cloud share links.
 *
 * Design:
 * - Uses Web Crypto AES-256-GCM with a fresh 256-bit key and 96-bit random IV per publish.
 * - Binds the protocol tag as Additional Authenticated Data (AAD) so ciphertext cannot be
 *   replayed or modified silently.
 * - The decryption key is encoded into the URL `#k=<base64url>` fragment, which browsers
 *   never send over HTTP to the server, CDN, or proxy logs.
 */

export const E2EE_VERSION = 1 as const;
export const E2EE_ALG = 'A256GCM' as const;

const AAD_BYTES = new TextEncoder().encode('tapguide-e2ee-v1');
const KEY_BYTES = 32; // 256-bit AES key
const IV_BYTES = 12; // 96-bit GCM nonce

export interface EncryptedEnvelope {
  v: typeof E2EE_VERSION;
  alg: typeof E2EE_ALG;
  /** URL-safe Base64 (no padding) 12-byte IV */
  iv: string;
  /** Standard Base64 ciphertext + 16-byte GCM auth tag */
  ct: string;
}

export function isWebCryptoAvailable(): boolean {
  return (
    typeof globalThis !== 'undefined' &&
    typeof globalThis.crypto !== 'undefined' &&
    typeof globalThis.crypto.subtle !== 'undefined' &&
    typeof globalThis.crypto.getRandomValues === 'function'
  );
}

/** Chunked Uint8Array -> standard Base64 (avoids call-stack overflow on multi-MB payloads). */
export function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined' && typeof btoa === 'undefined') {
    return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('base64');
  }
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined' && typeof atob === 'undefined') {
    const buf = Buffer.from(b64, 'base64');
    return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  }
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

export function bytesToBase64Url(bytes: Uint8Array): string {
  return bytesToBase64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function base64UrlToBytes(b64url: string): Uint8Array {
  const cleaned = b64url.trim();
  if (!/^[A-Za-z0-9_-]+$/.test(cleaned)) {
    throw new Error('密钥格式无效');
  }
  const padded = cleaned.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (cleaned.length % 4)) % 4);
  return base64ToBytes(padded);
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

/**
 * Encrypts a UTF-8 plaintext string (e.g., serialized Tutorial JSON) locally using AES-256-GCM.
 * Returns both the server-storable envelope (ciphertext + IV) and the URL-fragment key.
 */
export async function encryptPayload(
  plaintext: string,
): Promise<{ envelope: EncryptedEnvelope; keyBase64Url: string }> {
  if (!isWebCryptoAvailable()) {
    throw new Error('当前浏览器环境不支持端到端加密（需要 HTTPS 或 localhost）');
  }
  const rawKey = new Uint8Array(KEY_BYTES);
  const iv = new Uint8Array(IV_BYTES);
  globalThis.crypto.getRandomValues(rawKey);
  globalThis.crypto.getRandomValues(iv);

  const cryptoKey = await globalThis.crypto.subtle.importKey(
    'raw',
    toArrayBuffer(rawKey),
    { name: 'AES-GCM' },
    false,
    ['encrypt'],
  );

  const encoded = new TextEncoder().encode(plaintext);
  const encryptedBuf = await globalThis.crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: toArrayBuffer(iv),
      additionalData: toArrayBuffer(AAD_BYTES),
      tagLength: 128,
    },
    cryptoKey,
    toArrayBuffer(encoded),
  );

  return {
    envelope: {
      v: E2EE_VERSION,
      alg: E2EE_ALG,
      iv: bytesToBase64Url(iv),
      ct: bytesToBase64(new Uint8Array(encryptedBuf)),
    },
    keyBase64Url: bytesToBase64Url(rawKey),
  };
}

/**
 * Decrypts an EncryptedEnvelope locally using the `#k=` URL-fragment key.
 * Rejects tampered ciphertexts, wrong keys, or invalid envelopes via GCM auth tag verification.
 */
export async function decryptPayload(
  envelope: EncryptedEnvelope,
  keyBase64Url: string,
): Promise<string> {
  if (!isWebCryptoAvailable()) {
    throw new Error('当前浏览器环境不支持端到端解密（需要 HTTPS 或 localhost）');
  }
  if (!envelope || envelope.v !== E2EE_VERSION || envelope.alg !== E2EE_ALG) {
    throw new Error('不支持的加密数据版本');
  }
  const rawKey = base64UrlToBytes(keyBase64Url);
  if (rawKey.byteLength !== KEY_BYTES) {
    throw new Error('解密密钥长度不正确');
  }
  const iv = base64UrlToBytes(envelope.iv);
  if (iv.byteLength !== IV_BYTES) {
    throw new Error('加密参数（IV）损坏');
  }
  const ciphertext = base64ToBytes(envelope.ct);
  if (ciphertext.byteLength < 16) {
    throw new Error('密文内容不完整');
  }

  const cryptoKey = await globalThis.crypto.subtle.importKey(
    'raw',
    toArrayBuffer(rawKey),
    { name: 'AES-GCM' },
    false,
    ['decrypt'],
  );

  try {
    const plainBuf = await globalThis.crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: toArrayBuffer(iv),
        additionalData: toArrayBuffer(AAD_BYTES),
        tagLength: 128,
      },
      cryptoKey,
      toArrayBuffer(ciphertext),
    );
    return new TextDecoder().decode(plainBuf);
  } catch {
    throw new Error('链接密钥不匹配或密文已被篡改，无法解密');
  }
}

/** Builds a share link where the key sits strictly inside the `#k=` URL fragment. */
export function buildEncryptedShareUrl(
  baseOriginAndPath: string,
  shortId: string,
  keyBase64Url: string,
): string {
  const cleanBase = baseOriginAndPath.split('?')[0].split('#')[0];
  return `${cleanBase}?s=${encodeURIComponent(shortId)}#k=${encodeURIComponent(keyBase64Url)}`;
}

/** Extracts the `#k=` decryption key from a window.location.hash string. */
export function parseKeyFromHash(hash: string): string | null {
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  const k = params.get('k');
  if (k && /^[A-Za-z0-9_-]{40,50}$/.test(k.trim())) {
    return k.trim();
  }
  return null;
}
