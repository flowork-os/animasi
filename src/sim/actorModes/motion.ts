import type { SceneObject } from '../types.ts';

export const MAIN_HERO_ASSET_IDS = [
  'citizen', 'monster_titan', 'ninja_unit', 'penjaga_lampion', 'penjelajah_aurora',
  'roblox_avatar', 'robot_unit', 'satria_bintang', 'siluman_rubah',
  'ambulance', 'cargo_truck', 'city_bus', 'dump_truck', 'fire_truck', 'gank_motor',
  'kapal_laut', 'monster_truck', 'pickup_raptor', 'police_car', 'sport_car',
  'supercar_svj', 'suv_g63', 'suv_offroad', 'tank_abrams', 'tank_leopard',
  'tank_merkava', 'tank_mini', 'tank_t90',
  'farm_tractor', 'heavy_tractor',
  'helicopter', 'light_jet', 'prop_plane',
] as const;

export const PARKABLE_VEHICLE_ASSET_IDS = [
  'ambulance', 'cargo_truck', 'city_bus', 'dump_truck', 'fire_truck', 'gank_motor',
  'kapal_laut', 'monster_truck', 'pickup_raptor', 'police_car', 'sport_car',
  'supercar_svj', 'suv_g63', 'suv_offroad', 'tank_abrams', 'tank_leopard',
  'tank_merkava', 'tank_mini', 'tank_t90',
  'farm_tractor', 'heavy_tractor',
  'helicopter', 'light_jet', 'prop_plane',
] as const;

export type MainActorMode = 'spelling' | 'run' | 'battle' | 'traffic' | 'play';

export interface SurfaceElevationInput {
  assetId: string;
  interaction: SceneObject['interaction'];
  baseGroundY: number;
  basePosY?: number;
  waterVisible: boolean;
  waterBaseY: number;
  clockSec: number;
  phaseSeed?: number;
  mode: MainActorMode;
  extraOffsetY?: number;
}

export function resolveActorSurfaceY(input: SurfaceElevationInput): {
  y: number;
  isAirborne: boolean;
  isBoatOnWater: boolean;
} {
  const phase = input.phaseSeed ?? 0;
  const extra = input.extraOffsetY ?? 0;

  if (input.interaction === 'aircraft') {
    const cruiseAlt =
      input.mode === 'spelling' ? (input.assetId === 'helicopter' ? 3.2 : 3.8)
        : input.mode === 'battle' ? (input.assetId === 'helicopter' ? 6.2 : 8.4)
          : Math.max(8, input.basePosY ?? 10);
    const bobAmp = input.mode === 'spelling' ? 0.35 : input.mode === 'battle' ? 0.65 : 1.1;
    return { y: input.baseGroundY + Math.max(2.5, cruiseAlt) + Math.sin(input.clockSec * 1.45 + phase) * bobAmp + extra, isAirborne: true, isBoatOnWater: false };
  }

  if (input.assetId === 'kapal_laut' && input.waterVisible && input.baseGroundY < input.waterBaseY) {
    const waveBob = Math.sin(input.clockSec * 2.1 + phase) * 0.14 + Math.sin(input.clockSec * 3.4 + phase * 1.5) * 0.04;
    return { y: input.waterBaseY - 0.12 + waveBob + extra, isAirborne: false, isBoatOnWater: true };
  }

  return { y: input.baseGroundY + extra, isAirborne: false, isBoatOnWater: false };
}

export interface MonsterStompPose {
  legLX: number;
  legRX: number;
  armLX: number;
  armRX: number;
  bodyY: number;
  bodyPitch: number;
  bodyRoll: number;
}

export function computeMonsterStompPose(
  clockSec: number,
  speedAbs: number,
  phaseSeed = 0,
  slamProgress: number | null = null,
): MonsterStompPose {
  const moving = speedAbs > 0.25;
  const phase = clockSec * (moving ? Math.max(3.2, Math.min(7.5, speedAbs * 0.42)) : 1.6) + phaseSeed;
  const swing = Math.sin(phase) * (moving ? Math.min(0.68, 0.16 + speedAbs * 0.036) : 0.03);
  let armLX = -swing * 0.9 + (moving ? 0.25 : 0.12);
  let armRX = swing * 0.9 + (moving ? 0.25 : 0.12);
  let bodyPitch = moving ? 0.06 : Math.sin(phase) * 0.025;

  if (slamProgress !== null && slamProgress >= 0 && slamProgress <= 1) {
    if (slamProgress < 0.42) {
      const u = slamProgress / 0.42;
      armRX = 0.25 + u * 2.05; armLX = 0.25 + u * 1.05; bodyPitch = -0.18 * u;
    } else if (slamProgress < 0.72) {
      const u = (slamProgress - 0.42) / 0.3;
      armRX = 2.3 - u * 1.95; armLX = 1.3 - u * 0.95; bodyPitch = -0.18 + u * 0.44;
    } else {
      const u = (slamProgress - 0.72) / 0.28;
      armRX = 0.35 + (swing * 0.9 + 0.25 - 0.35) * u;
      armLX = 0.35 + (-swing * 0.9 + 0.25 - 0.35) * u;
      bodyPitch = 0.26 * (1 - u);
    }
  }

  return {
    legLX: swing, legRX: -swing, armLX, armRX,
    bodyY: moving ? Math.abs(Math.cos(phase)) * 0.22 : Math.abs(Math.sin(phase * 0.8)) * 0.05,
    bodyPitch, bodyRoll: moving ? Math.sin(phase) * 0.045 : 0,
  };
}

export interface ActorAirHopState {
  vy: number;
  yOff: number;
}

export function stepActorAirHop(
  hop: ActorAirHopState,
  dt: number,
): { nextHop: ActorAirHopState | null; yOff: number; landed: boolean; bounceSquash: number | null } {
  const safeDt = Math.max(0, Math.min(0.05, dt));
  let vy = hop.vy - 30 * safeDt;
  let yOff = hop.yOff + vy * safeDt;
  let bounceSquash: number | null = null;
  if (yOff <= 0) {
    yOff = 0;
    if (Math.abs(vy) > 6.5) { vy = -vy * 0.34; bounceSquash = 0.38; }
    else return { nextHop: null, yOff: 0, landed: true, bounceSquash: null };
  }
  return { nextHop: { vy, yOff }, yOff, landed: false, bounceSquash };
}
