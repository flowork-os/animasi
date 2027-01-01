import { VCLIP_ACTIONS_PLUGINS } from '../../vclip/registry.generated.ts';
import type { VClipEmotionTag, VClipSceneRole } from './pluginTypes.ts';
import { isKnownVClipAction, resolveSongScenePlan } from './sceneSelector.ts';
import type {
  VClipAction, VClipCameraStyle, VClipColorGrade, VClipMapId, VClipProjectConfig, VClipVehicleId, VClipWeather,
} from './types.ts';
import { getVClipUniversalMapIds } from './mapPool.ts';
import { getAllowedVehiclesForMap, type VClipSetpieceId } from './worldCatalog.ts';

export const CHAOS_CUT_INTERVAL_SEC = 4;
export const CHAOS_CUT_CHOICES: readonly number[] = [4, 8, 12, 16, 20, 24];

export const VCLIP_CHAOS_CAR_COLORS: readonly string[] = [
  '#e11d48', '#2563eb', '#f59e0b', '#10b981', '#a855f7',
  '#06b6d4', '#f97316', '#f8fafc', '#ec4899', '#84cc16',
];

const MAP_POOL: readonly VClipMapId[] = ['lembah_sakura', 'teluk_aurora', 'festival_lampion', 'kota_cyberpunk', 'pesisir', 'salju', 'hutan_kunang', 'kota_terbengkalai', 'darat', 'gunung'];
const GRADE_POOL: readonly VClipColorGrade[] = ['warm_sunset', 'cyber_neon', 'clean_daylight', 'sad_rain_blue', 'monochrome_film', 'teal_orange', 'golden_honey', 'pastel_mint', 'emerald_mist', 'sepia_warm'];
const WEATHER_POOL: readonly VClipWeather[] = ['sakura_petals', 'rain_soft', 'dust_golden', 'snow_drift', 'lantern_rise', 'none', 'heavy_storm', 'morning_mist', 'autumn_leaves', 'fireflies_night', 'sunshower'];
const SETPIECE_POOL: readonly VClipSetpieceId[] = ['train_sunset', 'rooftop_rain', 'night_cafe', 'bedroom_window', 'wooden_pier', 'acoustic_stage', 'bus_stop_rain', 'night_park', 'sunset_pier', 'apartment_balcony', 'neon_konbini', 'warm_library', 'beach_campfire', 'string_light_park'];
const BUILTIN_VEHICLES: readonly VClipVehicleId[] = ['sedan', 'coupe', 'suv', 'van', 'convertible', 'hatchback', 'pickup_retro', 'muscle_classic', 'wagon', 'campervan', 'kei_car'];
const WALK_CAMS: readonly VClipCameraStyle[] = [
  'dolly_push', 'side_track', 'crane_reveal', 'low_hero', 'diagonal_flyby', 'over_shoulder', 'wide_establishing', 'orbit_chorus',
  'dolly_zoom', 'pedestal_rise', 'silhouette_backtrack', 'rack_focus_closeup', 'topdown_drone',
  'foreground_prop_reveal', 'low_chase_side_pan', 'through_object_peek', 'pullback_env_reveal', 'diagonal_leading_track', 'over_shoulder_follow',
];
const CAR_CAMS: readonly VClipCameraStyle[] = [
  'car_side_rig', 'cockpit_hood', 'diagonal_flyby', 'low_hero', 'wide_establishing', 'crane_reveal', 'low_wheel_chase', 'topdown_drone',
  'foreground_prop_reveal', 'low_chase_side_pan', 'through_object_peek', 'pullback_env_reveal', 'diagonal_leading_track', 'over_shoulder_follow',
];
const VISUAL_STYLES = ['cinematic_clean', 'film_35mm', 'vhs_90s', 'anime_soft', 'watercolor_pastel', 'noir_film'] as const;
const TRANSITION_STYLES = ['light_leak', 'dip_black', 'whip_blur', 'shutter_flash', 'cross_dissolve', 'zoom_blur', 'film_burn', 'glitch_soft'] as const;

export type ChaosVisualStyle = (typeof VISUAL_STYLES)[number];
export type ChaosTransitionStyle = (typeof TRANSITION_STYLES)[number];

