import { getRoadCenterX, getRoadHalfWidth, getRoadTangentAngle, isInsideAsphalt, type RoadCurveSpec } from './roadCurve.ts';

/**
 * Fase 16 shoulder scatter generator enforcing Rules #2, #3, #4:
 * - Zero objects EVER spawn inside the asphalt lane (+ safety margin).
 * - Every part/slot randomly mixes cars, animals, colorful balls, swings,
 *   benches, rocks, trees, bushes, and lamps ONLY on the ground shoulders.
 * - Kids letter/number/shape blocks remain permanently excluded.
 */

export type ShoulderPropKind =
  | 'parked_car'
  | 'animal'
  | 'color_ball'
  | 'swing'
  | 'bench'
  | 'rock'
  | 'tree'
  | 'bush'
  | 'lamp';

export interface ShoulderScatterItem {
  id: string;
  kind: ShoulderPropKind;
  entityId?: string;
  side: -1 | 1;
  lateralOffsetM: number;
  x: number;
  z: number;
  scale: number;
  rotY: number;
  tintHex: string;
  animated: boolean;
  phase: number;
}

export const SHOULDER_SAFETY_MARGIN_M = 1.05;
export const SHOULDER_MIN_ITEMS = 10;
export const SHOULDER_MAX_ITEMS = 18;

const COLOR_BALL_TINTS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#ec4899', '#8b5cf6', '#facc15'];
const PARKED_CAR_IDS = ['sport_car', 'supercar_svj', 'suv_g63', 'pickup_raptor', 'city_bus', 'police_car', 'suv_offroad'];
const GROUND_ANIMAL_IDS = ['cat', 'dog', 'horse', 'sheep', 'duck', 'frog'];
const ROCK_TINTS = ['#6b7280', '#78716c', '#57534e', '#9ca3af'];
const TREE_TINTS = ['#3b7a44', '#4d8b46', '#2f6538', '#608c3e', '#d97757'];
const CAR_TINTS = ['#e11d48', '#2563eb', '#f59e0b', '#10b981', '#f8fafc', '#475569', '#7c3aed'];

const ALL_SHOULDER_KINDS: readonly ShoulderPropKind[] = [
  'parked_car',
  'animal',
  'color_ball',
  'swing',
  'bench',
  'rock',
  'tree',
  'bush',
  'lamp',
];

