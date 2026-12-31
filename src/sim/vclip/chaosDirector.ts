import { MAP_IDS } from '../../maps/registry.generated.ts';
import type {
  VClipAction,
  VClipCameraStyle,
  VClipColorGrade,
  VClipMapId,
  VClipProjectConfig,
  VClipVehicleId,
  VClipWeather,
} from './types.ts';
import type { VClipSetpieceId } from './worldCatalog.ts';

const ROAD_ENTITY_VEHICLES: readonly string[] = [
  'supercar_svj', 'sport_car', 'suv_g63', 'suv_offroad', 'pickup_raptor',
  'police_car', 'ambulance', 'fire_truck', 'city_bus', 'cargo_truck',
  'dump_truck', 'gank_motor', 'monster_truck', 'farm_tractor', 'heavy_tractor',
];

export const CHAOS_CUT_INTERVAL_SEC = 4;

export const VCLIP_CHAOS_CAR_COLORS: readonly string[] = [
  '#e11d48', // crimson rose
  '#2563eb', // cobalt blue
  '#f59e0b', // amber gold
  '#10b981', // emerald
  '#a855f7', // vivid violet
  '#06b6d4', // cyan
  '#f97316', // burnt orange
  '#f8fafc', // pearl white
  '#ec4899', // neon pink
  '#84cc16', // lime
];

const MAP_POOL: readonly VClipMapId[] = [
  'lembah_sakura', 'teluk_aurora', 'festival_lampion', 'kota_cyberpunk', 'pesisir',
  'salju', 'hutan_kunang', 'kota_terbengkalai', 'darat', 'gunung',
];
const GRADE_POOL: readonly VClipColorGrade[] = [
  'warm_sunset', 'cyber_neon', 'clean_daylight', 'sad_rain_blue', 'monochrome_film',
];
const WEATHER_POOL: readonly VClipWeather[] = [
  'sakura_petals', 'rain_soft', 'dust_golden', 'snow_drift', 'lantern_rise', 'none',
];
const SETPIECE_POOL: readonly VClipSetpieceId[] = [
  'train_sunset', 'rooftop_rain', 'night_cafe', 'bedroom_window', 'wooden_pier', 'acoustic_stage',
];
const SOLO_ACTIONS: readonly VClipAction[] = [
  'sit_bench', 'drive_cruise', 'walk_normal', 'run_dramatic', 'car_window_view', 'sway_sing', 'look_sky', 'sit_think', 'walk_sad',
];
const DUO_ACTIONS: readonly VClipAction[] = [
  'duo_walk', 'drive_cruise', 'sit_bench', 'duo_apart', 'car_window_view', 'sway_sing', 'walk_normal', 'run_dramatic',
];
const BUILTIN_VEHICLES: readonly VClipVehicleId[] = ['sedan', 'coupe', 'suv', 'van'];
const WALK_CAMS: readonly VClipCameraStyle[] = ['wide_establishing', 'side_track', 'low_hero', 'over_shoulder', 'orbit_chorus'];
const CAR_CAMS: readonly VClipCameraStyle[] = ['car_side_rig', 'wide_establishing', 'low_hero', 'orbit_chorus'];
const VISUAL_STYLES = ['cinematic_clean', 'film_35mm', 'vhs_90s', 'anime_soft', 'watercolor_pastel', 'noir_film'] as const;
const TRANSITION_STYLES = ['light_leak', 'shutter_flash', 'whip_blur', 'dip_black'] as const;

export type ChaosVisualStyle = (typeof VISUAL_STYLES)[number];
export type ChaosTransitionStyle = (typeof TRANSITION_STYLES)[number];

