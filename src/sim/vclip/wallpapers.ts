import { VCLIP_WALLPAPERS, type VClipWallpaperEntry } from '../../vclip/wallpapers.generated.ts';

export type VClipWallpaperMode = 'auto' | 'gradient' | 'file' | 'custom';
export type VClipWallpaperMediaFilter = 'all' | 'image' | 'video' | 'gradient';
export type VClipWallpaperProjection = 'equirectangular' | 'mirror_cylinder';
export type VClipWallpaperKind = 'image' | 'video';

export interface VClipWallpaperSettings {
  mode: VClipWallpaperMode;
  mediaFilter?: VClipWallpaperMediaFilter;
  wallpaperId?: string;
  locked?: boolean;
  rotationOffsetDeg?: number;
  horizonOffset?: number;
  fogBlend01?: number;
  flipX?: boolean;
  videoStartOffsetSec?: number;
  customUrl?: string;
  customLabel?: string;
  customKind?: VClipWallpaperKind;
}

export interface ResolvedWallpaperState {
  active: boolean;
  id: string;
  label: string;
  url: string;
  kind: VClipWallpaperKind;
  mimeType?: string;
  projection: VClipWallpaperProjection;
  rotationOffsetRad: number;
  horizonOffset: number;
  fogBlend01: number;
  flipX: boolean;
  videoStartOffsetSec: number;
}

export const DEFAULT_VCLIP_WALLPAPER_SETTINGS: VClipWallpaperSettings = {
  mode: 'auto',
  mediaFilter: 'all',
  locked: false,
  rotationOffsetDeg: 0,
  horizonOffset: 0,
  fogBlend01: 0.45,
};

export function classifyWallpaperProjection(width: number, height: number): VClipWallpaperProjection {
  const ratio = width / Math.max(1, height);
  return ratio >= 1.9 && ratio <= 2.15 ? 'equirectangular' : 'mirror_cylinder';
}

function hashSlot(seed: number, slot: number): number {
  let h = (seed ^ Math.imul(slot + 1, 0x9e3779b1) ^ 0x4b72e1c5) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

function pickWallpaperShuffleBag(
  list: readonly VClipWallpaperEntry[],
  seed: number,
  slotIndex: number,
): VClipWallpaperEntry | null {
  const n = list.length;
  if (n === 0) return null;
  if (n === 1) return list[0];
  const shuffleAt = (cycle: number): number[] => {
    const deck = list.map((_, i) => i);
    let s = hashSlot(seed, cycle);
    for (let i = n - 1; i > 0; i--) {
      s = Math.imul(s ^ (s >>> 13), 0x5bd1e995) >>> 0;
      s = (s + 0x9e3779b1) >>> 0;
      const j = s % (i + 1);
      const tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
    }
    return deck;
  };
  const cycle = Math.floor(Math.max(0, slotIndex) / n);
  const pos = Math.max(0, slotIndex) % n;
  const deck = shuffleAt(cycle);
  if (cycle > 0 && pos <= 1) {
    const prevLast = shuffleAt(cycle - 1)[n - 1];
    if (deck[0] === prevLast) return list[deck[pos === 0 ? 1 : 0]];
  }
  return list[deck[pos]];
}

export function filterWallpaperPool(
  pool: readonly VClipWallpaperEntry[],
  filter: VClipWallpaperMediaFilter | undefined,
): readonly VClipWallpaperEntry[] {
  if (!filter || filter === 'all') return pool;
  if (filter === 'gradient') return [];
  return pool.filter((w) => (w.kind ?? 'image') === filter);
}

/**
 * Resolves which sky wallpaper (image or looping video) renders for the current slot.
 * Automatically falls back if a locked wallpaperId was deleted from disk.
 */
export function resolveActiveWallpaper(
  settings: VClipWallpaperSettings | undefined,
  seed: number,
  slotIndex: number,
  pool: readonly VClipWallpaperEntry[] = VCLIP_WALLPAPERS,
): ResolvedWallpaperState | null {
  const s = settings ?? DEFAULT_VCLIP_WALLPAPER_SETTINGS;
  const slotHash = hashSlot(seed >>> 0, Math.max(0, slotIndex));
  const autoRotRad = s.mode === 'auto' && !s.locked ? ((slotHash % 360) * Math.PI) / 180 : 0;
  const rotationOffsetRad = (((s.rotationOffsetDeg ?? 0) * Math.PI) / 180) + autoRotRad;
  const horizonOffset = Math.max(-0.5, Math.min(0.5, s.horizonOffset ?? 0));
  const fogBlend01 = Math.max(0, Math.min(1, s.fogBlend01 ?? 0.45));
  const flipX = s.flipX ?? (s.mode === 'auto' && !s.locked ? ((slotHash >>> 8) & 1) === 1 : false);
  const videoStartOffsetSec = s.videoStartOffsetSec ?? ((slotHash % 120) * 0.25);

  if (s.mode === 'gradient' || s.mediaFilter === 'gradient') return null;

  if (s.mode === 'custom' && s.customUrl) {
    return {
      active: true,
      id: 'custom_upload',
      label: s.customLabel || 'Custom Wallpaper',
      url: s.customUrl,
      kind: s.customKind ?? 'image',
      projection: 'mirror_cylinder',
      rotationOffsetRad,
      horizonOffset,
      fogBlend01,
      flipX,
      videoStartOffsetSec,
    };
  }

  const filteredPool = filterWallpaperPool(pool, s.mediaFilter);
  const effectivePool = filteredPool.length > 0 ? filteredPool : pool;

  if ((s.mode === 'file' || s.locked) && s.wallpaperId) {
    const exact = pool.find((w) => w.id === s.wallpaperId);
    if (exact) {
      return {
        active: true,
        id: exact.id,
        label: exact.label,
        url: exact.url,
        kind: exact.kind ?? 'image',
        mimeType: exact.mimeType,
        projection: exact.isEquirectangular ? 'equirectangular' : 'mirror_cylinder',
        rotationOffsetRad,
        horizonOffset,
        fogBlend01,
        flipX,
        videoStartOffsetSec,
      };
    }
    // Locked file deleted — fall back gracefully to auto pool
  }

  const picked = pickWallpaperShuffleBag(effectivePool, seed >>> 0, Math.max(0, slotIndex));
  if (!picked) return null;
  return {
    active: true,
    id: picked.id,
    label: picked.label,
    url: picked.url,
    kind: picked.kind ?? 'image',
    mimeType: picked.mimeType,
    projection: picked.isEquirectangular ? 'equirectangular' : 'mirror_cylinder',
    rotationOffsetRad,
    horizonOffset,
    fogBlend01,
    flipX,
    videoStartOffsetSec,
  };
}

/**
 * Pure color blend between a sampled wallpaper sky RGB and the active grade hex
 * so lighting gently harmonizes with the backdrop without breaking `colorGrade`.
 */
export function blendHexWithRgb(gradeHex: string, rgb: { r: number; g: number; b: number }, amount01 = 0.28): string {
  const clean = gradeHex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full || '4a6a92', 16);
  const gr = (n >> 16) & 255;
  const gg = (n >> 8) & 255;
  const gb = n & 255;
  const t = Math.max(0, Math.min(1, amount01));
  const r = Math.round(gr * (1 - t) + rgb.r * t);
  const g = Math.round(gg * (1 - t) + rgb.g * t);
  const b = Math.round(gb * (1 - t) + rgb.b * t);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
