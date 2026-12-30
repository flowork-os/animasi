import type { SceneObject } from './types.ts';
import type { SpellingLayout } from './spelling.ts';
import { isPointInSpellingCorridor } from './spelling.ts';

export interface LivingWanderState {
  targetX: number;
  targetZ: number;
  homeX: number;
  homeZ: number;
  speed: number;
  cruiseSpeed: number;
  pauseRemaining: number;
  retargetAt: number;
  phase: number;
}

export interface LivingRoamContext {
  paused?: boolean;
  spellingActive?: boolean;
  spellingRunnerId?: string | null;
  battleActive?: boolean;
  runActive?: boolean;
  isPlayMode?: boolean;
  activeControlId?: string | null;
  selectedId?: string | null;
  hiddenIds?: Set<string>;
  brokenIds?: Set<string>;
}

export interface LivingCorridorOptions {
  corridorLayout?: SpellingLayout;
  corridorMargin?: number;
}

export function isLivingCreature(obj: Pick<SceneObject, 'interaction' | 'assetId'>): boolean {
  return obj.interaction === 'animal' || obj.interaction === 'character';
}

export function shouldLivingCreatureRoam(
  obj: Pick<SceneObject, 'id' | 'interaction' | 'visible' | 'isMainHero'>,
  activeModeOrCtx: string | LivingRoamContext,
): boolean {
  if (obj.visible === false || obj.isMainHero) return false;
  if (typeof activeModeOrCtx === 'string') {
    if (activeModeOrCtx === 'battle') return false;
    return obj.interaction === 'animal' || obj.interaction === 'character';
  }
  const ctx = activeModeOrCtx;
  if (ctx.paused || ctx.battleActive || ctx.runActive) return false;
  if (ctx.hiddenIds?.has(obj.id) || ctx.brokenIds?.has(obj.id)) return false;
  if (ctx.spellingActive && ctx.spellingRunnerId === obj.id) return false;
  if (ctx.isPlayMode && ctx.activeControlId === obj.id) return false;
  return obj.interaction === 'animal' || obj.interaction === 'character';
}

export function createLivingWanderState(
  idOrX: string | number,
  xOrZ: number,
  zOrSeed = 0,
  _assetId?: string,
  _interaction?: string,
  arenaHalf = 65,
  clockElapsed = 0,
  corridorOpts?: LivingCorridorOptions,
): LivingWanderState {
  const isStr = typeof idOrX === 'string';
  const x = isStr ? xOrZ : idOrX;
  const z = isStr ? zOrSeed : xOrZ;
  let seed = isStr ? 0 : zOrSeed;
  if (isStr) {
    for (let i = 0; i < idOrX.length; i++) seed = (seed * 31 + idOrX.charCodeAt(i)) % 997;
  }
  const ang = seed * 2.39996;
  const r = 8 + Math.abs(Math.sin(seed * 4.1)) * Math.min(20, arenaHalf * 0.35);
  let targetX = Math.max(-arenaHalf + 4, Math.min(arenaHalf - 4, x + Math.cos(ang) * r));
  let targetZ = Math.max(-arenaHalf + 4, Math.min(arenaHalf - 4, z + Math.sin(ang) * r));
  if (corridorOpts?.corridorLayout && isPointInSpellingCorridor(targetX, targetZ, corridorOpts.corridorLayout, corridorOpts.corridorMargin ?? 12)) {
    const safe = nudgeOutsideSpellingCorridor(targetX, targetZ, corridorOpts.corridorLayout, corridorOpts.corridorMargin ?? 12, arenaHalf, seed);
    targetX = safe.x;
    targetZ = safe.z;
  }
  const spd = 2.2 + Math.abs(Math.cos(seed * 1.9)) * 2.2;
  return {
    homeX: x,
    homeZ: z,
    targetX,
    targetZ,
    speed: spd,
    cruiseSpeed: spd,
    pauseRemaining: 0,
    retargetAt: clockElapsed + 4 + (seed % 5),
    phase: seed,
  };
}

export function nudgeOutsideSpellingCorridor(
  x: number,
  z: number,
  layoutOrHalfWidth: number | { corridorHalfWidth?: number } = 10,
  safeMargin = 4,
  arenaLimit = 90,
  seed = 0,
): { x: number; z: number } {
  const halfWidth: number =
    typeof layoutOrHalfWidth === 'number'
      ? layoutOrHalfWidth
      : (layoutOrHalfWidth?.corridorHalfWidth ?? 10.5);
  if (Math.abs(x) < halfWidth + safeMargin) {
    const sign = x !== 0 ? (x > 0 ? 1 : -1) : seed % 2 === 0 ? 1 : -1;
    const nx = Math.max(-arenaLimit, Math.min(arenaLimit, sign * (halfWidth + safeMargin)));
    return { x: nx, z };
  }
  return { x, z };
}

export function stepLivingCreatureWander(
  state: LivingWanderState,
  x: number,
  z: number,
  rotY: number,
  assetIdOrDt: string | number,
  interactionOrNowSec?: string | number,
  arenaHalf = 65,
  dtArg?: number,
  nowSecArg?: number,
  corridorOpts?: LivingCorridorOptions,
): { x: number; z: number; rotY: number; rotationY: number; speed: number; moving: boolean } {
  const isNewSig = typeof assetIdOrDt === 'string';
  const dt = isNewSig ? (dtArg ?? 0.016) : assetIdOrDt;
  const nowSec = isNewSig ? (nowSecArg ?? 0) : (typeof interactionOrNowSec === 'number' ? interactionOrNowSec : 0);

  state.phase += dt * 4.5;
  if (state.pauseRemaining > 0) {
    state.pauseRemaining = Math.max(0, state.pauseRemaining - dt);
    return { x, z, rotY, rotationY: rotY, speed: 0, moving: false };
  }
  const dx = state.targetX - x;
  const dz = state.targetZ - z;
  const dist = Math.hypot(dx, dz);
  if (dist < 1.8 || nowSec >= state.retargetAt) {
    const ang = Math.random() * Math.PI * 2;
    const rad = 8 + Math.random() * 18;
    const lim = Math.max(20, arenaHalf * 0.8);
    let tx = Math.max(-lim, Math.min(lim, state.homeX + Math.cos(ang) * rad));
    let tz = Math.max(-lim, Math.min(lim, state.homeZ + Math.sin(ang) * rad));
    if (corridorOpts?.corridorLayout && isPointInSpellingCorridor(tx, tz, corridorOpts.corridorLayout, corridorOpts.corridorMargin ?? 12)) {
      const safe = nudgeOutsideSpellingCorridor(tx, tz, corridorOpts.corridorLayout, corridorOpts.corridorMargin ?? 12, arenaHalf, Math.round(state.phase));
      tx = safe.x;
      tz = safe.z;
    }
    state.targetX = tx;
    state.targetZ = tz;
    state.retargetAt = nowSec + 5 + Math.random() * 6;
    state.pauseRemaining = 0.6 + Math.random() * 1.8;
    return { x, z, rotY, rotationY: rotY, speed: 0, moving: false };
  }
  const desired = Math.atan2(-dx, -dz);
  const delta = Math.atan2(Math.sin(desired - rotY), Math.cos(desired - rotY));
  const nextRotY = rotY + delta * Math.min(1, dt * 4.0);
  const stepDist = Math.min(dist, state.cruiseSpeed * dt);
  return {
    x: x + (dx / dist) * stepDist,
    z: z + (dz / dist) * stepDist,
    rotY: nextRotY,
    rotationY: nextRotY,
    speed: state.cruiseSpeed,
    moving: true,
  };
}
