import type { VClipProjectConfig } from '../../sim/vclip/types.ts';

const DB_NAME = 'flow_vclip_studio_v1';
const STORE_NAME = 'projects';
const ACTIVE_KEY = 'active_project';

export interface SavedVClipProjectRecord {
  config: VClipProjectConfig;
  rawLyrics: string;
  trackName: string;
  audioBlob: Blob | null;
  savedAtIso: string;
}

function openVClipDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveVClipProject(record: Omit<SavedVClipProjectRecord, 'savedAtIso'>): Promise<boolean> {
  const db = await openVClipDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const payload: SavedVClipProjectRecord = { ...record, savedAtIso: new Date().toISOString() };
      tx.objectStore(STORE_NAME).put(payload, ACTIVE_KEY);
      tx.oncomplete = () => { db.close(); resolve(true); };
      tx.onerror = () => { db.close(); resolve(false); };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

export async function loadVClipProject(): Promise<SavedVClipProjectRecord | null> {
  const db = await openVClipDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(ACTIVE_KEY);
      req.onsuccess = () => {
        const val = req.result as SavedVClipProjectRecord | undefined;
        db.close();
        if (!val || typeof val !== 'object' || !val.config || !Array.isArray(val.config.segments)) {
          resolve(null);
          return;
        }
        resolve(val);
      };
      req.onerror = () => { db.close(); resolve(null); };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function clearVClipProject(): Promise<void> {
  const db = await openVClipDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(ACTIVE_KEY);
      tx.oncomplete = () => { db.close(); resolve(); };
      tx.onerror = () => { db.close(); resolve(); };
    } catch {
      db.close();
      resolve();
    }
  });
}
