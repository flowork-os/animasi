import {
  buildCustomQuizItemId,
  normalizeCustomQuizMeta,
  pickCustomAccentColor,
  type CustomQuizItemMeta,
  type CustomQuizItemPayload,
} from '../sim/customQuiz/index.ts';

interface StoredRecord {
  meta: CustomQuizItemMeta;
  imageBlob?: Blob | null;
  audioBlob?: Blob | null;
}

const DB_NAME = 'flow_custom_quiz_db_v1';
const STORE_NAME = 'items';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase | null> | null = null;
let cachedMetas: CustomQuizItemMeta[] = [];
let cacheLoaded = false;
const imageUrlCache = new Map<string, string>();
const audioUrlCache = new Map<string, string>();
const audioArrayBufferCache = new Map<string, ArrayBuffer>();
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((fn) => fn());
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'meta.id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function hydrateRecordUrls(rec: StoredRecord): void {
  if (rec.imageBlob && !imageUrlCache.has(rec.meta.id)) {
    imageUrlCache.set(rec.meta.id, URL.createObjectURL(rec.imageBlob));
  }
  if (rec.audioBlob && !audioUrlCache.has(rec.meta.id)) {
    audioUrlCache.set(rec.meta.id, URL.createObjectURL(rec.audioBlob));
  }
}

export async function loadCustomQuizItems(): Promise<CustomQuizItemMeta[]> {
  const db = await openDb();
  if (!db) {
    cacheLoaded = true;
    return cachedMetas;
  }
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => {
        const rawList = (req.result as StoredRecord[]) ?? [];
        const metas: CustomQuizItemMeta[] = [];
        for (let i = 0; i < rawList.length; i += 1) {
          const rec = rawList[i];
          const norm = normalizeCustomQuizMeta(rec.meta, i);
          if (!norm) continue;
          hydrateRecordUrls({ ...rec, meta: norm });
          metas.push(norm);
        }
        metas.sort((a, b) => b.createdAt - a.createdAt);
        cachedMetas = metas;
        cacheLoaded = true;
        notify();
        resolve(metas);
      };
      req.onerror = () => resolve(cachedMetas);
    } catch {
      resolve(cachedMetas);
    }
  });
}

export function getCachedCustomQuizItems(): CustomQuizItemMeta[] {
  if (!cacheLoaded) void loadCustomQuizItems();
  return cachedMetas;
}

export function getCustomQuizImageUrl(itemId: string): string | null {
  return imageUrlCache.get(itemId) ?? null;
}

export function getCustomQuizAudioUrl(itemId: string): string | null {
  return audioUrlCache.get(itemId) ?? null;
}

export async function getCustomQuizAudioBytes(itemId: string): Promise<ArrayBuffer | null> {
  const cached = audioArrayBufferCache.get(itemId);
  if (cached) return cached.slice(0);
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(itemId);
      req.onsuccess = async () => {
        const rec = req.result as StoredRecord | undefined;
        if (!rec?.audioBlob) {
          resolve(null);
          return;
        }
        const buf = await rec.audioBlob.arrayBuffer();
        audioArrayBufferCache.set(itemId, buf);
        resolve(buf.slice(0));
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCustomQuizItem(payload: CustomQuizItemPayload): Promise<CustomQuizItemMeta | null> {
  const meta = normalizeCustomQuizMeta({
    id: buildCustomQuizItemId(),
    label: payload.label,
    hint: payload.hint ?? '',
    soundCue: payload.soundCue ?? 'CUSTOM!',
    target: payload.target ?? 'both',
    accentColor: payload.accentColor ?? pickCustomAccentColor(cachedMetas.length),
    hasImage: Boolean(payload.imageBlob),
    hasAudio: Boolean(payload.audioBlob),
    imageName: payload.imageName,
    audioName: payload.audioName,
    imageMime: payload.imageBlob?.type || undefined,
    audioMime: payload.audioBlob?.type || undefined,
    createdAt: Date.now(),
  });
  if (!meta) return null;
  const record: StoredRecord = {
    meta,
    imageBlob: payload.imageBlob ?? null,
    audioBlob: payload.audioBlob ?? null,
  };
  hydrateRecordUrls(record);
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  cachedMetas = [meta, ...cachedMetas];
  cacheLoaded = true;
  notify();
  return meta;
}

export async function deleteCustomQuizItem(itemId: string): Promise<void> {
  const imgUrl = imageUrlCache.get(itemId);
  if (imgUrl) {
    URL.revokeObjectURL(imgUrl);
    imageUrlCache.delete(itemId);
  }
  const audUrl = audioUrlCache.get(itemId);
  if (audUrl) {
    URL.revokeObjectURL(audUrl);
    audioUrlCache.delete(itemId);
  }
  audioArrayBufferCache.delete(itemId);
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(itemId);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  cachedMetas = cachedMetas.filter((m) => m.id !== itemId);
  notify();
}

export function subscribeCustomQuizStore(listener: () => void): () => void {
  listeners.add(listener);
  if (!cacheLoaded) void loadCustomQuizItems();
  return () => {
    listeners.delete(listener);
  };
}
