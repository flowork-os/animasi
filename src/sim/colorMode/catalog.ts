import type { EpisodeFormatPreset, EpisodeLang } from '../eduAutoDirector.ts';
import type { EngineSoundClass } from '../types/primitives.ts';

export type PaintColorId =
  | 'red'
  | 'yellow'
  | 'blue'
  | 'green'
  | 'orange'
  | 'purple'
  | 'pink'
  | 'cyan';

export interface PaintColorItem {
  id: PaintColorId;
  labelId: string;
  labelEn: string;
  hex: string;
  accentHex: string;
  glowHex: string;
}

export interface ColorVehicleOption {
  assetId: string;
  labelId: string;
  labelEn: string;
  emoji: string;
  soundClass: EngineSoundClass;
  hasSiren: boolean;
}

export interface Vec2XZ {
  x: number;
  z: number;
}

export const PAINT_COLORS: readonly PaintColorItem[] = [
  { id: 'red', labelId: 'Merah', labelEn: 'Red', hex: '#ef4444', accentHex: '#991b1b', glowHex: '#fca5a5' },
  { id: 'yellow', labelId: 'Kuning', labelEn: 'Yellow', hex: '#facc15', accentHex: '#a16207', glowHex: '#fef08a' },
  { id: 'blue', labelId: 'Biru', labelEn: 'Blue', hex: '#3b82f6', accentHex: '#1d4ed8', glowHex: '#93c5fd' },
  { id: 'green', labelId: 'Hijau', labelEn: 'Green', hex: '#22c55e', accentHex: '#15803d', glowHex: '#86efac' },
  { id: 'orange', labelId: 'Oranye', labelEn: 'Orange', hex: '#f97316', accentHex: '#c2410c', glowHex: '#fdba74' },
  { id: 'purple', labelId: 'Ungu', labelEn: 'Purple', hex: '#a855f7', accentHex: '#7e22ce', glowHex: '#d8b4fe' },
  { id: 'pink', labelId: 'Merah Muda', labelEn: 'Pink', hex: '#ec4899', accentHex: '#be185d', glowHex: '#f9a8d4' },
  { id: 'cyan', labelId: 'Biru Muda', labelEn: 'Cyan', hex: '#06b6d4', accentHex: '#0e7490', glowHex: '#67e8f9' },
] as const;

export const COLOR_VEHICLE_POOL: readonly ColorVehicleOption[] = [
  { assetId: 'police_car', labelId: 'Mobil Polisi', labelEn: 'Police Car', emoji: '🚓', soundClass: 'sedan', hasSiren: true },
  { assetId: 'ambulance', labelId: 'Ambulans', labelEn: 'Ambulance', emoji: '🚑', soundClass: 'truck', hasSiren: true },
  { assetId: 'fire_truck', labelId: 'Mobil Damkar', labelEn: 'Fire Truck', emoji: '🚒', soundClass: 'truck', hasSiren: true },
  { assetId: 'sport_car', labelId: 'Mobil Sport', labelEn: 'Sports Car', emoji: '🏎️', soundClass: 'sedan', hasSiren: false },
  { assetId: 'supercar_svj', labelId: 'Supercar', labelEn: 'Supercar', emoji: '🚘', soundClass: 'sedan', hasSiren: false },
  { assetId: 'suv_offroad', labelId: 'SUV Offroad', labelEn: 'Offroad SUV', emoji: '🚙', soundClass: 'sedan', hasSiren: false },
  { assetId: 'suv_g63', labelId: 'SUV G63', labelEn: 'G63 SUV', emoji: '🚙', soundClass: 'sedan', hasSiren: false },
  { assetId: 'pickup_raptor', labelId: 'Truk Pikap', labelEn: 'Pickup Truck', emoji: '🛻', soundClass: 'truck', hasSiren: false },
  { assetId: 'dump_truck', labelId: 'Truk Dump', labelEn: 'Dump Truck', emoji: '🚚', soundClass: 'truck', hasSiren: false },
  { assetId: 'cargo_truck', labelId: 'Truk Kargo', labelEn: 'Cargo Truck', emoji: '🚛', soundClass: 'truck', hasSiren: false },
  { assetId: 'city_bus', labelId: 'Bus Kota', labelEn: 'City Bus', emoji: '🚌', soundClass: 'truck', hasSiren: false },
  { assetId: 'farm_tractor', labelId: 'Traktor', labelEn: 'Tractor', emoji: '🚜', soundClass: 'tractor', hasSiren: false },
] as const;

export interface ColorTunnelStation {
  index: number;
  x: number;
  z: number;
  headingRad: number;
  entryPos: Vec2XZ;
  exitPos: Vec2XZ;
  showcasePos: Vec2XZ;
  fromColor: PaintColorItem;
  toColor: PaintColorItem;
  adSlotIndex: number;
}

export interface ColorEpisodePlan {
  seed: number;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  vehicle: ColorVehicleOption;
  initialColor: PaintColorItem;
  stations: ColorTunnelStation[];
  startPos: Vec2XZ;
  startHeadingRad: number;
  endPos: Vec2XZ;
  tourRadius: number;
}

