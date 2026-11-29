import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error -- server/app.mjs is runtime ESM without .d.ts
import { createApp } from '../../../server/app.mjs';
import { decryptPayload, encryptPayload } from '../crypto';
import { deserializeTutorial, serializeTutorial } from '../serialization';
import { BUILTIN_TEMPLATES } from '../../data/templates';

async function startTestServer(opts: Record<string, unknown> = {}) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tapguide-api-test-'));
  const distDir = path.join(tmpDir, 'dist');
  const dataDir = path.join(tmpDir, 'shares');
  fs.mkdirSync(distDir, { recursive: true });
  fs.writeFileSync(path.join(distDir, 'index.html'), '<!doctype html><h1>TapGuide</h1>');

  const { server, store } = createApp({ distDir, dataDir, ...opts });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : 0;

  return {
    baseUrl: `http://127.0.0.1:${port}`,
    dataDir: store.rootDir as string,
    close: async () => {
      server.closeAllConnections?.();
      await new Promise<void>((resolve) => server.close(() => resolve()));
      fs.rmSync(tmpDir, { recursive: true, force: true });
    },
  };
}

describe('E2EE Cloud Storage API (server/app.mjs + server/store.mjs)', () => {
  const cleanups: (() => Promise<void>)[] = [];

  afterEach(async () => {
    while (cleanups.length > 0) {
      const fn = cleanups.pop();
      if (fn) await fn();
    }
  });

  it('supports full zero-knowledge round-trip: encrypt -> upload -> verify disk has no plaintext -> fetch -> decrypt -> revoke', async () => {
    const srv = await startTestServer();
    cleanups.push(srv.close);

    // 1. Health check
    const healthRes = await fetch(`${srv.baseUrl}/api/health`);
    expect(healthRes.status).toBe(200);
    const health = await healthRes.json();
    expect(health.ok).toBe(true);
    expect(health.mode).toBe('e2ee-cloud');

    // 2. Client-side encrypt a tutorial containing sensitive-looking text
    const secretTutorial = {
      ...BUILTIN_TEMPLATES[0],
      id: 'tut-custom-secret',
      isTemplate: false,
      title: '妈妈专属：银行卡解绑练习 62228888',
    };
    const plaintext = serializeTutorial(secretTutorial);
    const { envelope, keyBase64Url } = await encryptPayload(plaintext);

    // 3. Upload ciphertext only
    const postRes = await fetch(`${srv.baseUrl}/api/shares`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...envelope,
        ttlDays: 7,
        meta: { stepCount: secretTutorial.steps.length, hasVoice: false },
      }),
    });
    expect(postRes.status).toBe(201);
    const created = await postRes.json();
    expect(created.id).toMatch(/^[23456789abcdefghjkmnpqrstuvwxyz]{10}$/);
    expect(typeof created.deleteToken).toBe('string');
    expect(created.expiresAt).toBeGreaterThan(Date.now() + 6 * 86400 * 1000);

    // 4. Verify zero-knowledge on disk: neither title nor deleteToken appears in plaintext!
    const storedRaw = fs.readFileSync(path.join(srv.dataDir, `${created.id}.json`), 'utf8');
    expect(storedRaw).not.toContain('62228888');
    expect(storedRaw).not.toContain('银行卡');
    expect(storedRaw).not.toContain(created.deleteToken);

    // 5. Fetch by short ID and decrypt locally
    const getRes = await fetch(`${srv.baseUrl}/api/shares/${created.id}`);
    expect(getRes.status).toBe(200);
    expect(getRes.headers.get('x-content-type-options')).toBe('nosniff');
    expect(getRes.headers.get('referrer-policy')).toBe('no-referrer');
    const fetched = await getRes.json();
    expect(fetched.deleteTokenHash).toBeUndefined();

    const decrypted = await decryptPayload(fetched, keyBase64Url);
    const parsed = deserializeTutorial(decrypted);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.tutorial.title).toBe(secretTutorial.title);
      expect(parsed.tutorial.steps.length).toBe(secretTutorial.steps.length);
    }

    // 6. Reject deletion with wrong token
    const badDel = await fetch(`${srv.baseUrl}/api/shares/${created.id}`, {
      method: 'DELETE',
      headers: { 'X-Delete-Token': 'wrong-token-1234567890' },
    });
    expect(badDel.status).toBe(403);

    // 7. Revoke with real token -> gone
    const okDel = await fetch(`${srv.baseUrl}/api/shares/${created.id}`, {
      method: 'DELETE',
      headers: { 'X-Delete-Token': created.deleteToken },
    });
    expect(okDel.status).toBe(200);

    const afterDel = await fetch(`${srv.baseUrl}/api/shares/${created.id}`);
    expect(afterDel.status).toBe(404);
  });

  it('rejects path traversal IDs, oversized payloads, invalid envelopes, and returns 410 for expired shares', async () => {
    const srv = await startTestServer({ maxBodyBytes: 1024 });
    cleanups.push(srv.close);

    // Path traversal attempt
    const trav = await fetch(`${srv.baseUrl}/api/shares/..%2F..%2Fetc%2Fpasswd`);
    expect(trav.status).toBe(400);

    // Invalid envelope
    const badBody = await fetch(`${srv.baseUrl}/api/shares`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ v: 1, alg: 'NONE', iv: 'bad', ct: 'bad' }),
    });
    expect(badBody.status).toBe(400);

    // Oversized body -> 413
    const huge = await fetch(`${srv.baseUrl}/api/shares`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ v: 1, alg: 'A256GCM', iv: 'abcdefghijkl', ct: 'A'.repeat(2048) }),
    });
    expect(huge.status).toBe(413);

    // Expired share -> 410 Gone and purged from disk
    const { envelope } = await encryptPayload('ephemeral');
    const postRes = await fetch(`${srv.baseUrl}/api/shares`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(envelope),
    });
    const { id } = await postRes.json();
    const fp = path.join(srv.dataDir, `${id}.json`);
    const rec = JSON.parse(fs.readFileSync(fp, 'utf8'));
    rec.expiresAt = Date.now() - 1000;
    fs.writeFileSync(fp, JSON.stringify(rec));

    const expiredRes = await fetch(`${srv.baseUrl}/api/shares/${id}`);
    expect(expiredRes.status).toBe(410);
    expect(fs.existsSync(fp)).toBe(false);
  });

  it('enforces per-IP rate limiting on uploads and serves SPA fallback for non-API routes', async () => {
    const srv = await startTestServer({ rateLimitMax: 2, rateLimitWindowMs: 60_000 });
    cleanups.push(srv.close);

    const { envelope } = await encryptPayload('rate-test');
    const send = () =>
      fetch(`${srv.baseUrl}/api/shares`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(envelope),
      });

    expect((await send()).status).toBe(201);
    expect((await send()).status).toBe(201);
    expect((await send()).status).toBe(429);

    const spa = await fetch(`${srv.baseUrl}/?s=abc`);
    expect(spa.status).toBe(200);
    expect(await spa.text()).toContain('TapGuide');
  });
});
