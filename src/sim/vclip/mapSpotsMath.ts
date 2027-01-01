import type { TerrainState } from '../types.ts';
import type { VClipAction } from './types.ts';

export type VClipSpotZone =
  | 'center'
  | 'edge_n'
  | 'edge_s'
  | 'edge_e'
  | 'edge_w'
  | 'corner'
  | 'waterfront'
  | 'scenic_prop'
  | 'lane';

export type VClipSpotFilter =
  | 'auto'
  | 'waterfront'
  | 'center'
  | 'corner'
  | 'edge'
  | 'scenic_prop'
  | 'lane';

export interface VClipSpotAnchor {
  id: string;
  zone: VClipSpotZone;
  x: number;
  z: number;
  yawIndex: number;
  baseHeadingRotY: number;
  laneWidthM?: number;
  slope: number;
}

export interface VClipResolvedSpot {
  spot: VClipSpotAnchor;
  spotId: string;
  yawIndex: number;
  compassLabel: string;
  headingRotY: number;
  localOffsetX: number;
  localOffsetZ: number;
  showRoadStrip: boolean;
}

export const VCLIP_COMPASS_LABELS: readonly string[] = ['U', 'TL', 'T', 'TG', 'S', 'BD', 'B', 'BL'];

export const VCLIP_SPOT_FILTER_OPTIONS: readonly { id: VClipSpotFilter; label: string }[] = [
  { id: 'auto', label: 'Auto Acak' },
  { id: 'waterfront', label: 'Tepi Air' },
  { id: 'center', label: 'Tengah' },
  { id: 'corner', label: 'Sudut' },
  { id: 'edge', label: 'Tepi' },
  { id: 'scenic_prop', label: 'Dekat Pohon/Gedung' },
  { id: 'lane', label: 'Jalur' },
];

export function isVClipCarAction(action?: VClipAction): boolean {
  return action === 'drive_cruise' || action === 'car_window_view' || action === 'roll_car_window';
}

export function hashMapSpotKey(seed: number, slotIndex: number, mapId: string, salt = 0): number {
  let h = (2166136261 ^ (seed >>> 0) ^ Math.imul(slotIndex + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0;
  for (let i = 0; i < mapId.length; i++) {
    h ^= mapId.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

export function sampleHeightAt(terrain: TerrainState, x: number, z: number): number {
  const { size, res, heights } = terrain;
  if (!heights || heights.length === 0 || res < 2) return 0;
  const half = size * 0.5;
  const u = Math.max(0, Math.min(1, (x + half) / size)) * (res - 1);
  const v = Math.max(0, Math.min(1, (z + half) / size)) * (res - 1);
  const x0 = Math.floor(u), z0 = Math.floor(v);
  const x1 = Math.min(res - 1, x0 + 1), z1 = Math.min(res - 1, z0 + 1);
  const fx = u - x0, fz = v - z0;
  const h00 = heights[z0 * res + x0] ?? 0, h10 = heights[z0 * res + x1] ?? 0;
  const h01 = heights[z1 * res + x0] ?? 0, h11 = heights[z1 * res + x1] ?? 0;
  return (h00 + (h10 - h00) * fx) + ((h01 + (h11 - h01) * fx) - (h00 + (h10 - h00) * fx)) * fz;
}

export function sampleSlopeAt(terrain: TerrainState, x: number, z: number): number {
  const eps = Math.max(1.2, terrain.size / Math.max(12, terrain.res));
  const dx = Math.abs(sampleHeightAt(terrain, x + eps, z) - sampleHeightAt(terrain, x - eps, z)) / (2 * eps);
  const dz = Math.abs(sampleHeightAt(terrain, x, z + eps) - sampleHeightAt(terrain, x, z - eps)) / (2 * eps);
  return Math.hypot(dx, dz);
}

export function isDryAt(terrain: TerrainState, x: number, z: number): boolean {
  if (terrain.waterLevel === null || !Number.isFinite(terrain.waterLevel)) return true;
  return sampleHeightAt(terrain, x, z) >= terrain.waterLevel + 0.12;
}

export function isNearWater(terrain: TerrainState, x: number, z: number): boolean {
  if (terrain.waterLevel === null || !Number.isFinite(terrain.waterLevel)) return false;
  const wl = terrain.waterLevel;
  for (const r of [6, 12, 18]) {
    for (let k = 0; k < 8; k++) {
      const a = (k * Math.PI) / 4;
      if (sampleHeightAt(terrain, x + Math.cos(a) * r, z + Math.sin(a) * r) <= wl + 0.05) return true;
    }
  }
  return false;
}

export function classifySpotZone(x: number, z: number, safeHalf: number, hasWaterNear: boolean): VClipSpotZone {
  if (hasWaterNear) return 'waterfront';
  const ax = Math.abs(x), az = Math.abs(z);
  const edge = safeHalf * 0.56;
  if (ax >= edge && az >= edge) return 'corner';
  if (ax >= edge || az >= edge) {
    if (ax >= az) return x >= 0 ? 'edge_e' : 'edge_w';
    return z >= 0 ? 'edge_s' : 'edge_n';
  }
  return 'center';
}

export function yawIndexFromRad(rad: number): number {
  const norm = ((rad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return Math.round(norm / (Math.PI / 4)) % 8;
}

export function pickSpotShuffleIndex(len: number, seed: number, slot: number, mapId: string, salt: number): number {
  if (len <= 1) return 0;
  const cycle = Math.floor(slot / len);
  const pos = slot % len;
  const makeDeck = (c: number): number[] => {
    const deck = Array.from({ length: len }, (_, i) => i);
    let s = hashMapSpotKey(seed, c, mapId, salt);
    for (let i = len - 1; i > 0; i--) {
      s = Math.imul(s ^ (s >>> 13), 0x5bd1e995) >>> 0;
      s = (s + 0x9e3779b1) >>> 0;
      const j = s % (i + 1);
      const t = deck[i]; deck[i] = deck[j]; deck[j] = t;
    }
    return deck;
  };
  const deck = makeDeck(cycle);
  if (cycle > 0 && pos === 0 && deck[0] === makeDeck(cycle - 1)[len - 1]) return deck[1];
  if (cycle > 0 && pos === 1 && deck[0] === makeDeck(cycle - 1)[len - 1]) return deck[0];
  return deck[pos];
}