export const COLOR_STATION_SPACING = 34;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function getPaintColorLabel(color: PaintColorItem, lang: EpisodeLang): string {
  return lang === 'en' ? color.labelEn : color.labelId;
}

export function getColorVehicleLabel(veh: ColorVehicleOption, lang: EpisodeLang): string {
  return lang === 'en' ? veh.labelEn : veh.labelId;
}

export function getPaintColorById(id: PaintColorId): PaintColorItem {
  return PAINT_COLORS.find((c) => c.id === id) ?? PAINT_COLORS[0];
}

export function getColorVehicleByAssetId(assetId: string): ColorVehicleOption | null {
  return COLOR_VEHICLE_POOL.find((v) => v.assetId === assetId) ?? null;
}

/** Three.js local forward vector for a heading `rotY`: `(-sin(rotY), -cos(rotY))`. */
export function colorHeadingForward(rotY: number): Vec2XZ {
  return { x: -Math.sin(rotY), z: -Math.cos(rotY) };
}

export function buildColorEpisodePlan(opts: {
  seed: number;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  stationCount?: number;
  actorAssetId?: string | 'random';
  terrainSize?: number;
}): ColorEpisodePlan {
  const rng = mulberry32(opts.seed);
  const count = Math.max(2, Math.min(12, opts.stationCount ?? (opts.format === 'short_9_16' ? 4 : 8)));
  const vehicle =
    opts.actorAssetId && opts.actorAssetId !== 'random'
      ? (getColorVehicleByAssetId(opts.actorAssetId) ?? COLOR_VEHICLE_POOL[Math.floor(rng() * COLOR_VEHICLE_POOL.length)])
      : COLOR_VEHICLE_POOL[Math.floor(rng() * COLOR_VEHICLE_POOL.length)];

  const terrainSize = Math.max(110, Math.min(420, opts.terrainSize ?? 180));
  const rx = Math.max(36, Math.min(72, terrainSize * 0.28));
  const rz = Math.max(34, Math.min(64, terrainSize * 0.25));
  const tourRadius = (rx + rz) * 0.5;
  const startAngle = rng() * Math.PI * 2;
  const stepAngle = (Math.PI * 2) / count;
  const dir = 1; // counter-clockwise around the map so every quadrant is explored

  const startIdx = Math.floor(rng() * PAINT_COLORS.length);
  const initialColor = PAINT_COLORS[startIdx];
  const stations: ColorTunnelStation[] = [];
  let prevColor = initialColor;
  let bag: PaintColorItem[] = [];

  for (let i = 0; i < count; i++) {
    if (bag.length === 0) {
      bag = [...PAINT_COLORS];
      for (let j = bag.length - 1; j > 0; j--) {
        const k = Math.floor(rng() * (j + 1));
        [bag[j], bag[k]] = [bag[k], bag[j]];
      }
    }
    let pickIdx = bag.findIndex((c) => c.id !== prevColor.id);
    if (pickIdx < 0) pickIdx = 0;
    const toColor = bag.splice(pickIdx, 1)[0] ?? PAINT_COLORS[(i + 1) % PAINT_COLORS.length];

    // Spread each paint tunnel across a distinct quadrant around the map perimeter
    const theta = startAngle + dir * i * stepAngle;
    const wobble = 1 + Math.sin(theta * 2 + opts.seed * 0.001) * 0.08;
    const x = Math.cos(theta) * rx * wobble;
    const z = Math.sin(theta) * rz * wobble;

    // Tangent direction of travel along ellipse
    const tx = -dir * Math.sin(theta) * rx;
    const tz = dir * Math.cos(theta) * rz;
    const headingRad = Math.atan2(-tx, -tz);
    const fwd = colorHeadingForward(headingRad);

    stations.push({
      index: i,
      x,
      z,
      headingRad,
      entryPos: { x: x - fwd.x * 11.5, z: z - fwd.z * 11.5 },
      exitPos: { x: x + fwd.x * 6.5, z: z + fwd.z * 6.5 },
      showcasePos: { x: x + fwd.x * 12.8, z: z + fwd.z * 12.8 },
      fromColor: prevColor,
      toColor,
      adSlotIndex: i,
    });
    prevColor = toColor;
  }

  const s0 = stations[0];
  const f0 = colorHeadingForward(s0.headingRad);
  const last = stations[stations.length - 1];
  const fLast = colorHeadingForward(last.headingRad);

  return {
    seed: opts.seed,
    lang: opts.lang,
    format: opts.format,
    vehicle,
    initialColor,
    stations,
    startPos: { x: s0.entryPos.x - f0.x * 20, z: s0.entryPos.z - f0.z * 20 },
    startHeadingRad: s0.headingRad,
    endPos: { x: last.showcasePos.x + fLast.x * 18, z: last.showcasePos.z + fLast.z * 18 },
    tourRadius,
  };
}
