import type { SceneObject } from './types.ts';
import {
  canBeBattleHero,
  isBattleCombatant,
  isHeroCharacter,
  isMonsterAsset,
} from './battle.ts';

/**
 * Pure, framework-free helpers ensuring ALL 33 playable/main objects
 * (9 characters, 19 vehicles, 2 tractors, 3 aircraft) stay alive,
 * animated, properly elevated, and free from double-AI conflicts across every mode.
 */
export const MAIN_HERO_ASSET_IDS = [
  // Characters (9)
  'citizen',
  'monster_titan',
  'ninja_unit',
  'penjaga_lampion',
  'penjelajah_aurora',
  'roblox_avatar',
  'robot_unit',
  'satria_bintang',
  'siluman_rubah',
  // Vehicles (19)
  'ambulance',
  'cargo_truck',
  'city_bus',
  'dump_truck',
  'fire_truck',
  'gank_motor',
  'kapal_laut',
  'monster_truck',
  'pickup_raptor',
  'police_car',
  'sport_car',
  'supercar_svj',
  'suv_g63',
  'suv_offroad',
  'tank_abrams',
  'tank_leopard',
  'tank_merkava',
  'tank_mini',
  'tank_t90',
  // Tractors (2)
  'farm_tractor',
  'heavy_tractor',
  // Aircraft (3)
  'helicopter',
  'light_jet',
  'prop_plane',
] as const;

