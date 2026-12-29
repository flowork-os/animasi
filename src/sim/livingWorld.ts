import type { SceneObject } from './types.ts';
import { isBattleCombatant } from './battle.ts';
import {
  isPointInSpellingCorridor,
  shortestAngleDelta,
  type SpellingLayout,
} from './spelling.ts';

/**
 * Pure, framework-free locomotion & spelling-corridor avoidance helpers
 * so ALL living creatures (4 animal species + 9 character types) actively
 * walk and roam across every mode — including Mode Eja Kata (Spelling Mode).
 *
 * Forward convention matches Three.js rigs in SimulatorViewport: local -Z is forward,
 * so yaw = Math.atan2(-dx, -dz).
 */

export const ANIMAL_ASSET_IDS = ['cow', 'dog', 'horse', 'sheep'] as const;

export interface LivingSpeedProfile {
  minSpeed: number;
  maxSpeed: number;
  turnRateRad: number;
  accel: number;
  roamRadiusMin: number;
  roamRadiusMax: number;
  pauseChance: number;
  pauseMinSec: number;
  pauseMaxSec: number;
}

export interface LivingWanderState {
  homeX: number;
  homeZ: number;
  targetX: number;
  targetZ: number;
  cruiseSpeed: number;
  currentSpeed: number;
  pauseUntil: number;
  retargetAt: number;
  seed: number;
  stepCounter: number;
}

export interface LivingRoamContext {
  paused: boolean;
  spellingActive: boolean;
  spellingRunnerId: string | null;
  battleActive: boolean;
  runActive: boolean;
  isPlayMode: boolean;
  activeControlId: string | null;
  selectedId?: string | null;
  hiddenIds?: ReadonlySet<string>;
  knockedBackIds?: ReadonlySet<string>;
  brokenIds?: ReadonlySet<string>;
}

export interface LivingStepOptions {
  corridorLayout?: SpellingLayout | null;
  corridorMargin?: number;
}

