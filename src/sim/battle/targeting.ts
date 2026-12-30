import type { Vec3 } from '../types.ts';
import { isNaturalNightHeroAsset } from './predicates.ts';
import type {
  BattleCameraPreset,
  BattleMode,
  BattleSettings,
  BattleTargetCandidate,
} from './types.ts';
import { hashBattleId } from './zones.ts';

function isHeroLikeCandidate(c: BattleTargetCandidate): boolean {
  return (
    c.assetId === 'roblox_avatar' ||
    c.assetId === 'ninja_unit' ||
    c.assetId === 'robot_unit' ||
    c.assetId === 'citizen' ||
    c.assetId === 'satria_bintang' ||
    isNaturalNightHeroAsset(c)
  );
}

/**
 * Pick a combat target for a Roblox fighter, Monster Titan, or Motor Gank rider.
 * Supports wide-map hunting across long distances!
 */
export function pickBattleTarget(
  self: BattleTargetCandidate,
  candidates: readonly BattleTargetCandidate[],
  settings: BattleSettings,
  seed: number,
  currentTargetId: string | null = null,
  arenaLimit = 106,
  preferNearest = false,
): BattleTargetCandidate | null {
  const mode: BattleMode = settings.battleMode ?? 'ffa';
  const selfTeam = self.isMainHero ? 'hero' : (self.battleTeam ?? (mode === 'team' ? 'enemy' : undefined));

  const pool = candidates.filter((c) => {
    if (c.id === self.id || !c.alive) return false;
    const isRoblox = isHeroLikeCandidate(c);
    const isMonster = c.assetId === 'monster_titan';
    const isGank = c.assetId === 'gank_motor';
    const isVeh = (c.interaction === 'vehicle' || c.interaction === 'aircraft') && !isGank;

    if (mode === 'team') {
      const cTeam = c.isMainHero ? 'hero' : c.battleTeam;
      if (selfTeam && cTeam && selfTeam === cTeam) return false;
      if (selfTeam === 'hero') {
        return isMonster || isGank || (isRoblox && cTeam !== 'hero') || (isVeh && settings.targetCars);
      }
      if (!settings.mutualFire) return false;
      return cTeam === 'hero' || (isVeh && settings.targetCars);
    }

    if (mode === 'chase') {
      if (self.isMainHero) return isMonster || isGank || isRoblox || c.battleTeam === 'enemy';
      return settings.mutualFire && c.isMainHero;
    }

    if (mode === 'boss') {
      if (self.isMainHero) {
        return Boolean(
          c.isBoss ||
            (isMonster && settings.targetMonsters) ||
            (isGank && settings.targetGanks) ||
            (isRoblox && settings.targetRoblox) ||
            (isVeh && settings.targetCars),
        );
      }
      if (!settings.mutualFire) return false;
      return c.isMainHero || (isVeh && settings.targetCars);
    }

    if (!self.isMainHero) {
      if (!settings.mutualFire) return false;
      return (
        isRoblox ||
        (isMonster && settings.targetMonsters) ||
        (isGank && settings.targetGanks) ||
        (isVeh && settings.targetCars)
      );
    }

    return (
      (isRoblox && settings.targetRoblox) ||
      (isMonster && settings.targetMonsters) ||
      (isGank && settings.targetGanks) ||
      (isVeh && settings.targetCars)
    );
  });

  if (pool.length === 0) return null;

  if (mode === 'boss' && self.isMainHero) {
    const boss = pool.find((c) => c.isBoss);
    if (boss) return boss;
  }

  const lockRange = preferNearest ? Math.max(180, arenaLimit * 1.9) : Math.max(58, arenaLimit * 0.92);
  if (currentTargetId) {
    const existing = pool.find((c) => c.id === currentTargetId);
    if (existing && Math.hypot(existing.x - self.x, existing.z - self.z) < lockRange) return existing;
  }

  if (preferNearest) {
    let closest = pool[0];
    let closestDist = Infinity;
    for (let i = 0; i < pool.length; i++) {
      const d = Math.hypot(pool[i].x - self.x, pool[i].z - self.z);
      if (d < closestDist) {
        closestDist = d;
        closest = pool[i];
      }
    }
    return closest;
  }

  let best: BattleTargetCandidate = pool[0];
  let bestScore = -Infinity;
  const maxDistScale = Math.max(70, arenaLimit * 1.45);
  for (let i = 0; i < pool.length; i++) {
    const c = pool[i];
    const dist = Math.hypot(c.x - self.x, c.z - self.z);
    const pseudoRand = Math.sin((seed + i * 7.13 + hashBattleId(c.id)) * 1.618) * 0.5 + 0.5;
    let priorityBonus = 7;
    if (c.isBoss) priorityBonus = 28;
    else if (!self.isMainHero && c.isMainHero) priorityBonus = mode === 'team' ? 18 : 6;
    else if (c.assetId === 'monster_titan' && self.assetId !== 'monster_titan') priorityBonus = 13;
    else if (c.assetId === 'gank_motor' && self.assetId !== 'gank_motor') priorityBonus = 12;
    else if (isHeroLikeCandidate(c)) priorityBonus = 11;

    const score = Math.max(0, maxDistScale - dist) * 0.34 + priorityBonus + pseudoRand * 64;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}

/** Single shared aim height so sniper camera, laser sight, and shot ray always converge dead-center */
export function computeSniperAimPoint(targetPos: Vec3, isMonster: boolean): Vec3 {
  return { x: targetPos.x, y: targetPos.y + (isMonster ? 2.5 : 1.35), z: targetPos.z };
}

/** Exact 9:16 Shorts camera focus solver keeping the hero dead-center in the vertical crop. */
export function computeShortsFocusCamera(
  heroPos: Vec3,
  heroYaw: number,
  preset: BattleCameraPreset,
  mapSize: number,
  azimuthRad: number,
): { camPos: Vec3; lookAt: Vec3; fov: number } {
  const safeMap = Math.max(180, mapSize);
  const lookAt: Vec3 = { x: heroPos.x, y: heroPos.y + (preset === 'top' ? 0.5 : 1.9), z: heroPos.z };
  if (preset === 'top') {
    return {
      camPos: { x: heroPos.x, y: Math.max(92, safeMap * 0.42), z: heroPos.z + Math.max(14, safeMap * 0.06) },
      lookAt,
      fov: 54,
    };
  }
  if (preset === 'follow') {
    const fwdX = -Math.sin(heroYaw);
    const fwdZ = -Math.cos(heroYaw);
    return {
      camPos: { x: heroPos.x - fwdX * 11.5, y: heroPos.y + 4.4, z: heroPos.z - fwdZ * 11.5 },
      lookAt,
      fov: 48,
    };
  }
  const wideDist = Math.max(24, safeMap * 0.12);
  const wideH = Math.max(15, safeMap * 0.075);
  return {
    camPos: {
      x: heroPos.x + Math.sin(azimuthRad) * wideDist,
      y: Math.max(wideH, heroPos.y + wideH * 0.8),
      z: heroPos.z + Math.cos(azimuthRad) * wideDist,
    },
    lookAt,
    fov: 54,
  };
}