export interface VClipChaosSlotState {
  active: boolean;
  slotIndex: number;
  intervalSec: number;
  slotProgress01: number;
  cutFlash01: number;
  mapId: VClipMapId;
  worldMapId?: string;
  setpieceId?: VClipSetpieceId;
  action: VClipAction;
  weather: VClipWeather;
  colorGrade: VClipColorGrade;
  visualStyle: ChaosVisualStyle;
  transitionStyle: ChaosTransitionStyle;
  camera: VClipCameraStyle;
  carColor: string;
  vehicleId: VClipVehicleId;
  entityVehicleId?: string;
}

function hashSlot(seed: number, slot: number, salt: number): number {
  let h = (seed ^ Math.imul(slot + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

function resolveDistinctIdx(len: number, seed: number, slot: number, salt: number): number {
  if (len <= 1) return 0;
  let prev = hashSlot(seed, 0, salt) % len;
  if (slot <= 0) return prev;
  for (let s = 1; s <= slot; s++) {
    let curr = hashSlot(seed, s, salt) % len;
    if (curr === prev) curr = (curr + 1 + (hashSlot(seed, s, salt + 99) % (len - 1))) % len;
    prev = curr;
  }
  return prev;
}

function pickDistinct<T>(arr: readonly T[], seed: number, slot: number, salt: number): T {
  return arr[resolveDistinctIdx(arr.length, seed, slot, salt)];
}

function pickShuffleBag<T>(arr: readonly T[], seed: number, slot: number, salt: number): T {
  const n = arr.length;
  if (n <= 1) return arr[0];
  const shuffleAt = (cycle: number): number[] => {
    const deck = arr.map((_, i) => i);
    let s = hashSlot(seed, cycle, salt);
    for (let i = n - 1; i > 0; i--) {
      s = Math.imul(s ^ (s >>> 13), 0x5bd1e995) >>> 0;
      s = (s + 0x9e3779b1) >>> 0;
      const j = s % (i + 1);
      const tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
    }
    return deck;
  };
  const cycle = Math.floor(slot / n);
  const pos = slot % n;
  const deck = shuffleAt(cycle);
  // Ensure cycle boundary never places the same item back-to-back
  if (cycle > 0 && pos === 0) {
    const prevLast = shuffleAt(cycle - 1)[n - 1];
    if (deck[0] === prevLast) return arr[deck[1]];
  }
  if (cycle > 0 && pos === 1) {
    const prevLast = shuffleAt(cycle - 1)[n - 1];
    if (deck[0] === prevLast) return arr[deck[0]];
  }
  return arr[deck[pos]];
}

function isCarAction(a: VClipAction): boolean {
  return a === 'drive_cruise' || a === 'car_window_view';
}

/**
 * Deterministic 4-second tempo-grid randomizer: guarantees each cut switches
 * map/setpiece, action (e.g. sitting -> driving), color grade, visual style,
 * vehicle/car color, weather, and camera angle while keeping scrub === MP4.
 */
export function resolveVClipChaosSlot(
  config: VClipProjectConfig,
  rawTimeSec: number,
): VClipChaosSlotState | null {
  const dir = config.director;
  if (!dir?.chaosMode4s) return null;

  const intervalSec = Math.max(2, Math.min(12, Math.round(dir.chaosIntervalSec ?? CHAOS_CUT_INTERVAL_SEC)));
  const t = Math.max(0, rawTimeSec);
  const slotIndex = Math.floor(t / intervalSec);
  const localSec = t - slotIndex * intervalSec;
  const slotProgress01 = Math.max(0, Math.min(1, localSec / intervalSec));
  const flashWindow = 0.28;
  const cutFlash01 = slotIndex > 0 && localSec < flashWindow
    ? Math.max(0, (1 - localSec / flashWindow) * 0.72)
    : 0;

  const seed = (dir.seed >>> 0) || 202601;
  const actionPool = config.cast === 'duo' ? DUO_ACTIONS : SOLO_ACTIONS;
  const computeSlotAction = (s: number): VClipAction => {
    let a = pickDistinct(actionPool, seed, s, 11);
    if (s > 0 && s % 2 === 1 && !isCarAction(a)) {
      const prevA = pickDistinct(actionPool, seed, s - 1, 11);
      if (!isCarAction(prevA)) a = hashSlot(seed, s, 19) % 2 === 0 ? 'drive_cruise' : 'car_window_view';
    }
    return a;
  };
  const action = computeSlotAction(slotIndex);

  const carMode = isCarAction(action);
  // 22% hero interior setpieces for dramatic contrast; 78% cycle through ALL 25 real maps (zero repeats per cycle!)
  const useSetpiece = !carMode && (hashSlot(seed, slotIndex, 23) % 100) < 22;
  const setpieceId: VClipSetpieceId | undefined = useSetpiece
    ? pickShuffleBag(SETPIECE_POOL, seed, slotIndex, 29)
    : undefined;

  const worldMapId = !useSetpiece && MAP_IDS.length > 0
    ? pickShuffleBag(MAP_IDS, seed, slotIndex, 37)
    : undefined;
  const mapId = pickShuffleBag(MAP_POOL, seed, slotIndex, 41);

  const colorGrade = pickDistinct(GRADE_POOL, seed, slotIndex, 43);
  const visualStyle = pickDistinct(VISUAL_STYLES, seed, slotIndex, 47);
  const transitionStyle = pickDistinct(TRANSITION_STYLES, seed, slotIndex, 53);
  const weather = pickDistinct(WEATHER_POOL, seed, slotIndex, 59);
  const carColor = pickDistinct(VCLIP_CHAOS_CAR_COLORS, seed, slotIndex, 61);
  const vehicleId = pickDistinct(BUILTIN_VEHICLES, seed, slotIndex, 67);
  const useEntityVeh = carMode && ROAD_ENTITY_VEHICLES.length > 0 && (hashSlot(seed, slotIndex, 71) % 100) < 75;
  const entityVehicleId = useEntityVeh ? pickShuffleBag(ROAD_ENTITY_VEHICLES, seed, slotIndex, 73) : undefined;
  const camPool = carMode ? CAR_CAMS : WALK_CAMS;
  let camera = pickDistinct(camPool, seed, slotIndex, 79);
  if (slotIndex > 0) {
    const prevCarMode = isCarAction(computeSlotAction(slotIndex - 1));
    const prevCamera = pickDistinct(prevCarMode ? CAR_CAMS : WALK_CAMS, seed, slotIndex - 1, 79);
    if (camera === prevCamera) {
      const alt = camPool.filter((c) => c !== prevCamera);
      camera = alt[hashSlot(seed, slotIndex, 83) % alt.length];
    }
  }

  return {
    active: true,
    slotIndex,
    intervalSec,
    slotProgress01,
    cutFlash01,
    mapId,
    worldMapId,
    setpieceId,
    action,
    weather,
    colorGrade,
    visualStyle,
    transitionStyle,
    camera,
    carColor,
    vehicleId,
    entityVehicleId,
  };
}

/**
 * Shared Canvas2D / CSS filter string so live preview matches baked MP4 output 1:1.
 */
export function getVClipVisualFilterCss(visualStyle: ChaosVisualStyle, colorGrade: VClipColorGrade): string {
  if (colorGrade === 'monochrome_film') return 'grayscale(1) contrast(1.24)';
  if (colorGrade === 'warm_sunset') return 'saturate(1.26) contrast(1.06) sepia(0.14)';
  if (colorGrade === 'cyber_neon') return 'saturate(1.38) contrast(1.14) hue-rotate(-8deg)';
  if (colorGrade === 'clean_daylight') return 'saturate(1.14) brightness(1.05) contrast(1.04)';
  if (visualStyle === 'noir_film') return 'grayscale(1) contrast(1.24)';
  if (visualStyle === 'vhs_90s') return 'saturate(1.18) contrast(1.08)';
  if (visualStyle === 'watercolor_pastel') return 'saturate(1.1) brightness(1.08)';
  return 'none';
}
