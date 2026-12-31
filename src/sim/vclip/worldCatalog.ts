import type { MapAdSlotsFile, MapAdSlotSpec, MapLanesFile } from '../../maps/types.ts';

export type VClipSetpieceId =
  | 'none'
  | 'train_sunset'
  | 'rooftop_rain'
  | 'night_cafe'
  | 'bedroom_window'
  | 'wooden_pier'
  | 'acoustic_stage';

export interface VClipSetpieceAdAnchor {
  x: number;
  y: number;
  z: number;
  rotY: number;
  scale: number;
}

export interface VClipSetpieceMeta {
  id: VClipSetpieceId;
  label: string;
  isInterior: boolean;
  allowOutdoorWeather: boolean;
  adAnchor: VClipSetpieceAdAnchor;
}

export const VCLIP_SETPIECE_OPTIONS: readonly VClipSetpieceMeta[] = [
  {
    id: 'none',
    label: 'Outdoor (Default)',
    isInterior: false,
    allowOutdoorWeather: true,
    adAnchor: { x: 5.65, y: 0.06, z: -0.85, rotY: -Math.PI * 0.37, scale: 1 },
  },
  {
    id: 'train_sunset',
    label: 'Gerbong Kereta Senja',
    isInterior: true,
    allowOutdoorWeather: false,
    adAnchor: { x: 2.38, y: 2.15, z: -3.55, rotY: -Math.PI * 0.5, scale: 0.44 },
  },
  {
    id: 'rooftop_rain',
    label: 'Rooftop Hujan',
    isInterior: true,
    allowOutdoorWeather: true,
    adAnchor: { x: 4.5, y: 2.35, z: -3.2, rotY: -Math.PI * 0.36, scale: 0.78 },
  },
  {
    id: 'night_cafe',
    label: 'Kafe Malam',
    isInterior: true,
    allowOutdoorWeather: false,
    adAnchor: { x: 2.86, y: 2.08, z: -2.95, rotY: -Math.PI * 0.5, scale: 0.56 },
  },
  {
    id: 'bedroom_window',
    label: 'Jendela Kamar',
    isInterior: true,
    allowOutdoorWeather: false,
    adAnchor: { x: 2.75, y: 2.05, z: -2.15, rotY: -Math.PI * 0.5, scale: 0.46 },
  },
  {
    id: 'wooden_pier',
    label: 'Dermaga Kayu',
    isInterior: true,
    allowOutdoorWeather: true,
    adAnchor: { x: 3.9, y: 1.85, z: -2.75, rotY: -Math.PI * 0.38, scale: 0.66 },
  },
  {
    id: 'acoustic_stage',
    label: 'Panggung Akustik',
    isInterior: true,
    allowOutdoorWeather: false,
    adAnchor: { x: 3.05, y: 2.55, z: -2.25, rotY: -Math.PI * 0.42, scale: 0.62 },
  },
];

export function getVClipSetpieceMeta(id?: VClipSetpieceId | string | null): VClipSetpieceMeta {
  return VCLIP_SETPIECE_OPTIONS.find((s) => s.id === id) ?? VCLIP_SETPIECE_OPTIONS[0];
}

export interface WorldLaneOrigin {
  x: number;
  z: number;
  headingRotY: number;
  laneWidthM: number;
}

/**
 * Extracts a safe anchor origin and forward yaw angle from a map's `lanes.json`.
 * Falls back cleanly to world center if lane points are absent.
 */
export function pickWorldLaneOrigin(lanesFile?: MapLanesFile | null, variantSeed = 0): WorldLaneOrigin {
  const lanes = lanesFile?.lanes;
  if (!lanes || lanes.length === 0) {
    return { x: 0, z: 0, headingRotY: 0, laneWidthM: 8 };
  }
  const laneIdx = variantSeed > 0 ? variantSeed % lanes.length : 0;
  const lane = lanes[laneIdx];
  const pts = lane?.points;
  if (!pts || pts.length === 0) {
    return { x: 0, z: 0, headingRotY: 0, laneWidthM: 8 };
  }
  const pIdx = pts.length > 2 && variantSeed > 0 ? variantSeed % (pts.length - 1) : 0;
  const p0 = pts[pIdx];
  const p1 = pts[(pIdx + 1) % pts.length] ?? p0;
  const dx = p1.x - p0.x;
  const dz = p1.z - p0.z;
  const hasDir = Math.hypot(dx, dz) > 0.05;
  const headingRotY = hasDir ? Math.atan2(dx, dz) : 0;
  // Place actor slightly ahead along the lane so props & horizon open cleanly in front
  const t = hasDir ? 0.18 + ((variantSeed % 5) * 0.11) : 0;
  return {
    x: p0.x + dx * t,
    z: p0.z + dz * t,
    headingRotY,
    laneWidthM: lane?.widthM ?? 8,
  };
}