export interface LivingStepResult {
  x: number;
  z: number;
  rotationY: number;
  speed: number;
  arrived: boolean;
  pausedNow: boolean;
  avoidedCorridor: boolean;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic pseudo-random in [0, 1) keyed by integer seed + counter. */
function seededRand(seed: number, step: number): number {
  let s = (seed + Math.imul(step + 1, 0x9e3779b1)) >>> 0;
  s ^= s >>> 16;
  s = Math.imul(s, 0x85ebca6b) >>> 0;
  s ^= s >>> 13;
  s = Math.imul(s, 0xc2b2ae35) >>> 0;
  s ^= s >>> 16;
  return (s >>> 0) / 4294967296;
}

export function isAnimalCreature(
  obj: Pick<SceneObject, 'interaction' | 'assetId'> | null | undefined,
): boolean {
  if (!obj) return false;
  if (obj.interaction === 'animal') return true;
  return (ANIMAL_ASSET_IDS as readonly string[]).includes(obj.assetId);
}

export function isLivingCreature(
  obj: Pick<SceneObject, 'interaction' | 'assetId'> | null | undefined,
): boolean {
  if (!obj) return false;
  return obj.interaction === 'animal' || obj.interaction === 'character' || isAnimalCreature(obj);
}

export function getLivingCreatureSpeedProfile(
  assetId: string,
  interaction: SceneObject['interaction'],
): LivingSpeedProfile {
  if (assetId === 'dog') {
    return {
      minSpeed: 3.2,
      maxSpeed: 5.2,
      turnRateRad: 3.8,
      accel: 5.5,
      roamRadiusMin: 12,
      roamRadiusMax: 34,
      pauseChance: 0.2,
      pauseMinSec: 0.5,
      pauseMaxSec: 1.2,
    };
  }
  if (assetId === 'horse') {
    return {
      minSpeed: 3.8,
      maxSpeed: 6.0,
      turnRateRad: 2.9,
      accel: 4.8,
      roamRadiusMin: 18,
      roamRadiusMax: 46,
      pauseChance: 0.16,
      pauseMinSec: 0.7,
      pauseMaxSec: 1.6,
    };
  }
  if (assetId === 'cow') {
    return {
      minSpeed: 1.4,
      maxSpeed: 2.4,
      turnRateRad: 1.9,
      accel: 2.8,
      roamRadiusMin: 10,
      roamRadiusMax: 28,
      pauseChance: 0.24,
      pauseMinSec: 1.2,
      pauseMaxSec: 2.4,
    };
  }
  if (assetId === 'sheep') {
    return {
      minSpeed: 1.6,
      maxSpeed: 2.7,
      turnRateRad: 2.2,
      accel: 3.2,
      roamRadiusMin: 10,
      roamRadiusMax: 26,
      pauseChance: 0.22,
      pauseMinSec: 1.0,
      pauseMaxSec: 2.2,
    };
  }
  if (assetId === 'monster_titan') {
    return {
      minSpeed: 2.5,
      maxSpeed: 3.9,
      turnRateRad: 1.7,
      accel: 3.0,
      roamRadiusMin: 16,
      roamRadiusMax: 44,
      pauseChance: 0.12,
      pauseMinSec: 0.6,
      pauseMaxSec: 1.3,
    };
  }
  if (assetId === 'ninja_unit' || assetId === 'satria_bintang' || assetId === 'siluman_rubah') {
    return {
      minSpeed: 4.0,
      maxSpeed: 6.2,
      turnRateRad: 3.6,
      accel: 6.0,
      roamRadiusMin: 18,
      roamRadiusMax: 48,
      pauseChance: 0.1,
      pauseMinSec: 0.4,
      pauseMaxSec: 0.9,
    };
  }
  if (interaction === 'animal') {
    return {
      minSpeed: 1.8,
      maxSpeed: 3.2,
      turnRateRad: 2.5,
      accel: 3.5,
      roamRadiusMin: 12,
      roamRadiusMax: 30,
      pauseChance: 0.2,
      pauseMinSec: 0.8,
      pauseMaxSec: 1.8,
    };
  }
  // roblox_avatar, citizen, robot_unit, penjaga_lampion, penjelajah_aurora, custom characters
  return {
    minSpeed: 2.8,
    maxSpeed: 4.8,
    turnRateRad: 3.1,
    accel: 4.8,
    roamRadiusMin: 14,
    roamRadiusMax: 40,
    pauseChance: 0.14,
    pauseMinSec: 0.6,
    pauseMaxSec: 1.4,
  };
}

/**
 * Returns true when a living creature should walk autonomously in the current frame.
 * Prevents double-AI conflicts with Spelling runner, Battle combatants, active player control,
 * explicit RUN waypoints, ragdolls/knockbacks, and Editor gizmo selection.
 */
export function shouldLivingCreatureRoam(
  obj: Pick<SceneObject, 'id' | 'assetId' | 'interaction' | 'battleTeam' | 'visible' | 'waypoints'>,
  ctx: LivingRoamContext,
): boolean {
  if (ctx.paused) return false;
  if (!obj.visible) return false;
  if (!isLivingCreature(obj)) return false;
  if (ctx.hiddenIds?.has(obj.id)) return false;
  if (ctx.knockedBackIds?.has(obj.id)) return false;
  if (ctx.brokenIds?.has(obj.id)) return false;

  // Spelling runner is driven exclusively by the spelling spline
  if (ctx.spellingActive && ctx.spellingRunnerId === obj.id) return false;

  // Battle combatants are driven exclusively by the battle AI loop
  if (ctx.battleActive && isBattleCombatant(obj)) return false;

  // Player-controlled hero in Play mode is driven by keyboard/HUD (unless in Spelling where runner is separate)
  if (!ctx.spellingActive && ctx.isPlayMode && ctx.activeControlId === obj.id) return false;

  // Waypoint actors in active RUN follow their explicit path instead of wandering
  if (!ctx.spellingActive && ctx.runActive && obj.waypoints.length >= 2) return false;

  // Keep selected object stationary while the user drags/edits it in Editor mode
  if (!ctx.spellingActive && !ctx.isPlayMode && !ctx.runActive && !ctx.battleActive && ctx.selectedId === obj.id) {
    return false;
  }

  return true;
}

/**
 * Finds a safe point outside the spelling corridor nearest to (x, z),
 * guaranteed within [-arenaLimit, arenaLimit].
 */
export function nudgeOutsideSpellingCorridor(
  x: number,
  z: number,
  layout: SpellingLayout,
  margin = 14.5,
  arenaLimit = 90,
  seed = 1,
): { x: number; z: number; moved: boolean } {
  const safeLim = Math.max(20, arenaLimit);
  const cx0 = clamp(x, -safeLim, safeLim);
  const cz0 = clamp(z, -safeLim, safeLim);

  if (!isPointInSpellingCorridor(cx0, cz0, layout, margin)) {
    return { x: cx0, z: cz0, moved: false };
  }

  const pts = layout.pathPoints;
  let bestDistSq = Infinity;
  let bestNx = Math.cos((seed % 360) * (Math.PI / 180));
  let bestNz = Math.sin((seed % 360) * (Math.PI / 180));
  let closestX = cx0;
  let closestZ = cz0;

  for (let i = 0; i < pts.length - 1; i += 4) {
    const a = pts[i];
    const b = pts[Math.min(pts.length - 1, i + 4)];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz;
    const t = lenSq > 1e-6 ? clamp(((cx0 - a.x) * abx + (cz0 - a.z) * abz) / lenSq, 0, 1) : 0;
    const px = a.x + abx * t;
    const pz = a.z + abz * t;
    const dx = cx0 - px;
    const dz = cz0 - pz;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      closestX = px;
      closestZ = pz;
      const d = Math.sqrt(dSq);
      if (d > 0.25) {
        bestNx = dx / d;
        bestNz = dz / d;
      } else {
        // Perpendicular to path segment with deterministic left/right side choice
        const segLen = Math.hypot(abx, abz) || 1;
        const side = seed % 2 === 0 ? 1 : -1;
        bestNx = (-abz / segLen) * side;
        bestNz = (abx / segLen) * side;
      }
    }
  }