export interface VClipChaosSlotState {
  active: boolean;
  slotIndex: number;
  intervalSec: number;
  slotStartSec: number;
  slotEndSec: number;
  slotProgress01: number;
  cutFlash01: number;
  mapId: VClipMapId;
  worldMapId?: string;
  setpieceId?: VClipSetpieceId;
  action: VClipAction;
  sceneRole?: VClipSceneRole;
  isDuoInterlude?: boolean;
  dominantEmotion?: VClipEmotionTag;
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
  if (cycle > 0 && pos === 0 && deck[0] === shuffleAt(cycle - 1)[n - 1]) return arr[deck[1]];
  if (cycle > 0 && pos === 1 && deck[0] === shuffleAt(cycle - 1)[n - 1]) return arr[deck[0]];
  return arr[deck[pos]];
}

const isCarAction = (a: VClipAction): boolean => a === 'drive_cruise' || a === 'car_window_view' || a === 'roll_car_window';

/**
 * Resolves the active variable-duration slot using random non-repeating multiples of 4s:
 * 4s, 8s, 12s, 16s, 20s, or 24s (100% deterministic per seed so scrub === MP4).
 */
export function resolveChaosCutWindow(seed: number, rawTimeSec: number): {
  slotIndex: number; intervalSec: number; slotStartSec: number; slotEndSec: number;
} {
  const t = Math.max(0, rawTimeSec);
  let cursor = 0;
  let slotIndex = 0;
  let prevDur = -1;
  while (slotIndex < 200) {
    let idx = hashSlot(seed, slotIndex, 107) % CHAOS_CUT_CHOICES.length;
    if (CHAOS_CUT_CHOICES[idx] === prevDur) {
      idx = (idx + 1 + (hashSlot(seed, slotIndex, 113) % (CHAOS_CUT_CHOICES.length - 1))) % CHAOS_CUT_CHOICES.length;
    }
    const dur = CHAOS_CUT_CHOICES[idx];
    prevDur = dur;
    if (t < cursor + dur) {
      return { slotIndex, intervalSec: dur, slotStartSec: cursor, slotEndSec: cursor + dur };
    }
    cursor += dur;
    slotIndex++;
  }
  return { slotIndex, intervalSec: 4, slotStartSec: cursor, slotEndSec: cursor + 4 };
}

function buildChaosSlotInputs(seed: number, durationSec: number, targetSlotIndex: number) {
  const safeDur = Math.max(16, Math.round(durationSec));
  const out: { slotIndex: number; intervalSec: number; energy01: number; isChorus: boolean }[] = [];
  let cursor = 0, slotIndex = 0, prevDur = -1;
  while ((cursor < safeDur || slotIndex <= targetSlotIndex) && slotIndex < 200) {
    let idx = hashSlot(seed, slotIndex, 107) % CHAOS_CUT_CHOICES.length;
    if (CHAOS_CUT_CHOICES[idx] === prevDur) idx = (idx + 1 + (hashSlot(seed, slotIndex, 113) % (CHAOS_CUT_CHOICES.length - 1))) % CHAOS_CUT_CHOICES.length;
    const dur = CHAOS_CUT_CHOICES[idx]; prevDur = dur;
    const p = Math.min(1, (cursor + dur * 0.5) / Math.max(1, safeDur));
    const isChorus = (p >= 0.28 && p <= 0.48) || (p >= 0.72 && p <= 0.88);
    out.push({ slotIndex, intervalSec: dur, energy01: isChorus ? 0.86 : 0.34 + (slotIndex % 3) * 0.1, isChorus });
    cursor += dur; slotIndex++;
  }
  return out;
}

export function resolveChaosScenePlan(config: VClipProjectConfig) {
  const seed = ((config.director?.seed ?? 202601) >>> 0) || 202601;
  const slots = buildChaosSlotInputs(seed, config.durationSec, 0);
  return resolveSongScenePlan({ seed, moodId: config.moodId, cast: config.cast, slots, plugins: VCLIP_ACTIONS_PLUGINS });
}