function hashS(seed: number, idx: number, salt: number): number {
  let h = (seed ^ Math.imul(idx + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Generates a unique, anti-pattern shoulder scatter composition for one slot.
 * Guarantees:
 * - Every item satisfies `!isInsideAsphalt(item.x, item.z, curve, SHOULDER_SAFETY_MARGIN_M)`
 * - Every slot includes a lively mix (cars, animals, rocks, colorful balls, swings, benches, trees)
 */
export function buildShoulderScatterPlan(
  seed: number,
  slotIndex: number,
  curve: RoadCurveSpec,
  opts?: { countOverride?: number },
): ShoulderScatterItem[] {
  const s = seed >>> 0;
  const baseCount = opts?.countOverride ?? (
    SHOULDER_MIN_ITEMS + (hashS(s, slotIndex, 701) % (SHOULDER_MAX_ITEMS - SHOULDER_MIN_ITEMS + 1))
  );
  const count = Math.max(8, Math.min(22, baseCount));

  // Rotate guaranteed core categories per slot so every video part feels fresh & distinct.
  const coreOrder: ShoulderPropKind[] = ['parked_car', 'animal', 'color_ball', 'rock', 'swing', 'bench', 'tree', 'bush'];
  const items: ShoulderScatterItem[] = [];

  for (let i = 0; i < count; i++) {
    const hA = hashS(s, slotIndex * 43 + i, 709);
    const hB = hashS(s, slotIndex * 43 + i, 719);
    const hC = hashS(s, slotIndex * 43 + i, 727);
    const hD = hashS(s, slotIndex * 43 + i, 733);

    const side: -1 | 1 = ((hA + i) % 2 === 0) ? -1 : 1;
    const z = -42 + ((i + 0.35 + ((hB % 65) / 100)) / count) * 56; // spread cleanly from -42m to +14m
    const hw = getRoadHalfWidth(curve, z);

    // Core mix ensures every part has cars, animals, rocks, balls, swings, benches, trees.
    const kind: ShoulderPropKind = i < coreOrder.length
      ? coreOrder[(i + (hashS(s, slotIndex, 739) % coreOrder.length)) % coreOrder.length]
      : ALL_SHOULDER_KINDS[hC % ALL_SHOULDER_KINDS.length];

    // Wider footprint props sit slightly further out so nothing ever clips onto asphalt.
    const footprintPad = kind === 'parked_car' ? 2.4 : kind === 'swing' ? 1.9 : kind === 'tree' ? 1.6 : kind === 'bench' ? 1.3 : 0.9;
    const bandSpread = kind === 'tree' || kind === 'rock' ? 14.0 : kind === 'parked_car' ? 7.5 : 8.5;
    const lateralOffsetM = hw + SHOULDER_SAFETY_MARGIN_M + footprintPad + ((hD % 1000) / 1000) * bandSpread;

    const roadCx = getRoadCenterX(curve, z);
    let x = roadCx + side * lateralOffsetM;

    // Hard mathematical guard against Rule #2 violation.
    if (isInsideAsphalt(x, z, curve, SHOULDER_SAFETY_MARGIN_M)) {
      x = roadCx + side * (hw + SHOULDER_SAFETY_MARGIN_M + footprintPad + 0.5);
    }

    const roadYaw = getRoadTangentAngle(curve, z);
    let tintHex = '#6b7280';
    let entityId: string | undefined;
    let rotY = ((hB % 628) / 100);
    let scale = Number((0.84 + ((hC % 36) / 100)).toFixed(2));
    let animated = false;

    if (kind === 'parked_car') {
      entityId = PARKED_CAR_IDS[hC % PARKED_CAR_IDS.length];
      tintHex = CAR_TINTS[hD % CAR_TINTS.length];
      rotY = roadYaw + (side > 0 ? Math.PI : 0) + (((hB % 20) - 10) * 0.015);
      scale = Number((0.92 + ((hC % 14) / 100)).toFixed(2));
    } else if (kind === 'animal') {
      entityId = GROUND_ANIMAL_IDS[hC % GROUND_ANIMAL_IDS.length];
      tintHex = '#ffffff';
      rotY = roadYaw + (side > 0 ? Math.PI * 0.65 : -Math.PI * 0.65);
      scale = Number((0.95 + ((hC % 22) / 100)).toFixed(2));
      animated = true;
    } else if (kind === 'color_ball') {
      tintHex = COLOR_BALL_TINTS[hD % COLOR_BALL_TINTS.length];
      scale = Number((0.75 + ((hC % 55) / 100)).toFixed(2));
      animated = true;
    } else if (kind === 'swing') {
      tintHex = COLOR_BALL_TINTS[(hD + 2) % COLOR_BALL_TINTS.length];
      rotY = roadYaw + (side > 0 ? -Math.PI * 0.38 : Math.PI * 0.38);
      scale = Number((0.95 + ((hC % 16) / 100)).toFixed(2));
      animated = true;
    } else if (kind === 'bench') {
      tintHex = '#7c4f2a';
      rotY = roadYaw + (side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
      scale = 1;
    } else if (kind === 'rock') {
      tintHex = ROCK_TINTS[hD % ROCK_TINTS.length];
      scale = Number((0.72 + ((hC % 78) / 100)).toFixed(2));
    } else if (kind === 'tree') {
      tintHex = TREE_TINTS[hD % TREE_TINTS.length];
      scale = Number((0.88 + ((hC % 48) / 100)).toFixed(2));
    } else if (kind === 'bush') {
      tintHex = TREE_TINTS[(hD + 1) % 4];
      scale = Number((0.78 + ((hC % 44) / 100)).toFixed(2));
    } else if (kind === 'lamp') {
      tintHex = '#ffe7ad';
      rotY = roadYaw + (side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5);
      scale = 1;
    }

    items.push({
      id: `sh_${slotIndex}_${i}_${kind}`,
      kind,
      entityId,
      side,
      lateralOffsetM: Number(lateralOffsetM.toFixed(2)),
      x: Number(x.toFixed(2)),
      z: Number(z.toFixed(2)),
      scale,
      rotY: Number(rotY.toFixed(3)),
      tintHex,
      animated,
      phase: ((hA % 628) / 100),
    });
  }

  return items;
}

const ROADSIDE_PROP_ACTIONS = new Set([
  'sit_swing', 'duo_swing', 'duo_campfire', 'duo_cafe_date', 'duo_cinema',
  'duo_rowboat', 'stand_pier', 'paint_canvas', 'write_letter', 'water_plant',
  'pick_flower', 'wait_bus_rain', 'sit_bench', 'sit_bus_stop', 'sit_think',
  'hug_knees', 'duo_stargaze', 'duo_meteor_shower', 'duo_picnic', 'duo_quiet_bench',
  'duo_birthday', 'duo_night_bbq', 'duo_claw_machine', 'duo_karaoke', 'duo_ferris_ride',
  'duo_carousel', 'duo_roller_coaster', 'duo_hot_air_balloon', 'duo_ferry_deck',
  'duo_string_dance', 'duo_throw_ring', 'duo_door_apart', 'duo_turn_off_light',
  'duo_stairs_rest', 'duo_draw_sand', 'duo_love_lock', 'duo_wish_ribbon',
  'duo_back_to_back', 'duo_night_market', 'duo_amusement_park', 'duo_band_jam',
  'pound_table', 'sweep_desk', 'turn_on_desk_lamp', 'kick_sand', 'open_curtain',
  'window_rain', 'foggy_window_write', 'wipe_fog_window', 'stand_rain_busstop',
  'cold_glass_bar', 'look_calendar', 'toss_phone_bed', 'push_chair', 'play_vinyl',
  'brew_pourover', 'light_candle', 'read_hammock', 'feed_stray_cat', 'dip_feet_water',
  'turn_on_lamp', 'look_mirror', 'close_door', 'place_ring', 'pack_suitcase',
  'tag_suitcase', 'open_gate', 'open_gate_out', 'grip_fence_rain', 'climb_rooftop_stairs',
  'play_drum_set', 'play_synth_keys', 'dj_booth_drop', 'studio_mic_booth', 'rooftop_dj_session',
]);

/**
 * Returns true for actions that spawn stationary playground/furniture/camp props
 * (like a swing set, campfire, café table, easel, or bench) which Rule #2 & #3
 * forbid placing on the asphalt road — they must sit on the grass shoulder!
 */
export function isRoadSideHeroAction(action: string): boolean {
  return ROADSIDE_PROP_ACTIONS.has(action);
}