  // Try direct normal push first, then opposite side, then radial search across growing rings
  const baseAngle = Math.atan2(bestNz, bestNx);
  const radii = [margin + 3.0, margin + 10.0, margin + 18.0, margin + 28.0];
  const angleOffsets = [0, Math.PI, Math.PI * 0.5, -Math.PI * 0.5, Math.PI * 0.25, -Math.PI * 0.25, Math.PI * 0.75, -Math.PI * 0.75];

  for (const r of radii) {
    for (const off of angleOffsets) {
      const ang = baseAngle + off;
      const tx = clamp(closestX + Math.cos(ang) * r, -safeLim, safeLim);
      const tz = clamp(closestZ + Math.sin(ang) * r, -safeLim, safeLim);
      if (!isPointInSpellingCorridor(tx, tz, layout, margin)) {
        return { x: tx, z: tz, moved: true };
      }
    }
  }

  // Ultimate fallback: push outward toward map border away from corridor point
  const outLen = Math.hypot(closestX, closestZ) || 1;
  const fallbackX = clamp(-(closestX / outLen) * (safeLim * 0.82), -safeLim, safeLim);
  const fallbackZ = clamp(-(closestZ / outLen) * (safeLim * 0.82), -safeLim, safeLim);
  return { x: fallbackX, z: fallbackZ, moved: true };
}

