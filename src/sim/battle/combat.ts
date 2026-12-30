import type { Vec3 } from '../types.ts';
import {
  BATTLE_BARREL_BLAST_RADIUS,
  BATTLE_BOSS_MAX_HP_SCALE,
  BATTLE_BOSS_SCALE,
  BATTLE_HERO_MAX_HP_SCALE,
} from './constants.ts';
import type { ArenaCoverPropSpec, WaveConfig } from './types.ts';

/** Apply HP damage to a battle combatant with KO detection and auto-respawn timer */
export function applyBattleDamage(
  prevHp: number,
  alreadyRespawning: boolean,
  rawDamage: number,
  nowSec: number,
  respawnDelaySec: number,
  isHero = false,
  hpScaleOverride?: number,
): { nextHp: number; justKo: boolean; respawnAt: number | null } {
  if (alreadyRespawning) {
    return { nextHp: 0, justKo: false, respawnAt: nowSec + respawnDelaySec };
  }
  const scale = hpScaleOverride ?? (isHero ? BATTLE_HERO_MAX_HP_SCALE : 1);
  const scaledDmg = rawDamage / Math.max(0.5, scale);
  const nextHp = Math.max(0, Math.min(1, prevHp - Math.max(0, scaledDmg)));
  if (nextHp <= 0.001) {
    return { nextHp: 0, justKo: true, respawnAt: nowSec + respawnDelaySec };
  }
  return { nextHp, justKo: false, respawnAt: null };
}

/** Escalating Wave config: Wave 1 (Rivals) -> Wave 2 (+ Gank & Monster) -> Wave 3 (Boss Monster) */
export function computeWaveConfig(waveNum: number): WaveConfig {
  const safeWave = Math.max(1, Math.floor(waveNum));
  const tier = ((safeWave - 1) % 3) + 1;
  const loopBonus = Math.floor((safeWave - 1) / 3);
  if (tier === 1) {
    return {
      wave: safeWave,
      rivals: Math.min(8, 4 + loopBonus),
      ganks: loopBonus > 0 ? Math.min(4, loopBonus) : 0,
      monsters: 0,
      spawnBoss: false,
      bossScale: BATTLE_BOSS_SCALE,
      bossHpScale: BATTLE_BOSS_MAX_HP_SCALE,
    };
  }
  if (tier === 2) {
    return {
      wave: safeWave,
      rivals: Math.min(6, 2 + loopBonus),
      ganks: Math.min(6, 4 + loopBonus),
      monsters: Math.min(3, 1 + loopBonus),
      spawnBoss: false,
      bossScale: BATTLE_BOSS_SCALE,
      bossHpScale: BATTLE_BOSS_MAX_HP_SCALE,
    };
  }
  return {
    wave: safeWave,
    rivals: Math.min(4, 1 + loopBonus),
    ganks: Math.min(4, 2 + loopBonus),
    monsters: 0,
    spawnBoss: true,
    bossScale: BATTLE_BOSS_SCALE + Math.min(0.4, loopBonus * 0.12),
    bossHpScale: BATTLE_BOSS_MAX_HP_SCALE + loopBonus * 1.4,
  };
}

/** Deterministic tactical cover barricades & explosive red barrels around the active battle zone */
export function computeArenaCoverLayout(
  anchor: { x: number; z: number },
  arenaLimit: number,
  seed = 1,
): ArenaCoverPropSpec[] {
  const safeLim = Math.max(28, arenaLimit - 8);
  const clamp = (v: number) => Math.max(-safeLim, Math.min(safeLim, v));
  const out: ArenaCoverPropSpec[] = [];
  const baseAngle = ((Math.sin(seed * 19.73) * 43758.5453) % 1) * Math.PI * 2;

  for (let i = 0; i < 4; i++) {
    const a = baseAngle + (i / 4) * Math.PI * 2;
    const r = 16 + (i % 2) * 8;
    out.push({
      kind: 'barrier',
      x: clamp(anchor.x + Math.cos(a) * r),
      z: clamp(anchor.z + Math.sin(a) * r),
      rotationY: -a + Math.PI / 2,
    });
  }

  for (let i = 0; i < 6; i++) {
    const a = baseAngle + 0.42 + (i / 6) * Math.PI * 2;
    const r = i % 2 === 0 ? 19 : 29;
    out.push({
      kind: 'barrel',
      x: clamp(anchor.x + Math.cos(a) * r),
      z: clamp(anchor.z + Math.sin(a) * r),
      rotationY: 0,
    });
  }
  return out;
}

/** Find nearby barrels/targets caught in an explosive barrel's chain-detonation radius */
export function findChainExplosionTargets<T extends { id: string; x: number; y: number; z: number }>(
  origin: Vec3,
  candidates: readonly T[],
  radius = BATTLE_BARREL_BLAST_RADIUS,
  excludeId?: string,
): T[] {
  const r2 = radius * radius;
  return candidates.filter((c) => {
    if (excludeId && c.id === excludeId) return false;
    const dx = c.x - origin.x;
    const dy = c.y - origin.y;
    const dz = c.z - origin.z;
    return dx * dx + dy * dy + dz * dz <= r2;
  });
}

/** One physics step for a flying/tumbling KO ragdoll body with bounce damping */
export function stepRagdollBody(
  pos: Vec3,
  vel: Vec3,
  rot: Vec3,
  angVel: Vec3,
  groundY: number,
  dt: number,
): { pos: Vec3; vel: Vec3; rot: Vec3 } {
  const safeDt = Math.min(0.05, Math.max(0, dt));
  const nextVel: Vec3 = {
    x: vel.x * Math.max(0, 1 - safeDt * 0.65),
    y: vel.y - 26 * safeDt,
    z: vel.z * Math.max(0, 1 - safeDt * 0.65),
  };
  let ny = pos.y + nextVel.y * safeDt;
  if (ny < groundY) {
    ny = groundY;
    if (nextVel.y < -2.2) {
      nextVel.y = -nextVel.y * 0.36;
      nextVel.x *= 0.68;
      nextVel.z *= 0.68;
    } else {
      nextVel.y = 0;
    }
  }
  return {
    pos: {
      x: pos.x + nextVel.x * safeDt,
      y: ny,
      z: pos.z + nextVel.z * safeDt,
    },
    vel: nextVel,
    rot: {
      x: rot.x + angVel.x * safeDt,
      y: rot.y + angVel.y * safeDt,
      z: rot.z + angVel.z * safeDt,
    },
  };
}

/** Triggers once when a Boss or Monster Raksasa drops to <= 50% HP in battle. */
export function shouldBossSummonMinions(
  hp: number,
  alreadySummoned: boolean,
  isBossOrMonster: boolean,
): boolean {
  return isBossOrMonster && !alreadySummoned && hp > 0 && hp <= 0.5;
}
