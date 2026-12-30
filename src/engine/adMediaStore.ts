import {
  AD_BILLBOARDS_STORAGE_KEY,
  DEFAULT_AD_BILLBOARDS_CONFIG,
  normalizeAdBillboardsConfig,
  type AdBillboardsConfig,
} from '../sim/adBillboards.ts';

const DB_NAME = 'flow_reklame_media_v1';
const DB_VERSION = 1;
const STORE_MEDIA = 'media_blobs';

const objectUrlCache = new Map<string, string>();

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia di browser ini.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Gagal membuka penyimpanan media reklame.'));
  });
}

export function loadAdBillboardsConfig(): AdBillboardsConfig {
  try {
    if (typeof localStorage === 'undefined') {
      return { ...DEFAULT_AD_BILLBOARDS_CONFIG, items: [] };
    }
    const raw = localStorage.getItem(AD_BILLBOARDS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_AD_BILLBOARDS_CONFIG, items: [] };
    return normalizeAdBillboardsConfig(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_AD_BILLBOARDS_CONFIG, items: [] };
  }
}

export function saveAdBillboardsConfig(config: AdBillboardsConfig): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(AD_BILLBOARDS_STORAGE_KEY, JSON.stringify(normalizeAdBillboardsConfig(config)));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export async function saveAdMediaBlob(mediaId: string, file: Blob): Promise<void> {
  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_MEDIA, 'readwrite');
    tx.objectStore(STORE_MEDIA).put(file, mediaId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Gagal menyimpan file reklame.'));
    tx.onabort = () => reject(tx.error ?? new Error('Penyimpanan file dibatalkan (ruang penuh).'));
  });
  db.close();
  // Refresh cached URL immediately so UI and 3D scene pick up updated media
  revokeAdMediaUrl(mediaId);
  if (typeof URL !== 'undefined') {
    objectUrlCache.set(mediaId, URL.createObjectURL(file));
  }
}

export async function getAdMediaBlob(mediaId: string): Promise<Blob | null> {
  try {
    const db = await openMediaDb();
    const res = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(STORE_MEDIA, 'readonly');
      const req = tx.objectStore(STORE_MEDIA).get(mediaId);
      req.onsuccess = () => resolve((req.result as Blob) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return res;
  } catch {
    return null;
  }
}

export async function resolveAdMediaUrl(mediaId: string): Promise<string | null> {
  if (!mediaId) return null;
  const cached = objectUrlCache.get(mediaId);
  if (cached) return cached;
  const blob = await getAdMediaBlob(mediaId);
  if (!blob || typeof URL === 'undefined') return null;
  const url = URL.createObjectURL(blob);
  objectUrlCache.set(mediaId, url);
  return url;
}

export function revokeAdMediaUrl(mediaId: string): void {
  const existing = objectUrlCache.get(mediaId);
  if (existing && typeof URL !== 'undefined') {
    URL.revokeObjectURL(existing);
  }
  objectUrlCache.delete(mediaId);
}

export async function deleteAdMediaBlob(mediaId: string): Promise<void> {
  revokeAdMediaUrl(mediaId);
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_MEDIA, 'readwrite');
      tx.objectStore(STORE_MEDIA).delete(mediaId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Best-effort cleanup
  }
}