function pickRoamTarget(
  state: LivingWanderState,
  currentX: number,
  currentZ: number,
  profile: LivingSpeedProfile,
  arenaLimit: number,
  opts?: LivingStepOptions,
): { x: number; z: number; speed: number } {
  const safeLim = Math.max(18, arenaLimit);
  const layout = opts?.corridorLayout ?? null;
  const margin = opts?.corridorMargin ?? 13.5;

  let chosenX = currentX;
  let chosenZ = currentZ;
  let found = false;

  for (let attempt = 0; attempt < 14; attempt++) {
    state.stepCounter += 1;
    const ang = seededRand(state.seed, state.stepCounter) * Math.PI * 2;
    state.stepCounter += 1;
    const dist =
      profile.roamRadiusMin +
      seededRand(state.seed, state.stepCounter) * (profile.roamRadiusMax - profile.roamRadiusMin);

    // Anchor gently around home on earlier attempts, then broaden around current spot
    const anchorX = attempt < 8 ? state.homeX : currentX;
    const anchorZ = attempt < 8 ? state.homeZ : currentZ;
    const candX = clamp(anchorX + Math.cos(ang) * dist, -safeLim, safeLim);
    const candZ = clamp(anchorZ + Math.sin(ang) * dist, -safeLim, safeLim);

    if (Math.hypot(candX - currentX, candZ - currentZ) < 6) continue;
    if (layout && isPointInSpellingCorridor(candX, candZ, layout, margin)) continue;
    chosenX = candX;
    chosenZ = candZ;
    found = true;
    break;
  }

  if (!found) {
    if (layout) {
      const nudged = nudgeOutsideSpellingCorridor(
        currentX + 12,
        currentZ + 12,
        layout,
        margin + 2,
        safeLim,
        state.seed + state.stepCounter,
      );
      chosenX = nudged.x;
      chosenZ = nudged.z;
    } else {
      state.stepCounter += 1;
      const ang = seededRand(state.seed, state.stepCounter) * Math.PI * 2;
      chosenX = clamp(Math.cos(ang) * safeLim * 0.55, -safeLim, safeLim);
      chosenZ = clamp(Math.sin(ang) * safeLim * 0.55, -safeLim, safeLim);
    }
  }

  state.stepCounter += 1;
  const speed =
    profile.minSpeed + seededRand(state.seed, state.stepCounter) * (profile.maxSpeed - profile.minSpeed);
  return { x: chosenX, z: chosenZ, speed };
}

export function createLivingWanderState(
  id: string,
  x: number,
  z: number,
  assetId: string,
  interaction: SceneObject['interaction'],
  arenaLimit: number,
  nowSec: number,
  opts?: LivingStepOptions,
): LivingWanderState {
  const profile = getLivingCreatureSpeedProfile(assetId, interaction);
  const state: LivingWanderState = {
    homeX: x,
    homeZ: z,
    targetX: x,
    targetZ: z,
    cruiseSpeed: profile.minSpeed,
    currentSpeed: profile.minSpeed * 0.45, // Start already walking immediately on frame 1!
    pauseUntil: -1,
    retargetAt: nowSec + 10,
    seed: hashSeed(id),
    stepCounter: 0,
  };
  const next = pickRoamTarget(state, x, z, profile, arenaLimit, opts);
  state.targetX = next.x;
  state.targetZ = next.z;
  state.cruiseSpeed = next.speed;
  state.retargetAt = nowSec + 6 + seededRand(state.seed, state.stepCounter + 7) * 7;
  return state;
}

/**
 * Steps a living creature forward by `dt` seconds with smooth steering, accel/decel,
 * occasional natural grazing/look-around pauses, and active spelling-corridor avoidance.
 */
