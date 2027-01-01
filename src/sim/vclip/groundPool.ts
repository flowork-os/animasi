import type { VClipColorGrade, VClipMapId } from './types.ts';

export type VClipGroundKind =
  | 'asphalt'
  | 'wet_street'
  | 'grass'
  | 'sand'
  | 'snow'
  | 'cobble'
  | 'dirt_trail'
  | 'neon_deck';

export interface VClipGroundProfile {
  kind: VClipGroundKind;
  baseHex: string;
  accentHex: string;
  roughness: number;
  metalness: number;
}

const PROFILES: Readonly<Record<VClipGroundKind, VClipGroundProfile>> = {
  asphalt: { kind: 'asphalt', baseHex: '#2c3038', accentHex: '#434a57', roughness: 0.88, metalness: 0.05 },
  wet_street: { kind: 'wet_street', baseHex: '#1f2632', accentHex: '#334155', roughness: 0.28, metalness: 0.35 },
  grass: { kind: 'grass', baseHex: '#3a5f3b', accentHex: '#4c7c48', roughness: 0.94, metalness: 0.02 },
  sand: { kind: 'sand', baseHex: '#bfa174', accentHex: '#d9bc8e', roughness: 0.96, metalness: 0.0 },
  snow: { kind: 'snow', baseHex: '#d7e2ec', accentHex: '#eef5fb', roughness: 0.82, metalness: 0.04 },
  cobble: { kind: 'cobble', baseHex: '#4c4946', accentHex: '#6c665f', roughness: 0.84, metalness: 0.06 },
  dirt_trail: { kind: 'dirt_trail', baseHex: '#6b5340', accentHex: '#876b53', roughness: 0.95, metalness: 0.0 },
  neon_deck: { kind: 'neon_deck', baseHex: '#1b1d2e', accentHex: '#2d3250', roughness: 0.36, metalness: 0.42 },
};

export function pickGroundProfileForSlot(
  mapId: VClipMapId,
  worldMapId: string | undefined,
  grade: VClipColorGrade,
): VClipGroundProfile {
  const id = (worldMapId || mapId || '').toLowerCase();
  if (id.includes('salju') || id.includes('aurora')) return PROFILES.snow;
  if (id.includes('pesisir') || id.includes('gurun') || id.includes('tebing_laut')) return PROFILES.sand;
  if (id.includes('cyberpunk') || id.includes('shibuya')) return grade === 'sad_rain_blue' ? PROFILES.wet_street : PROFILES.neon_deck;
  if (id.includes('chinatown') || id.includes('festival') || id.includes('stasiun')) return PROFILES.cobble;
  if (id.includes('sakura') || id.includes('padang') || id.includes('hutan') || id.includes('danau')) return PROFILES.grass;
  if (id.includes('ladang') || id.includes('gunung') || id.includes('darat')) return PROFILES.dirt_trail;
  if (grade === 'sad_rain_blue' || grade === 'cyber_neon') return PROFILES.wet_street;
  return PROFILES.asphalt;
}

export function blendGroundHexWithHorizon(baseHex: string, horizonHex: string, weight01 = 0.2): string {
  const parse = (hex: string) => {
    const clean = hex.replace('#', '');
    const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
    const n = parseInt(full || '334155', 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
  };
  const [br, bg, bb] = parse(baseHex);
  const [hr, hg, hb] = parse(horizonHex);
  const t = Math.max(0, Math.min(0.4, weight01));
  const r = Math.round(br * (1 - t) + hr * t);
  const g = Math.round(bg * (1 - t) + hg * t);
  const b = Math.round(bb * (1 - t) + hb * t);
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/** Flat ground kinds allowed in Fase 16 Wallpaper-First mode (no snow, mountains, or sea). */
export const FLAT_WALLPAPER_GROUND_KINDS: readonly VClipGroundKind[] = [
  'grass',
  'dirt_trail',
  'sand',
  'cobble',
  'wet_street',
];

function hashFlatGround(seed: number, slot: number): number {
  let h = (seed ^ Math.imul(slot + 1, 0x9e3779b1) ^ 0x517cc1b7) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

/** Picks a varied flat ground profile per part (excludes snow/mountain/sea). */
export function pickFlatGroundProfileForSlot(
  seed: number,
  slotIndex: number,
  grade: VClipColorGrade,
): VClipGroundProfile {
  const pool: readonly VClipGroundKind[] =
    grade === 'sad_rain_blue' || grade === 'cyber_neon'
      ? ['wet_street', 'cobble', 'grass', 'dirt_trail']
      : ['grass', 'dirt_trail', 'sand', 'cobble'];
  const idx = hashFlatGround(seed >>> 0, Math.max(0, slotIndex)) % pool.length;
  const kind = pool[idx];
  return PROFILES[kind];
}

