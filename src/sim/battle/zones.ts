import type { Vec3 } from '../types.ts';
import type { WeaponArchetype } from '../weapons.ts';
import { BATTLE_ZONES, RIVAL_ROBLOX_COLORS, RIVAL_ROBLOX_WEAPONS } from './constants.ts';
import type { BattleZoneDef, BattleZoneId, ConcreteBattleZoneId } from './types.ts';

export function computeBattleArenaLimit(terrainSize: number, wideSpread = true): number {
  const halfSafe = Math.max(48, terrainSize / 2 - 14);
  return wideSpread ? halfSafe : Math.min(62, halfSafe);
}

/** Resolve a requested battle zone, avoiding repeating the previous zone when set to 'random' */
export function resolveBattleZone(
  requested: BattleZoneId,
  excludeZoneId?: ConcreteBattleZoneId | null,
  seed?: number,
): BattleZoneDef {
  if (requested !== 'random') {
    return BATTLE_ZONES.find((z) => z.id === requested) ?? BATTLE_ZONES[0];
  }
  const pool = excludeZoneId ? BATTLE_ZONES.filter((z) => z.id !== excludeZoneId) : BATTLE_ZONES;
  const r =
    seed !== undefined
      ? Math.abs(Math.sin(seed * 91.3458) * 47453.5453) % 1
      : Math.random();
  return pool[Math.floor(r * pool.length) % pool.length];
}

/** Compute world-space (x, z) anchor for a chosen battle zone with optional subtle variation */
export function computeBattleZoneAnchor(
  zoneId: ConcreteBattleZoneId,
  arenaLimit: number,
  jitterSeed?: number,
): { x: number; z: number } {
  const def = BATTLE_ZONES.find((z) => z.id === zoneId) ?? BATTLE_ZONES[0];
  const safeLim = Math.max(30, arenaLimit - 12);
  let jx = 0;
  let jz = 0;
  if (jitterSeed !== undefined) {
    const r1 = (Math.sin(jitterSeed * 12.9898) * 43758.5453) % 1;
    const r2 = (Math.sin((jitterSeed + 7.3) * 78.233) * 43758.5453) % 1;
    jx = ((r1 < 0 ? r1 + 1 : r1) - 0.5) * safeLim * 0.16;
    jz = ((r2 < 0 ? r2 + 1 : r2) - 0.5) * safeLim * 0.16;
  }
  return {
    x: Math.max(-safeLim, Math.min(safeLim, def.nx * arenaLimit + jx)),
    z: Math.max(-safeLim, Math.min(safeLim, def.nz * arenaLimit + jz)),
  };
}

export function hashBattleId(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/** Deterministic varied weapon choice for rival Roblox NPCs so mutual firefights feel lively */
export function pickRivalWeaponId(agentId: string): WeaponArchetype {
  return RIVAL_ROBLOX_WEAPONS[hashBattleId(agentId) % RIVAL_ROBLOX_WEAPONS.length];
}

export function pickRandomPatrolPoint(seed: number, arenaLimit: number): { x: number; z: number } {
  const safeLim = Math.max(24, arenaLimit);
  const angle = Math.sin(seed * 12.9898) * 43758.5453;
  const fracA = angle - Math.floor(angle);
  const radHash = Math.sin((seed + 17.3) * 78.233) * 43758.5453;
  const fracR = radHash - Math.floor(radHash);
  const theta = fracA * Math.PI * 2;
  const r = safeLim * (0.2 + fracR * 0.72);
  return {
    x: Math.cos(theta) * r,
    z: Math.sin(theta) * r,
  };
}

/**
 * Spread spawned fighters (Rival Roblox, Monster, Gank Motor) widely across the entire map!
 * Avoids clustering near the hero or spawning on top of existing positions.
 */
export function computeBattleSpawnPositions(
  heroPos: Vec3,
  count: number,
  arenaLimit: number,
  opts?: {
    palette?: readonly string[];
    angleOffset?: number;
    minRadiusRatio?: number;
    maxRadiusRatio?: number;
    minSeparation?: number;
    existingPoints?: ReadonlyArray<{ x: number; z: number }>;
    centerOverride?: { x: number; z: number };
  },
): Array<{ x: number; z: number; color: string }> {
  const safeCount = Math.max(0, Math.min(16, count));
  const safeLim = Math.max(30, arenaLimit - 6);
  const palette = opts?.palette ?? RIVAL_ROBLOX_COLORS;
  const angleOffset = opts?.angleOffset ?? 0.55;
  const minR = safeLim * (opts?.minRadiusRatio ?? (opts?.centerOverride ? 0.18 : 0.34));
  const maxR = safeLim * (opts?.maxRadiusRatio ?? (opts?.centerOverride ? 0.58 : 0.86));
  const minSep = opts?.minSeparation ?? Math.max(18, safeLim * 0.19);
  const taken: Array<{ x: number; z: number }> = [
    { x: heroPos.x, z: heroPos.z },
    ...(opts?.existingPoints ?? []),
  ];

  const anchorX = opts?.centerOverride ? opts.centerOverride.x : safeLim >= 70 ? 0 : heroPos.x;
  const anchorZ = opts?.centerOverride ? opts.centerOverride.z : safeLim >= 70 ? 0 : heroPos.z;

  const out: Array<{ x: number; z: number; color: string }> = [];
  const goldenAngle = 2.399963229728653;

  for (let i = 0; i < safeCount; i++) {
    let chosenX = 0;
    let chosenZ = 0;
    let placed = false;

    for (let attempt = 0; attempt < 18; attempt++) {
      const idx = i + attempt * 0.37;
      const theta = angleOffset + idx * goldenAngle + (i / Math.max(1, safeCount)) * Math.PI * 1.1;
      const ringFrac = ((i * 0.6180339 + attempt * 0.29) % 1 + 1) % 1;
      const r = minR + ringFrac * Math.max(12, maxR - minR);
      const rx = Math.max(-safeLim, Math.min(safeLim, anchorX + Math.cos(theta) * r));
      const rz = Math.max(-safeLim, Math.min(safeLim, anchorZ + Math.sin(theta) * r));
      const requiredSep = attempt < 8 ? minSep : minSep * 0.55;
      if (taken.every((p) => Math.hypot(p.x - rx, p.z - rz) >= requiredSep) || attempt === 17) {
        chosenX = rx;
        chosenZ = rz;
        placed = true;
        break;
      }
    }

    if (placed) {
      taken.push({ x: chosenX, z: chosenZ });
      out.push({ x: chosenX, z: chosenZ, color: palette[i % palette.length] });
    }
  }
  return out;
}