export function stepLivingCreatureWander(
  state: LivingWanderState,
  currentX: number,
  currentZ: number,
  currentYaw: number,
  assetId: string,
  interaction: SceneObject['interaction'],
  arenaLimit: number,
  dt: number,
  nowSec: number,
  opts?: LivingStepOptions,
): LivingStepResult {
  const safeDt = clamp(Number.isFinite(dt) ? dt : 0, 0, 0.1);
  const profile = getLivingCreatureSpeedProfile(assetId, interaction);
  const safeLim = Math.max(18, arenaLimit);
  const layout = opts?.corridorLayout ?? null;
  const margin = opts?.corridorMargin ?? 13.5;

  let px = clamp(currentX, -safeLim, safeLim);
  let pz = clamp(currentZ, -safeLim, safeLim);
  let yaw = currentYaw;
  let avoidedCorridor = false;

  // If creature ever drifts inside the active spelling corridor, gently step outside & retarget away
  if (layout && isPointInSpellingCorridor(px, pz, layout, margin)) {
    const out = nudgeOutsideSpellingCorridor(px, pz, layout, margin + 2.5, safeLim, state.seed);
    if (out.moved) {
      px = out.x;
      pz = out.z;
      state.homeX = px;
      state.homeZ = pz;
      const next = pickRoamTarget(state, px, pz, profile, safeLim, opts);
      state.targetX = next.x;
      state.targetZ = next.z;
      state.cruiseSpeed = next.speed;
      state.retargetAt = nowSec + 6;
      state.pauseUntil = -1;
      avoidedCorridor = true;
    }
  }

  // Handle brief natural idle pause (grazing/looking around)
  if (nowSec < state.pauseUntil && !avoidedCorridor) {
    state.currentSpeed = Math.max(0, state.currentSpeed - profile.accel * 1.4 * safeDt);
    return {
      x: px,
      z: pz,
      rotationY: yaw,
      speed: state.currentSpeed,
      arrived: false,
      pausedNow: true,
      avoidedCorridor: false,
    };
  }

  const dx = state.targetX - px;
  const dz = state.targetZ - pz;
  const dist = Math.hypot(dx, dz);
  const arrived = dist < 2.4;

  if (arrived || nowSec >= state.retargetAt) {
    if (arrived) {
      state.stepCounter += 1;
      if (seededRand(state.seed, state.stepCounter) < profile.pauseChance) {
        state.stepCounter += 1;
        const dur =
          profile.pauseMinSec +
          seededRand(state.seed, state.stepCounter) * (profile.pauseMaxSec - profile.pauseMinSec);
        state.pauseUntil = nowSec + dur;
      }
    }
    const next = pickRoamTarget(state, px, pz, profile, safeLim, opts);
    state.targetX = next.x;
    state.targetZ = next.z;
    state.cruiseSpeed = next.speed;
    state.stepCounter += 1;
    state.retargetAt = nowSec + 5.5 + seededRand(state.seed, state.stepCounter) * 7.5;
  }

  const aimDx = state.targetX - px;
  const aimDz = state.targetZ - pz;
  const desiredYaw = Math.atan2(-aimDx, -aimDz);
  const yawDelta = shortestAngleDelta(yaw, desiredYaw);
  const maxTurn = profile.turnRateRad * safeDt;
  yaw += clamp(yawDelta, -maxTurn, maxTurn);

  // Slow slightly during sharp turns so gait looks natural and grounded
  const turnFactor = clamp(1 - Math.abs(yawDelta) / (Math.PI * 1.4), 0.45, 1);
  const targetSpd = state.cruiseSpeed * turnFactor;
  if (state.currentSpeed < targetSpd) {
    state.currentSpeed = Math.min(targetSpd, state.currentSpeed + profile.accel * safeDt);
  } else {
    state.currentSpeed = Math.max(targetSpd, state.currentSpeed - profile.accel * safeDt);
  }

  // Forward direction matching local -Z
  const stepX = -Math.sin(yaw) * state.currentSpeed * safeDt;
  const stepZ = -Math.cos(yaw) * state.currentSpeed * safeDt;
  let nextX = clamp(px + stepX, -safeLim, safeLim);
  let nextZ = clamp(pz + stepZ, -safeLim, safeLim);

  // Prevent stepping straight into the spelling corridor — deflect along outside & pick new target
  if (layout && isPointInSpellingCorridor(nextX, nextZ, layout, margin)) {
    avoidedCorridor = true;
    const away = pickRoamTarget(state, px, pz, profile, safeLim, opts);
    state.targetX = away.x;
    state.targetZ = away.z;
    state.retargetAt = nowSec + 6;
    const steerYaw = Math.atan2(-(away.x - px), -(away.z - pz));
    yaw += clamp(shortestAngleDelta(yaw, steerYaw), -maxTurn * 1.5, maxTurn * 1.5);
    nextX = px;
    nextZ = pz;
    state.currentSpeed *= 0.65;
  }

  return {
    x: nextX,
    z: nextZ,
    rotationY: yaw,
    speed: state.currentSpeed,
    arrived,
    pausedNow: false,
    avoidedCorridor,
  };
}
