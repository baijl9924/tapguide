import { validateTutorial } from '../core/serialization';
import type { Tutorial } from '../core/types';
import {
  checkCloudHealth,
  fetchAndDecryptCloudTutorial,
  publishEncryptedTutorial,
} from './cloudShare';

const DB_NAME = 'tapguide-db';
const DB_VERSION = 1;
const STORE_TUTORIALS = 'tutorials';
const FALLBACK_LS_KEY = 'tapguide_local_tutorials_v1';

/**
 * Cloud share adapter backed by TapGuide's zero-knowledge AES-256-GCM `/api/shares` backend.
 */
export interface CloudShareAdapter {
  isAvailable(): Promise<boolean>;
  publishTutorial(tutorial: Tutorial): Promise<{ shareUrl: string; shortId: string }>;
  fetchTutorial(shortId: string, keyBase64Url: string | null): Promise<Tutorial | null>;
}

export const defaultCloudAdapter: CloudShareAdapter = {
  async isAvailable() {
    const info = await checkCloudHealth();
    return info.available;
  },
  async publishTutorial(tutorial: Tutorial) {
    const rec = await publishEncryptedTutorial(tutorial);
    return { shareUrl: rec.shareUrl, shortId: rec.shortId };
  },
  async fetchTutorial(shortId: string, keyBase64Url: string | null) {
    const res = await fetchAndDecryptCloudTutorial(shortId, keyBase64Url);
    return res.ok ? res.tutorial : null;
  },
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_TUTORIALS)) {
        db.createObjectStore(STORE_TUTORIALS, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB'));
  });
}

function readLocalFallback(): Tutorial[] {
  try {
    const raw = localStorage.getItem(FALLBACK_LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const list: Tutorial[] = [];
    for (const item of parsed) {
      const res = validateTutorial(item);
      if (res.ok) list.push(res.tutorial);
    }
    return list;
  } catch {
    return [];
  }
}

function writeLocalFallback(list: Tutorial[]): void {
  try {
    localStorage.setItem(FALLBACK_LS_KEY, JSON.stringify(list));
  } catch {
    // Storage quota exceeded - handled gracefully
  }
}

export async function listSavedTutorials(): Promise<Tutorial[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_TUTORIALS, 'readonly');
      const store = tx.objectStore(STORE_TUTORIALS);
      const req = store.getAll();
      req.onsuccess = () => {
        const rawList = Array.isArray(req.result) ? req.result : [];
        const valid: Tutorial[] = [];
        for (const item of rawList) {
          const check = validateTutorial(item);
          if (check.ok) valid.push(check.tutorial);
        }
        valid.sort((a, b) => (b.updatedAt ?? b.createdAt) - (a.updatedAt ?? a.createdAt));
        resolve(valid);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return readLocalFallback().sort(
      (a, b) => (b.updatedAt ?? b.createdAt) - (a.updatedAt ?? a.createdAt),
    );
  }
}

export async function getSavedTutorial(id: string): Promise<Tutorial | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_TUTORIALS, 'readonly');
      const store = tx.objectStore(STORE_TUTORIALS);
      const req = store.get(id);
      req.onsuccess = () => {
        if (!req.result) {
          resolve(null);
          return;
        }
        const check = validateTutorial(req.result);
        resolve(check.ok ? check.tutorial : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    const list = readLocalFallback();
    return list.find((item) => item.id === id) ?? null;
  }
}

export async function saveTutorial(tutorial: Tutorial): Promise<Tutorial> {
  const toSave: Tutorial = {
    ...tutorial,
    isTemplate: false,
    updatedAt: Date.now(),
  };
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_TUTORIALS, 'readwrite');
      const store = tx.objectStore(STORE_TUTORIALS);
      store.put(toSave);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    return toSave;
  } catch {
    const list = readLocalFallback().filter((t) => t.id !== toSave.id);
    list.unshift(toSave);
    writeLocalFallback(list);
    return toSave;
  }
}

export async function deleteSavedTutorial(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_TUTORIALS, 'readwrite');
      tx.objectStore(STORE_TUTORIALS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    const list = readLocalFallback().filter((t) => t.id !== id);
    writeLocalFallback(list);
  }
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string,
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
