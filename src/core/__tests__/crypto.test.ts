import { describe, expect, it } from 'vitest';
import {
  buildEncryptedShareUrl,
  decryptPayload,
  E2EE_ALG,
  E2EE_VERSION,
  encryptPayload,
  parseKeyFromHash,
} from '../crypto';
import { serializeTutorial, deserializeTutorial } from '../serialization';
import { BUILTIN_TEMPLATES } from '../../data/templates';

describe('E2EE AES-256-GCM cloud share crypto', () => {
  it('encrypts and decrypts a full serialized tutorial round-trip cleanly', async () => {
    const original = BUILTIN_TEMPLATES[0];
    const json = serializeTutorial(original);

    const { envelope, keyBase64Url } = await encryptPayload(json);
    expect(envelope.v).toBe(E2EE_VERSION);
    expect(envelope.alg).toBe(E2EE_ALG);
    expect(keyBase64Url).toMatch(/^[A-Za-z0-9_-]{43}$/);

    // Ciphertext must never leak Chinese title or step instructions in plaintext
    expect(envelope.ct).not.toContain('自动续费');
    expect(envelope.ct).not.toContain('autopay');

    const decrypted = await decryptPayload(envelope, keyBase64Url);
    expect(decrypted).toBe(json);

    const parsed = deserializeTutorial(decrypted);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.tutorial.title).toBe(original.title);
      expect(parsed.tutorial.steps.length).toBe(original.steps.length);
    }
  });

  it('produces unique keys and ciphertexts even for identical inputs (random key + IV)', async () => {
    const a = await encryptPayload('same-secret-payload');
    const b = await encryptPayload('same-secret-payload');
    expect(a.keyBase64Url).not.toBe(b.keyBase64Url);
    expect(a.envelope.iv).not.toBe(b.envelope.iv);
    expect(a.envelope.ct).not.toBe(b.envelope.ct);
  });

  it('rejects decryption with a wrong key', async () => {
    const { envelope } = await encryptPayload('妈妈的银行卡尾号已打码');
    const other = await encryptPayload('another');
    await expect(decryptPayload(envelope, other.keyBase64Url)).rejects.toThrow(/无法解密/);
  });

  it('detects tampered ciphertext via GCM authentication tag', async () => {
    const { envelope, keyBase64Url } = await encryptPayload('hello elder');
    const flippedChar = envelope.ct[0] === 'A' ? 'B' : 'A';
    const tampered = { ...envelope, ct: flippedChar + envelope.ct.slice(1) };
    await expect(decryptPayload(tampered, keyBase64Url)).rejects.toThrow(/无法解密/);
  });

  it('builds and parses fragment-only share URLs without leaking the key into query params', async () => {
    const { keyBase64Url } = await encryptPayload('test');
    const url = buildEncryptedShareUrl(
      'https://tapguide-c0eb8y8o8rn.qoder.website/?old=1#oldhash',
      'k9m3x8p2',
      keyBase64Url,
    );
    const parsed = new URL(url);
    expect(parsed.searchParams.get('s')).toBe('k9m3x8p2');
    expect(parsed.searchParams.has('k')).toBe(false);
    expect(parseKeyFromHash(parsed.hash)).toBe(keyBase64Url);
    // Tolerates extra hash params added by messaging clients
    expect(parseKeyFromHash(`#k=${keyBase64Url}&from=timeline`)).toBe(keyBase64Url);
    expect(parseKeyFromHash('')).toBeNull();
    expect(parseKeyFromHash('#k=short')).toBeNull();
  });

  it('handles multi-megabyte payloads without stack overflow', async () => {
    const large = 'A'.repeat(2 * 1024 * 1024);
    const { envelope, keyBase64Url } = await encryptPayload(large);
    const out = await decryptPayload(envelope, keyBase64Url);
    expect(out.length).toBe(large.length);
  });
});
