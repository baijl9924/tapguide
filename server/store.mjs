/**
 * Zero-dependency file-backed ciphertext store for TapGuide E2EE cloud shares.
 *
 * Security & durability properties:
 * - Only stores AES-256-GCM ciphertext envelopes; plaintext never reaches disk.
 * - Strict short-ID allowlist + resolved path containment prevents path traversal.
 * - Delete tokens are hashed with SHA-256 and verified with crypto.timingSafeEqual.
 * - Atomic temp-file + rename writes prevent partial/corrupted reads.
 * - Automatic TTL expiry check on read + background sweep.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ID_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz'; // unambiguous, URL-safe
const ID_LENGTH = 10;
export const SHORT_ID_REGEX = /^[23456789abcdefghjkmnpqrstuvwxyz]{8,16}$/;
export const ALLOWED_TTL_DAYS = [1, 7, 30];
export const DEFAULT_TTL_DAYS = 30;
export const DEFAULT_MAX_BYTES = 12 * 1024 * 1024; // 12 MB encrypted payload cap

function randomShortId() {
  const bytes = crypto.randomBytes(ID_LENGTH);
  let out = '';
  for (let i = 0; i < ID_LENGTH; i++) {
    out += ID_ALPHABET[bytes[i] % ID_ALPHABET.length];
  }
  return out;
}

function sha256Hex(value) {
  return crypto.createHash('sha256').update(String(value), 'utf8').digest('hex');
}

function timingSafeHexEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
}

function resolveWritableDir(preferredDir) {
  const candidates = [
    preferredDir,
    path.join(os.tmpdir(), 'tapguide-shares'),
  ].filter(Boolean);

  for (const dir of candidates) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      const probe = path.join(dir, `.probe-${process.pid}-${Date.now()}`);
      fs.writeFileSync(probe, 'ok');
      fs.unlinkSync(probe);
      return path.resolve(dir);
    } catch {
      // Try next candidate
    }
  }
  throw new Error('Unable to initialize a writable share storage directory');
}

export function createShareStore({ dataDir } = {}) {
  const rootDir = resolveWritableDir(dataDir);

  function filePathFor(id) {
    if (!SHORT_ID_REGEX.test(id)) return null;
    const resolved = path.resolve(rootDir, `${id}.json`);
    if (!resolved.startsWith(rootDir + path.sep)) return null;
    return resolved;
  }

  function create({ v, alg, iv, ct, ttlDays = DEFAULT_TTL_DAYS, meta = {} }) {
    const safeTtlDays = ALLOWED_TTL_DAYS.includes(Number(ttlDays))
      ? Number(ttlDays)
      : DEFAULT_TTL_DAYS;
    const now = Date.now();
    const expiresAt = now + safeTtlDays * 24 * 60 * 60 * 1000;

    let id = randomShortId();
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = filePathFor(id);
      if (candidate && !fs.existsSync(candidate)) break;
      id = randomShortId();
    }

    const deleteToken = crypto.randomBytes(24).toString('base64url');
    const record = {
      id,
      v,
      alg,
      iv,
      ct,
      createdAt: now,
      expiresAt,
      deleteTokenHash: sha256Hex(deleteToken),
      meta: {
        stepCount: Number.isFinite(Number(meta?.stepCount))
          ? Math.max(1, Math.min(50, Math.floor(Number(meta.stepCount))))
          : undefined,
        hasVoice: Boolean(meta?.hasVoice),
      },
    };

    const payload = JSON.stringify(record);
    const targetPath = filePathFor(id);
    const tmpPath = `${targetPath}.${crypto.randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmpPath, payload, 'utf8');
    fs.renameSync(tmpPath, targetPath);

    return {
      id,
      createdAt: now,
      expiresAt,
      ttlDays: safeTtlDays,
      sizeBytes: Buffer.byteLength(payload, 'utf8'),
      deleteToken,
    };
  }

  function get(id) {
    const filePath = filePathFor(id);
    if (!filePath) return { status: 'invalid' };
    if (!fs.existsSync(filePath)) return { status: 'not_found' };

    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch {
      return { status: 'not_found' };
    }

    if (typeof parsed.expiresAt === 'number' && Date.now() > parsed.expiresAt) {
      try {
        fs.unlinkSync(filePath);
      } catch {
        // ignore race
      }
      return { status: 'expired' };
    }

    return {
      status: 'ok',
      share: {
        id: parsed.id,
        v: parsed.v,
        alg: parsed.alg,
        iv: parsed.iv,
        ct: parsed.ct,
        createdAt: parsed.createdAt,
        expiresAt: parsed.expiresAt,
        meta: parsed.meta ?? {},
      },
    };
  }

  function remove(id, deleteToken) {
    const filePath = filePathFor(id);
    if (!filePath) return { status: 'invalid' };
    if (!fs.existsSync(filePath)) return { status: 'not_found' };
    if (typeof deleteToken !== 'string' || deleteToken.length < 16) {
      return { status: 'forbidden' };
    }

    let parsed;
    try {
      parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    } catch {
      return { status: 'not_found' };
    }

    const expectedHash = parsed.deleteTokenHash;
    const providedHash = sha256Hex(deleteToken);
    if (!timingSafeHexEqual(expectedHash, providedHash)) {
      return { status: 'forbidden' };
    }

    try {
      fs.unlinkSync(filePath);
    } catch {
      return { status: 'not_found' };
    }
    return { status: 'deleted' };
  }

  function purgeExpired() {
    let removed = 0;
    let active = 0;
    const now = Date.now();
    let entries = [];
    try {
      entries = fs.readdirSync(rootDir);
    } catch {
      return { removed: 0, active: 0 };
    }

    for (const name of entries) {
      if (!name.endsWith('.json')) continue;
      const full = path.join(rootDir, name);
      try {
        const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
        if (typeof parsed.expiresAt === 'number' && now > parsed.expiresAt) {
          fs.unlinkSync(full);
          removed++;
        } else {
          active++;
        }
      } catch {
        // Leave unknown files alone
      }
    }
    return { removed, active };
  }

  function countActive() {
    try {
      return fs.readdirSync(rootDir).filter((n) => n.endsWith('.json')).length;
    } catch {
      return 0;
    }
  }

  return {
    rootDir,
    create,
    get,
    remove,
    purgeExpired,
    countActive,
  };
}
