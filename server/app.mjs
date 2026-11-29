/**
 * Zero-dependency full-stack HTTP server for TapGuide:
 * - Serves `/api/health` and `/api/shares` (E2EE ciphertext storage with TTL & revocation)
 * - Serves built Vite static assets from `dist/` with SPA fallback
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {
  ALLOWED_TTL_DAYS,
  createShareStore,
  DEFAULT_MAX_BYTES,
  DEFAULT_TTL_DAYS,
  SHORT_ID_REGEX,
} from './store.mjs';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.mp3': 'audio/mpeg',
  '.webm': 'audio/webm',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
};

const BASE64URL_RE = /^[A-Za-z0-9_-]{12,32}$/;
const BASE64_RE = /^[A-Za-z0-9+/=]+$/;

function applySecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
}

function applyCorsHeaders(req, res, corsOrigin) {
  const origin = corsOrigin || req.headers.origin || '*';
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Delete-Token');
  res.setHeader('Access-Control-Max-Age', '86400');
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'private, no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function readJsonBody(req, maxBytes) {
  return new Promise((resolve, reject) => {
    const contentLength = Number(req.headers['content-length']);
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      req.resume();
      reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
      return;
    }

    const chunks = [];
    let total = 0;
    let tooLarge = false;
    let settled = false;

    req.on('data', (chunk) => {
      if (settled || tooLarge) return;
      total += chunk.length;
      if (total > maxBytes) {
        tooLarge = true;
        chunks.length = 0;
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (settled) return;
      settled = true;
      if (tooLarge) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        return;
      }
      try {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Invalid JSON body'), { statusCode: 400 }));
      }
    });

    req.on('error', (err) => {
      if (settled) return;
      settled = true;
      reject(err);
    });
  });
}

function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function createRateLimiter(maxRequests, windowMs) {
  const buckets = new Map();
  return function check(ip) {
    const now = Date.now();
    const list = (buckets.get(ip) || []).filter((ts) => now - ts < windowMs);
    if (list.length >= maxRequests) {
      buckets.set(ip, list);
      return false;
    }
    list.push(now);
    buckets.set(ip, list);
    if (buckets.size > 5000) {
      // Prevent unbounded memory growth
      for (const [k, v] of buckets) {
        if (v.every((ts) => now - ts >= windowMs)) buckets.delete(k);
      }
    }
    return true;
  };
}

function serveStaticFile(req, res, distDir, pathname) {
  if (!distDir || !fs.existsSync(distDir)) {
    sendJson(res, 404, { error: 'Frontend dist/ not built yet. Run npm run build.' });
    return;
  }

  let decodedPath;
  try {
    decodedPath = decodeURIComponent(pathname);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  const rootResolved = path.resolve(distDir);
  const relPath = decodedPath === '/' ? 'index.html' : decodedPath.replace(/^\/+/, '');
  let filePath = path.resolve(rootResolved, relPath);

  if (!filePath.startsWith(rootResolved + path.sep) && filePath !== rootResolved) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    // SPA fallback for client routes
    filePath = path.join(rootResolved, 'index.html');
    if (!fs.existsSync(filePath)) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const stat = fs.statSync(filePath);
  const isHashedAsset = relPath.startsWith('assets/');
  const cacheControl = isHashedAsset
    ? 'public, max-age=31536000, immutable'
    : ext === '.html'
      ? 'no-cache'
      : 'public, max-age=3600';

  // Support HTTP Range requests (required by iOS Safari / WeChat for HTML5 <audio> playback)
  const rangeHeader = req.headers.range;
  if (typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=') && stat.size > 0) {
    const [startStr, endStr] = rangeHeader.slice(6).split('-');
    const start = startStr ? Number.parseInt(startStr, 10) : 0;
    const end = endStr ? Math.min(stat.size - 1, Number.parseInt(endStr, 10)) : stat.size - 1;
    if (Number.isFinite(start) && Number.isFinite(end) && start >= 0 && start <= end && start < stat.size) {
      res.writeHead(206, {
        'Content-Type': contentType,
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': end - start + 1,
        'Cache-Control': cacheControl,
      });
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(filePath, { start, end }).pipe(res);
      return;
    }
  }

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': stat.size,
    'Accept-Ranges': 'bytes',
    'Cache-Control': cacheControl,
  });

  if (req.method === 'HEAD') {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
}

export function createApp({
  distDir,
  dataDir,
  maxBodyBytes = DEFAULT_MAX_BYTES,
  rateLimitMax = 30,
  rateLimitWindowMs = 10 * 60 * 1000,
  corsOrigin = '',
} = {}) {
  const store = createShareStore({ dataDir });
  const checkRateLimit = createRateLimiter(rateLimitMax, rateLimitWindowMs);

  const server = http.createServer(async (req, res) => {
    applySecurityHeaders(res);

    const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    const pathname = url.pathname;

    if (pathname.startsWith('/api/')) {
      applyCorsHeaders(req, res, corsOrigin);

      if (req.method === 'OPTIONS') {
        res.writeHead(204);
        res.end();
        return;
      }

      if (pathname === '/api/health' && req.method === 'GET') {
        sendJson(res, 200, {
          ok: true,
          mode: 'e2ee-cloud',
          maxBytes: maxBodyBytes,
          defaultTtlDays: DEFAULT_TTL_DAYS,
          allowedTtlDays: ALLOWED_TTL_DAYS,
          activeShares: store.countActive(),
        });
        return;
      }

      if (pathname === '/api/shares' && req.method === 'POST') {
        if (!checkRateLimit(getClientIp(req))) {
          sendJson(res, 429, { error: '上传太频繁了，请稍后再试' });
          return;
        }

        let body;
        try {
          body = await readJsonBody(req, maxBodyBytes);
        } catch (err) {
          const code = err?.statusCode || 400;
          sendJson(res, code, {
            error:
              code === 413
                ? `加密后的教程体积超过限制（最大 ${Math.round(maxBodyBytes / 1024 / 1024)} MB）`
                : '请求格式不正确',
          });
          return;
        }

        if (
          !body ||
          body.v !== 1 ||
          body.alg !== 'A256GCM' ||
          typeof body.iv !== 'string' ||
          !BASE64URL_RE.test(body.iv) ||
          typeof body.ct !== 'string' ||
          body.ct.length < 24 ||
          !BASE64_RE.test(body.ct)
        ) {
          sendJson(res, 400, { error: '无效的端到端加密数据包' });
          return;
        }

        try {
          const created = store.create({
            v: 1,
            alg: 'A256GCM',
            iv: body.iv,
            ct: body.ct,
            ttlDays: body.ttlDays,
            meta: body.meta,
          });
          sendJson(res, 201, created);
        } catch {
          sendJson(res, 500, { error: '云端写入失败，请稍后重试' });
        }
        return;
      }

      const shareMatch = pathname.match(/^\/api\/shares\/([^/]+)$/);
      if (shareMatch) {
        const id = shareMatch[1];
        if (!SHORT_ID_REGEX.test(id)) {
          sendJson(res, 400, { error: '分享链接编号格式无效' });
          return;
        }

        if (req.method === 'GET') {
          const result = store.get(id);
          if (result.status === 'ok') {
            sendJson(res, 200, result.share);
          } else if (result.status === 'expired') {
            sendJson(res, 410, { error: '这份教程链接已过期自动销毁' });
          } else {
            sendJson(res, 404, { error: '找不到这份教程，可能已被撤回或过期' });
          }
          return;
        }

        if (req.method === 'DELETE') {
          const token = req.headers['x-delete-token'];
          const result = store.remove(id, typeof token === 'string' ? token : '');
          if (result.status === 'deleted') {
            sendJson(res, 200, { ok: true, deleted: true });
          } else if (result.status === 'forbidden') {
            sendJson(res, 403, { error: '撤回口令不正确，无权删除' });
          } else if (result.status === 'not_found') {
            sendJson(res, 404, { error: '该链接已不存在或已被销毁' });
          } else {
            sendJson(res, 400, { error: '无效的分享编号' });
          }
          return;
        }
      }

      sendJson(res, 404, { error: 'API 接口不存在' });
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405);
      res.end('Method Not Allowed');
      return;
    }

    serveStaticFile(req, res, distDir, pathname);
  });

  return { server, store };
}