/** All 24 parkable/boardable vehicle, tractor, and aircraft asset IDs (excludes the 9 characters). */
export const PARKABLE_VEHICLE_ASSET_IDS = [
  'ambulance',
  'cargo_truck',
  'city_bus',
  'dump_truck',
  'fire_truck',
  'gank_motor',
  'kapal_laut',
  'monster_truck',
  'pickup_raptor',
  'police_car',
  'sport_car',
  'supercar_svj',
  'suv_g63',
  'suv_offroad',
  'tank_abrams',
  'tank_leopard',
  'tank_merkava',
  'tank_mini',
  'tank_t90',
  'farm_tractor',
  'heavy_tractor',
  'helicopter',
  'light_jet',
  'prop_plane',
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

/**
 * Resolves the safe, natural Y elevation for any main object across every mode:
 * - Aircraft (helicopter, light_jet, prop_plane) hover/fly smoothly above ground.
 * - Boat (kapal_laut) floats gently on water when over a visible water plane.
 * - Ground vehicles, tractors, and characters stay grounded cleanly + jump/leap offsets.
 */
export function resolveActorSurfaceY(input: SurfaceElevationInput): {
  y: number;
  isAirborne: boolean;
  isBoatOnWater: boolean;
} {
  const phase = input.phaseSeed ?? 0;
  const extra = input.extraOffsetY ?? 0;

  if (input.interaction === 'aircraft') {
    const cruiseAlt =
      input.mode === 'spelling'
        ? input.assetId === 'helicopter'
          ? 3.2
          : 3.8
        : input.mode === 'battle'
          ? input.assetId === 'helicopter'
            ? 6.2
            : 8.4
          : Math.max(8, input.basePosY ?? 10);
    const bobAmp = input.mode === 'spelling' ? 0.35 : input.mode === 'battle' ? 0.65 : 1.1;
    const bob = Math.sin(input.clockSec * 1.45 + phase) * bobAmp;
    return {
      y: input.baseGroundY + Math.max(2.5, cruiseAlt) + bob + extra,
      isAirborne: true,
      isBoatOnWater: false,
    };
  }

  const isBoatOnWater =
    input.assetId === 'kapal_laut' &&
    input.waterVisible &&
    input.baseGroundY < input.waterBaseY;

  if (isBoatOnWater) {
    const waveBob =
      Math.sin(input.clockSec * 2.1 + phase) * 0.14 +
      Math.sin(input.clockSec * 3.4 + phase * 1.5) * 0.04;
    return {
      y: input.waterBaseY - 0.12 + waveBob + extra,
      isAirborne: false,
      isBoatOnWater: true,
    };
  }

  return {
    y: input.baseGroundY + extra,
    isAirborne: false,
    isBoatOnWater: false,
  };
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

/**
 * Shared opposite-phase bipedal stomp pose for Monster Raksasa (monster_titan)
 * so it looks alive and weighty in Spelling, RUN, Play, AND Battle modes.
 */
export function computeMonsterStompPose(
  clockSec: number,
  speedAbs: number,
  phaseSeed = 0,
  slamProgress: number | null = null,
): MonsterStompPose {
  const moving = speedAbs > 0.25;
  const freq = moving ? Math.max(3.2, Math.min(7.5, speedAbs * 0.42)) : 1.6;
  const phase = clockSec * freq + phaseSeed;
  const legAmp = moving ? Math.min(0.68, 0.16 + speedAbs * 0.036) : 0.03;
  const swing = Math.sin(phase) * legAmp;

  let armLX = -swing * 0.9 + (moving ? 0.25 : 0.12);
  let armRX = swing * 0.9 + (moving ? 0.25 : 0.12);
  let bodyPitch = moving ? 0.06 : Math.sin(phase) * 0.025;

  if (slamProgress !== null && slamProgress >= 0 && slamProgress <= 1) {
    if (slamProgress < 0.42) {
      const u = slamProgress / 0.42;
      armRX = 0.25 + u * 2.05;
      armLX = 0.25 + u * 1.05;
      bodyPitch = -0.18 * u;
    } else if (slamProgress < 0.72) {
      const u = (slamProgress - 0.42) / 0.3;
      armRX = 2.3 - u * 1.95;
      armLX = 1.3 - u * 0.95;
      bodyPitch = -0.18 + u * 0.44;
    } else {
      const u = (slamProgress - 0.72) / 0.28;
      armRX = 0.35 + (swing * 0.9 + 0.25 - 0.35) * u;
      armLX = 0.35 + (-swing * 0.9 + 0.25 - 0.35) * u;
      bodyPitch = 0.26 * (1 - u);
    }
  }

  return {
    legLX: swing,
    legRX: -swing,
    armLX,
    armRX,
    bodyY: moving ? Math.abs(Math.cos(phase)) * 0.22 : Math.abs(Math.sin(phase * 0.8)) * 0.05,
    bodyPitch,
    bodyRoll: moving ? Math.sin(phase) * 0.045 : 0,
  };
}

/**
 * Prevents dual-AI jitter: during active Mode Tempur / Police Chase / Convoy Escape,
 * battle combatants are driven exclusively by the battle loop (not autoTraffic).
 */
export function shouldAutoTrafficMoveActor(
  obj: Pick<SceneObject, 'id' | 'assetId' | 'interaction' | 'battleTeam' | 'visible' | 'waypoints' | 'isParked'>,
  ctx: {
    battleActive: boolean;
    runActive: boolean;
    isPlayMode: boolean;
    activeControlId: string | null;
    isMainVehicle?: boolean;
  },
): boolean {
  if (!obj.visible) return false;
  if (obj.isParked) return false;
  if (ctx.battleActive && isBattleCombatant(obj)) return false;
  if (ctx.isPlayMode && ctx.activeControlId === obj.id) {
    // Allow main vehicle/actor to patrol automatically when RUN is pressed without waypoints!
    if (ctx.runActive && obj.waypoints.length < 2 && ctx.isMainVehicle) {
      return canBeBattleHero(obj);
    }
    return false;
  }
  if (ctx.runActive && obj.waypoints.length >= 2) return false;
  return obj.interaction === 'vehicle' || obj.interaction === 'aircraft';
}

/**
 * Returns true if the object should be treated as a fallback primary/main actor
 * across Play, RUN, Spelling, Obstacle Challenge, Police Chase, Elimination Race, and Convoy Escape.
 */
export function pickFallbackMainActor<T extends Pick<SceneObject, 'isMainVehicle' | 'assetId' | 'interaction' | 'visible'>>(
  objects: readonly T[],
): T | null {
  return (
    objects.find((o) => o.isMainVehicle && o.visible) ??
    objects.find((o) => o.isMainVehicle) ??
    objects.find((o) => o.visible && o.interaction === 'vehicle') ??
    objects.find((o) => o.visible && o.interaction === 'aircraft') ??
    objects.find((o) => o.visible && o.interaction === 'character') ??
    objects.find((o) => canBeBattleHero(o)) ??
    null
  );
}

/** True for melee fighters eligible to trigger sword/fist parry clashes. */
export function canTriggerMeleeParry(assetId: string): boolean {
  return (
    assetId === 'ninja_unit' ||
    assetId === 'roblox_avatar' ||
    assetId === 'monster_titan' ||
    assetId === 'satria_bintang' ||
    assetId === 'penjaga_lampion' ||
    assetId === 'penjelajah_aurora' ||
    assetId === 'siluman_rubah'
  );
}

/**
 * Generates straight-ahead racing waypoints so all 6 Elimination Race cars
 * immediately launch forward toward the finish rainbow gate instead of wandering randomly.
 */
export function computeEliminationRaceWaypoints(
  startX: number,
  startZ: number,
  headingYaw: number,
  arenaLimit = 104,
  distance = 96,
): Array<{ x: number; y: number; z: number }> {
  const fwdX = -Math.sin(headingYaw);
  const fwdZ = -Math.cos(headingYaw);
  const safeLim = Math.max(40, arenaLimit - 8);
  const clamp = (v: number) => Math.max(-safeLim, Math.min(safeLim, v));
  const steps = [0, 0.25, 0.55, 0.85, 1.0];
  return steps.map((t) => ({
    x: clamp(startX + fwdX * distance * t),
    y: 0,
    z: clamp(startZ + fwdZ * distance * t),
  }));
}

/**
 * Determines which character animation rig drives a given object in Spelling / RUN / Play / Battle.
 */
export function resolveCharacterAnimKind(
  obj: Pick<SceneObject, 'assetId' | 'interaction'>,
): 'hero_rig' | 'monster_stomp' | 'none' {
  if (isHeroCharacter(obj)) return 'hero_rig';
  if (isMonsterAsset(obj)) return 'monster_stomp';
  if (obj.interaction === 'character') return 'hero_rig';
  return 'none';
}

/**
 * PUBG-style role separation: only Characters can be assigned as the primary player object
 * in normal Play and Mode Tempur (Eja Kata, Auto A-Z, and Shape Tour remain exempted).
 */
export function isPrimaryRoleEligible(
  obj: Pick<SceneObject, 'interaction'> | null | undefined,
): boolean {
  return Boolean(obj && obj.interaction === 'character');
}

/** True when a Character can board the target Vehicle/Aircraft/Boat with [F]. */
export function canBoardVehicle(
  actor: Pick<SceneObject, 'interaction'> | null | undefined,
  target: Pick<SceneObject, 'interaction'> | null | undefined,
): boolean {
  if (!actor || !target) return false;
  return (
    actor.interaction === 'character' &&
    (target.interaction === 'vehicle' || target.interaction === 'aircraft')
  );
}

/**
 * Picks the main Character for Play & Mode Tempur (falling back to any visible character
 * even when a legacy map preset tags a vehicle as isMainVehicle for Eja Kata / Auto A-Z / Shape Tour).
 */
export function pickPlayMainCharacter<
  T extends Pick<SceneObject, 'isMainVehicle' | 'interaction' | 'visible'>,
>(objects: readonly T[]): T | null {
  return (
    objects.find((o) => o.interaction === 'character' && o.isMainVehicle && o.visible) ??
    objects.find((o) => o.interaction === 'character' && o.isMainVehicle) ??
    objects.find((o) => o.interaction === 'character' && o.visible) ??
    objects.find((o) => o.interaction === 'character') ??
    null
  );
}

/**
 * Resolves the primary runner for Eja Kata, Auto A→Z, and Shape Tour.
 * Honors an explicitly chosen vehicle/aircraft/character ID even when normal Play restricts primary to Characters.
 */
export function resolveTourMainActor<
  T extends Pick<SceneObject, 'id' | 'isMainVehicle' | 'assetId' | 'interaction' | 'visible'>,
>(objects: readonly T[], preferredId?: string | null): T | null {
  if (preferredId) {
    const picked = objects.find(
      (o) =>
        o.id === preferredId &&
        (o.interaction === 'vehicle' || o.interaction === 'aircraft' || o.interaction === 'character'),
    );
    if (picked) return picked;
  }
  return pickFallbackMainActor(objects);
}

/** Builds the English on-screen prompt when near a vehicle or currently riding one. */
export function getBoardingPromptEn(
  canEnterVehicle: string | null | undefined,
  canExitVehicle: string | null | undefined,
): { action: 'enter' | 'exit'; targetName: string; text: string } | null {
  if (canEnterVehicle) {
    return {
      action: 'enter',
      targetName: canEnterVehicle,
      text: `Press [F] to Enter ${canEnterVehicle}`,
    };
  }
  if (canExitVehicle) {
    return {
      action: 'exit',
      targetName: canExitVehicle,
      text: `Press [F] to Exit ${canExitVehicle}`,
    };
  }
  return null;
}

const CHARACTER_BASE_NAMES: Record<string, string> = {
  citizen: 'Superhero Petir',
  robot_unit: 'RoboCop Cyber',
  roblox_avatar: 'Karakter Roblox',
  ninja_unit: 'Ninja Katana',
  monster_titan: 'Monster Raksasa',
  satria_bintang: 'Satria Bintang',
  penjaga_lampion: 'Penjaga Lampion',
  penjelajah_aurora: 'Penjelajah Aurora',
  siluman_rubah: 'Kitsune Cahaya',
};

const LEGACY_GENERIC_NAME_RE = /^(?:warga|robot|karakter|citizen)\s*(?:#\s*(\d+)|\s+(\d+))?$/i;

/**
 * Normalizes legacy placeholder names (e.g. "Warga #1", "Robot #4", "Warga Sakura")
 * into proper character names so Automatic dropdowns and pickers always stay accurate
 * even when loading older autosaved maps from localStorage.
 */
export function formatActorDisplayName(
  obj: Pick<SceneObject, 'assetId' | 'name'>,
): string {
  const raw = (obj.name ?? '').trim();
  const base = CHARACTER_BASE_NAMES[obj.assetId];
  if (!base) return raw || obj.assetId;
  if (!raw) return base;

  const match = raw.match(LEGACY_GENERIC_NAME_RE);
  if (match) {
    const num = match[1] ?? match[2];
    return num ? `${base} #${num}` : base;
  }
  if (/^warga\s+/i.test(raw)) {
    const suffix = raw.replace(/^warga\s+/i, '').trim();
    return suffix ? `${base} ${suffix}` : base;
  }
  return raw;
}

export type CleanAutoSubMode = 'shapes' | 'az' | 'quiz';

/**
 * Non-destructively hides distracting scene objects during focused Automatic modes:
 * - 'shapes': keeps ONLY 3D shape_block objects + the active runner actor.
 * - 'az': keeps ONLY letter_block objects + the active runner actor.
 * - 'quiz' (Find It!): keeps ONLY valid quiz target objects (letters, numbers, shapes, animals) + the active runner actor.
 * Returns the original array reference unchanged when no filter applies.
 */
export function filterCleanAutoModeObjects<
  T extends Pick<SceneObject, 'id' | 'assetId' | 'interaction' | 'visible'>,
>(
  objects: T[],
  autoSub: string | null | undefined,
  activeRunnerId?: string | null,
): T[] {
  if (autoSub !== 'shapes' && autoSub !== 'az' && autoSub !== 'quiz') {
    return objects;
  }

  let changed = false;
  const result = objects.map((obj) => {
    const isRunner = Boolean(activeRunnerId && obj.id === activeRunnerId);
    const keep =
      isRunner ||
      (autoSub === 'shapes'
        ? obj.assetId === 'shape_block'
        : autoSub === 'az'
          ? obj.assetId === 'letter_block'
          : obj.assetId === 'letter_block' ||
            obj.assetId === 'number_block' ||
            obj.assetId === 'shape_block' ||
            obj.interaction === 'animal');

    const nextVisible = keep ? obj.visible : false;
    if (nextVisible !== obj.visible) {
      changed = true;
      return { ...obj, visible: nextVisible };
    }
    return obj;
  });

  return changed ? result : objects;
}

export interface ActorAirHopState {
  vy: number;
  yOff: number;
}

/**
 * Integrates vertical trampoline / explosion bounce offset relative to groundY.
 * Always returns absolute yOff (>= 0) so callers set `root.position.y = groundY + yOff`
 * instead of accumulating `+= hop.yOff` each frame.
 */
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
    if (Math.abs(vy) > 6.5) {
      vy = -vy * 0.34;
      bounceSquash = 0.38;
    } else {
      return { nextHop: null, yOff: 0, landed: true, bounceSquash: null };
    }
  }

  return {
    nextHop: { vy, yOff },
    yOff,
    landed: false,
    bounceSquash,
  };
}

