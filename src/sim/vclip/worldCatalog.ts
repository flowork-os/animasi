import type { MapAdSlotsFile, MapAdSlotSpec, MapLanesFile } from '../../maps/types.ts';

export {
  VCLIP_SETPIECE_OPTIONS,
  getVClipSetpieceMeta,
  type VClipSetpieceAdAnchor,
  type VClipSetpieceId,
  type VClipSetpieceMeta,
} from './setpieceCatalog.ts';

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
 * Universal real vehicles allowed in general VClip random rolls.
 */
export const VCLIP_UNIVERSAL_VEHICLE_IDS: readonly string[] = [
  'supercar_svj',
  'sport_car',
  'suv_g63',
  'suv_offroad',
  'pickup_raptor',
  'city_bus',
  'cargo_truck',
  'gank_motor',
  'police_car',
  'ambulance',
  'fire_truck',
];

/**
 * Special/military/farm vehicles kept out of general random VClip pools.
 */
export const VCLIP_SPECIAL_VEHICLE_IDS: readonly string[] = [
  'tank_abrams',
  'tank_leopard',
  'tank_merkava',
  'tank_t90',
  'tank_mini',
  'monster_truck',
  'farm_tractor',
  'heavy_tractor',
  'dump_truck',
];

export const VCLIP_SEA_ONLY_VEHICLE_IDS: readonly string[] = ['kapal_laut'];

export const VCLIP_REAL_VEHICLE_IDS: readonly string[] = [
  ...VCLIP_UNIVERSAL_VEHICLE_IDS,
  ...VCLIP_SPECIAL_VEHICLE_IDS,
  ...VCLIP_SEA_ONLY_VEHICLE_IDS,
  'helicopter',
  'prop_plane',
  'light_jet',
];

export const VCLIP_UNIVERSAL_ANIMAL_IDS: readonly string[] = [
  'songbird', 'owl', 'crow', 'cat', 'dog', 'horse', 'sheep', 'duck', 'frog',
];

export const VCLIP_WILD_ANIMAL_IDS: readonly string[] = ['lion', 'wolf', 'elephant'];

export const VCLIP_AIRCRAFT_CAMEO_IDS: readonly string[] = ['helicopter', 'prop_plane', 'light_jet'];

export const VCLIP_CAMEO_ENTITY_IDS: readonly string[] = [
  ...VCLIP_UNIVERSAL_ANIMAL_IDS,
  ...VCLIP_WILD_ANIMAL_IDS,
  ...VCLIP_AIRCRAFT_CAMEO_IDS,
  'police_car',
  'city_bus',
  'sport_car',
];

const AIRBORNE_ENTITIES = new Set(['songbird', 'owl', 'crow', 'helicopter', 'prop_plane', 'light_jet']);
const WILD_ANIMAL_MAPS = new Set(['padang', 'darat', 'gunung', 'hutan_kunang', 'gurun_ngarai', 'gunung_berapi', 'danau_kabut', 'lembah_sakura', 'salju']);
const SEA_MAPS = new Set(['laut', 'pesisir', 'pelabuhan_kontainer', 'tebing_laut', 'teluk_aurora']);
const ROAD_WORK_MAPS = new Set(['sirkuit', 'darat', 'kota_mini', 'pelabuhan_kontainer', 'perempatan_shibuya', 'kota_terbengkalai', 'jembatan_senja', 'kota_cyberpunk']);
const RURAL_MAPS = new Set(['ladang', 'padang', 'stasiun_pedesaan', 'darat']);

export function isAirborneCameoEntity(entityId: string): boolean {
  return AIRBORNE_ENTITIES.has(entityId);
}

export function getAllowedVehiclesForMap(mapId?: string, allowSpecial = false): readonly string[] {
  const base = allowSpecial ? [...VCLIP_UNIVERSAL_VEHICLE_IDS, ...VCLIP_SPECIAL_VEHICLE_IDS] : [...VCLIP_UNIVERSAL_VEHICLE_IDS];
  if (mapId && SEA_MAPS.has(mapId) && allowSpecial) base.push(...VCLIP_SEA_ONLY_VEHICLE_IDS);
  return base;
}

export function getAllowedCameoEntitiesForMap(mapId?: string): readonly string[] {
  const out: string[] = [...VCLIP_UNIVERSAL_ANIMAL_IDS, ...VCLIP_AIRCRAFT_CAMEO_IDS, 'police_car', 'city_bus', 'sport_car'];
  if (mapId && WILD_ANIMAL_MAPS.has(mapId)) out.push(...VCLIP_WILD_ANIMAL_IDS);
  return out;
}

const EXCLUDED_MAP_ASSET_IDS = new Set([
  'letter_block', 'number_block', 'shape_block', 'counting_tower', 'birthday_cake',
  'color_garage', 'color_tunnel', 'foam_car_wash', 'mystery_garage',
  'ad_billboard', 'branding_sign', 'cargo_trailer', 'farm_trailer',
  'kapal_laut', 'domino_block',
  'physics_ball', 'ring_gate', 'trampoline', 'swing_gate', 'wobble_bridge', 'ramp',
]);

const NON_SCENIC_ASSET_RE = /^(letter_|number_|shape_)|ninja|robot|monster|avatar|citizen|penjaga|penjelajah|satria|siluman|heli|plane|jet|trailer|kapal|cat|chick|cow|crow|dog|duck|elephant|frog|horse|lion|monkey|owl|rooster|sheep|songbird|wolf|dino/i;
const VEHICLE_ASSET_RE = /sport_car|supercar|suv|pickup|police|ambulance|fire_truck|city_bus|cargo_truck|dump_truck|gank_motor|monster_truck|farm_tractor|heavy_tractor|tank_|motor|truck|bus|car/i;

export type VClipMapObjectRole = 'scenic' | 'distant_vehicle' | 'exclude';

/**
 * Keeps VClip maps clean & universal: excludes kids/arena/game props, characters,
 * animals, aircraft, trailers, and theme-mismatched props. Map vehicles stay distant.
 */
export function classifyVClipMapObject(obj: { assetId: string; kind?: string }, mapId?: string): VClipMapObjectRole {
  const id = (obj.assetId || '').trim().toLowerCase();
  const kind = (obj.kind || '').trim().toLowerCase();
  if (!id) return 'exclude';
  if (EXCLUDED_MAP_ASSET_IDS.has(id)) return 'exclude';
  if (mapId) {
    if ((id === 'mud_puddle' || id === 'traffic_cone') && !ROAD_WORK_MAPS.has(mapId)) return 'exclude';
    if (id === 'barn' && !RURAL_MAPS.has(mapId)) return 'exclude';
  }
  if (kind === 'character' || kind === 'animal' || kind === 'aircraft' || kind === 'trailer') return 'exclude';
  if (NON_SCENIC_ASSET_RE.test(id) && !id.includes('house') && !id.includes('rock')) return 'exclude';
  if (kind === 'vehicle' || VEHICLE_ASSET_RE.test(id)) return 'distant_vehicle';
  return 'scenic';
}
