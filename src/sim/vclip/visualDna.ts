/**
 * Pure deterministic Visual DNA & Hybrid Media types/resolver for Fase 15I.
 * Ensures 500+ creators receive distinct lyric palettes, font pairings, title layouts,
 * EQ visualizer profiles, silhouette proportions, and BPM-coupled motion pacing.
 * Zero Three.js / DOM dependencies.
 */

export type VClipTitleLayout = 'editorial_center' | 'bottom_left' | 'clean_upper';
export type VClipLogoCorner = 'top_left' | 'top_right' | 'bottom_right';

export interface VClipHybridMediaConfig {
  logoDataUrl?: string;
  logoCorner?: VClipLogoCorner;
  logoOpacity?: number;
  coverDataUrl?: string;
  showCoverCard?: boolean;
}

export interface VClipVisualDna {
  fingerprint: string;
  hash: number;
  lyricAccentHex: string;
  lyricBaseHex: string;
  lyricDimRgba: string;
  lyricFontFamily: string;
  titleLayout: VClipTitleLayout;
  eqBarCount: number;
  eqOpacity01: number;
  eqHeightScale: number;
  silhouetteScaleX: number;
  silhouetteScaleY: number;
  bpmPacingMul: number;
}

const ACCENT_PALETTE: readonly string[] = [
  '#fbbf24', '#38bdf8', '#f472b6', '#34d399', '#a78bfa',
  '#fb923c', '#2dd4bf', '#f87171', '#facc15', '#818cf8',
  '#60a5fa', '#4ade80', '#e879f9', '#fb7185', '#fde047',
  '#22d3ee',
];

const BASE_PALETTE: readonly string[] = [
  '#f8f5ef', '#f1f5f9', '#fef9c3', '#e0f2fe', '#fce7f3',
  '#ecfdf5', '#ede9fe', '#ffedd5',
];

const FONT_FAMILIES: readonly string[] = [
  '"Fraunces", "Georgia", serif',
  '"Inter", system-ui, sans-serif',
  '"Georgia", "Times New Roman", serif',
  '"DM Sans", "Inter", system-ui, sans-serif',
  '"Playfair Display", "Georgia", serif',
  '"Plus Jakarta Sans", "Inter", system-ui, sans-serif',
];

const TITLE_LAYOUTS: readonly VClipTitleLayout[] = [
  'editorial_center',
  'bottom_left',
  'clean_upper',
];

function fnv1aHash(input: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return h >>> 0;
}

function nextUint(state: { s: number }): number {
  let x = state.s >>> 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  state.s = x >>> 0;
  return state.s;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean.padEnd(6, 'f').slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) || 248;
  const g = parseInt(full.slice(2, 4), 16) || 250;
  const b = parseInt(full.slice(4, 6), 16) || 252;
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1).toFixed(2)})`;
}

export function resolveVClipVisualDna(keyOrSeed: string | number, bpm = 112): VClipVisualDna {
  const rawKey = String(keyOrSeed).trim() || 'default-vclip-dna';
  const hash = fnv1aHash(rawKey);
  const rng = { s: hash || 0x9e3779b9 };

  const accent = ACCENT_PALETTE[nextUint(rng) % ACCENT_PALETTE.length];
  const base = BASE_PALETTE[nextUint(rng) % BASE_PALETTE.length];
  const font = FONT_FAMILIES[nextUint(rng) % FONT_FAMILIES.length];
  const titleLayout = TITLE_LAYOUTS[nextUint(rng) % TITLE_LAYOUTS.length];

  const eqBarCount = 12 + (nextUint(rng) % 21);
  const eqOpacity01 = Number((0.38 + ((nextUint(rng) % 51) / 100)).toFixed(2));
  const eqHeightScale = Number((0.72 + ((nextUint(rng) % 64) / 100)).toFixed(2));

  const silhouetteScaleX = Number((0.94 + ((nextUint(rng) % 13) / 100)).toFixed(2));
  const silhouetteScaleY = Number((0.94 + ((nextUint(rng) % 15) / 100)).toFixed(2));

  const safeBpm = Number.isFinite(bpm) && bpm > 0 ? bpm : 112;
  const bpmPacingMul = Number(clamp(0.82 + ((safeBpm - 60) / 100) * 0.5, 0.82, 1.32).toFixed(3));

  const fingerprint = [
    accent.slice(1), base.slice(1), FONT_FAMILIES.indexOf(font), titleLayout[0],
    eqBarCount, Math.round(eqOpacity01 * 100), Math.round(eqHeightScale * 100),
    Math.round(silhouetteScaleX * 100), Math.round(silhouetteScaleY * 100),
  ].join('-');

  return {
    fingerprint, hash, lyricAccentHex: accent, lyricBaseHex: base,
    lyricDimRgba: hexToRgba(base, 0.54), lyricFontFamily: font, titleLayout,
    eqBarCount, eqOpacity01, eqHeightScale, silhouetteScaleX, silhouetteScaleY, bpmPacingMul,
  };
}

export function resolveProjectVisualDna(config: {
  visualDnaEnabled?: boolean;
  visualDnaKey?: string;
  director?: { seed?: number };
  title?: string;
  artist?: string;
  bpm?: number;
}): VClipVisualDna | null {
  if (config.visualDnaEnabled === false) return null;
  const key = config.visualDnaKey?.trim()
    || `${config.artist ?? ''}:${config.title ?? ''}:${config.director?.seed ?? 202601}`;
  return resolveVClipVisualDna(key, config.bpm ?? 112);
}