export interface RelativeAdSlot {
  id: string;
  x: number;
  z: number;
  headingRotY: number;
  style: MapAdSlotSpec['style'];
  format: MapAdSlotSpec['format'];
}

export function pickNearbyWorldAdSlots(
  adSlotsFile: MapAdSlotsFile | null | undefined,
  origin: { x: number; z: number },
  maxDistM = 90,
  maxCount = 4,
): RelativeAdSlot[] {
  if (!adSlotsFile?.slots?.length) return [];
  return adSlotsFile.slots
    .map((s) => ({
      slot: s,
      dist: Math.hypot(s.x - origin.x, s.z - origin.z),
    }))
    .filter((e) => e.dist <= maxDistM)
    .sort((a, b) => a.dist - b.dist)
    .slice(0, maxCount)
    .map(({ slot }) => ({
      id: slot.id,
      x: slot.x - origin.x,
      z: slot.z - origin.z,
      headingRotY: slot.headingRotY,
      style: slot.style,
      format: slot.format,
    }));
}

/**
 * Curated real entity IDs from `src/entities/` for main vehicles and background cameos.
 */
export const VCLIP_REAL_VEHICLE_IDS: readonly string[] = [
  'supercar_svj',
  'sport_car',
  'suv_g63',
  'suv_offroad',
  'pickup_raptor',
  'police_car',
  'ambulance',
  'fire_truck',
  'city_bus',
  'cargo_truck',
  'dump_truck',
  'gank_motor',
  'monster_truck',
  'farm_tractor',
  'heavy_tractor',
  'helicopter',
  'prop_plane',
  'light_jet',
  'kapal_laut',
  'tank_abrams',
  'tank_mini',
];

export const VCLIP_CAMEO_ENTITY_IDS: readonly string[] = [
  'songbird',
  'owl',
  'crow',
  'cat',
  'dog',
  'horse',
  'sheep',
  'duck',
  'frog',
  'lion',
  'wolf',
  'elephant',
  'helicopter',
  'prop_plane',
  'light_jet',
  'police_car',
  'city_bus',
  'sport_car',
];

const AIRBORNE_ENTITIES = new Set(['songbird', 'owl', 'crow', 'helicopter', 'prop_plane', 'light_jet']);

export function isAirborneCameoEntity(entityId: string): boolean {
  return AIRBORNE_ENTITIES.has(entityId);
}

const EXCLUDED_MAP_ASSET_IDS = new Set([
  'letter_block',
  'number_block',
  'shape_block',
  'counting_tower',
  'birthday_cake',
  'color_garage',
  'color_tunnel',
  'foam_car_wash',
  'mystery_garage',
  'ad_billboard',
  'branding_sign',
  'cargo_trailer',
  'farm_trailer',
  'kapal_laut',
  'domino_block',
]);

const NON_SCENIC_ASSET_RE = /^(letter_|number_|shape_)|ninja|robot|monster|avatar|citizen|penjaga|penjelajah|satria|siluman|heli|plane|jet|trailer|kapal|cat|chick|cow|crow|dog|duck|elephant|frog|horse|lion|monkey|owl|rooster|sheep|songbird|wolf|dino/i;
const VEHICLE_ASSET_RE = /sport_car|supercar|suv|pickup|police|ambulance|fire_truck|city_bus|cargo_truck|dump_truck|gank_motor|monster_truck|farm_tractor|heavy_tractor|tank_|motor|truck|bus|car/i;

export type VClipMapObjectRole = 'scenic' | 'distant_vehicle' | 'exclude';

/**
 * Keeps VClip maps clean & cinematic: excludes non-VClip characters, animals,
 * aircraft, trailers, and ABC/123/shape educational blocks. Map vehicles are
 * only permitted far in the background (`distant_vehicle`), never as hero props.
 */
export function classifyVClipMapObject(obj: { assetId: string; kind?: string }): VClipMapObjectRole {
  const id = (obj.assetId || '').trim().toLowerCase();
  const kind = (obj.kind || '').trim().toLowerCase();
  if (!id) return 'exclude';
  if (EXCLUDED_MAP_ASSET_IDS.has(id)) return 'exclude';
  if (kind === 'character' || kind === 'animal' || kind === 'aircraft' || kind === 'trailer') return 'exclude';
  if (NON_SCENIC_ASSET_RE.test(id) && !id.includes('house') && !id.includes('rock')) return 'exclude';
  if (kind === 'vehicle' || VEHICLE_ASSET_RE.test(id)) return 'distant_vehicle';
  return 'scenic';
}
