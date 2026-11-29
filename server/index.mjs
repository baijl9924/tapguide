/**
 * Production full-stack entrypoint for TapGuide (Qoder Sites / Node 18+).
 * Serves the built frontend (`dist/`) and the E2EE cloud share API (`/api/shares`).
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';
const DIST_DIR = path.join(ROOT, 'dist');
const DATA_DIR = process.env.TAPGUIDE_DATA_DIR || path.join(ROOT, 'data', 'shares');
const CORS_ORIGIN = process.env.CORS_ORIGIN || '';

const { server, store } = createApp({
  distDir: DIST_DIR,
  dataDir: DATA_DIR,
  corsOrigin: CORS_ORIGIN,
});

// Sweep expired shares on startup and every 30 minutes
const initialSweep = store.purgeExpired();
const sweepTimer = setInterval(() => {
  store.purgeExpired();
}, 30 * 60 * 1000);
sweepTimer.unref();

server.listen(PORT, HOST, () => {
  console.log(`[TapGuide] Full-stack server listening on http://${HOST}:${PORT}`);
  console.log(`[TapGuide] Static root: ${DIST_DIR}`);
  console.log(
    `[TapGuide] E2EE share store: ${store.rootDir} (active=${initialSweep.active}, purged=${initialSweep.removed})`,
  );
});

function shutdown(signal) {
  console.log(`[TapGuide] Received ${signal}, shutting down...`);
  clearInterval(sweepTimer);
  server.closeAllConnections?.();
  server.close(() => process.exit(0));
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