export function resolveVClipChaosSlot(
  config: VClipProjectConfig,
  rawTimeSec: number,
): VClipChaosSlotState | null {
  const dir = config.director;
  if (!dir?.chaosMode4s) return null;

  const seed = (dir.seed >>> 0) || 202601;
  const win = resolveChaosCutWindow(seed, rawTimeSec);
  const { slotIndex, intervalSec, slotStartSec, slotEndSec } = win;
  const localSec = Math.max(0, rawTimeSec - slotStartSec);
  const slotProgress01 = Math.max(0, Math.min(1, localSec / intervalSec));

  // Gentle soft cross-transition at cut boundaries (avoids harsh strobe blink)
  const fadeWin = 0.34;
  const cutFlash01 = slotIndex > 0 && localSec < fadeWin
    ? Math.max(0, (1 - localSec / fadeWin) * 0.42)
    : 0;

  // Plugin-driven 4-factor scene selection (no forced odd-slot car rule)
  const slotInputs = buildChaosSlotInputs(seed, config.durationSec, slotIndex);
  const scenePlan = resolveSongScenePlan({ seed, moodId: config.moodId, cast: config.cast, slots: slotInputs, plugins: VCLIP_ACTIONS_PLUGINS });
  const picked = scenePlan[slotIndex];
  const prevPicked = slotIndex > 0 ? scenePlan[slotIndex - 1] : null;
  const action: VClipAction = picked && isKnownVClipAction(picked.actionId) ? picked.actionId : 'walk_normal';
  const prevAction: VClipAction = prevPicked && isKnownVClipAction(prevPicked.actionId) ? prevPicked.actionId : 'sit_bench';

  const carMode = isCarAction(action);
  const useSetpiece = !carMode && (hashSlot(seed, slotIndex, 23) % 100) < 22;
  const setpieceId: VClipSetpieceId | undefined = useSetpiece
    ? pickShuffleBag(SETPIECE_POOL, seed, slotIndex, 29)
    : undefined;
  const universalMaps = getVClipUniversalMapIds();
  const worldMapId = !useSetpiece && universalMaps.length > 0
    ? pickShuffleBag(universalMaps, seed, slotIndex, 37)
    : undefined;
  const mapId = pickShuffleBag(MAP_POOL, seed, slotIndex, 41);

  const colorGrade = pickDistinct(GRADE_POOL, seed, slotIndex, 43);
  const visualStyle = pickDistinct(VISUAL_STYLES, seed, slotIndex, 47);
  const transitionStyle = pickDistinct(TRANSITION_STYLES, seed, slotIndex, 53);
  const weather = pickDistinct(WEATHER_POOL, seed, slotIndex, 59);
  const carColor = pickDistinct(VCLIP_CHAOS_CAR_COLORS, seed, slotIndex, 61);
  const vehicleId = pickDistinct(BUILTIN_VEHICLES, seed, slotIndex, 67);
  const camPool = carMode ? CAR_CAMS : WALK_CAMS;
  let camera = pickDistinct(camPool, seed, slotIndex, 79);
  if (slotIndex > 0) {
    const prevCamera = pickDistinct(isCarAction(prevAction) ? CAR_CAMS : WALK_CAMS, seed, slotIndex - 1, 79);
    if (camera === prevCamera) {
      const alt = camPool.filter((c) => c !== prevCamera);
      camera = alt[hashSlot(seed, slotIndex, 83) % alt.length];
    }
  }

  const allowedVehs = getAllowedVehiclesForMap(worldMapId, false);
  const entityVehicleId = dir.mixWorldVehicles === true && allowedVehs.length > 0 && (hashSlot(seed, slotIndex, 89) % 100) < 42
    ? pickDistinct(allowedVehs, seed, slotIndex, 97)
    : undefined;

  return {
    active: true, slotIndex, intervalSec, slotStartSec, slotEndSec, slotProgress01, cutFlash01,
    mapId, worldMapId, setpieceId, action,
    sceneRole: picked?.role, isDuoInterlude: picked?.isDuoInterlude, dominantEmotion: picked?.dominantEmotion,
    weather, colorGrade, visualStyle, transitionStyle, camera, carColor, vehicleId, entityVehicleId,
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
  if (colorGrade === 'teal_orange') return 'saturate(1.22) contrast(1.12) hue-rotate(-4deg)';
  if (colorGrade === 'golden_honey') return 'saturate(1.3) brightness(1.04) sepia(0.18)';
  if (colorGrade === 'pastel_mint') return 'saturate(1.08) brightness(1.08) contrast(0.98)';
  if (colorGrade === 'emerald_mist') return 'saturate(1.12) contrast(1.08) hue-rotate(8deg)';
  if (colorGrade === 'sepia_warm') return 'sepia(0.45) contrast(1.06) brightness(0.98)';
  if (visualStyle === 'noir_film') return 'grayscale(1) contrast(1.24)';
  if (visualStyle === 'vhs_90s') return 'saturate(1.18) contrast(1.08)';
  if (visualStyle === 'watercolor_pastel') return 'saturate(1.1) brightness(1.08)';
  return 'none';
}
