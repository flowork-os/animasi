import type { Vec3 } from './types.ts';

export type BattleV4EvolutionLevel = 1 | 2 | 3 | 4;

export interface WeaponEvolutionTier {
  level: BattleV4EvolutionLevel;
  label: string;
  minKills: number;
  damageMult: number;
  cooldownMult: number;
  burstCount: 1 | 2 | 3;
  auraColor: string;
  ringScale: number;
}

export const WEAPON_EVOLUTION_TIERS: readonly WeaponEvolutionTier[] = [
  {
    level: 1,
    label: 'ROOKIE',
    minKills: 0,
    damageMult: 1.0,
    cooldownMult: 1.0,
    burstCount: 1,
    auraColor: '#22d3ee',
    ringScale: 1.0,
  },
  {
    level: 2,
    label: 'STRIKER',
    minKills: 3,
    damageMult: 1.2,
    cooldownMult: 0.86,
    burstCount: 1,
    auraColor: '#facc15',
    ringScale: 1.18,
  },
  {
    level: 3,
    label: 'VANGUARD',
    minKills: 7,
    damageMult: 1.4,
    cooldownMult: 0.74,
    burstCount: 2,
    auraColor: '#f97316',
    ringScale: 1.36,
  },
  {
    level: 4,
    label: 'APEX',
    minKills: 12,
    damageMult: 1.65,
    cooldownMult: 0.62,
    burstCount: 3,
    auraColor: '#f43f5e',
    ringScale: 1.55,
  },
];

export const COMBO_DECAY_SEC = 7.5;

export interface HeroEvolutionState {
  kills: number;
  comboCount: number;
  comboTimerSec: number;
  score: number;
  multiplier: number;
  level: BattleV4EvolutionLevel;
  tierLabel: string;
  damageMult: number;
  cooldownMult: number;
  burstCount: 1 | 2 | 3;
  auraColor: string;
  progressPct: number; // 0..100 toward next evolution tier
}

export function getEvolutionTierForKills(kills: number): WeaponEvolutionTier {
  const safeKills = Math.max(0, Math.floor(kills));
  let chosen = WEAPON_EVOLUTION_TIERS[0];
  for (const tier of WEAPON_EVOLUTION_TIERS) {
    if (safeKills >= tier.minKills) chosen = tier;
  }
  return chosen;
}

export function getEvolutionProgressPct(kills: number): number {
  const safeKills = Math.max(0, Math.floor(kills));
  const cur = getEvolutionTierForKills(safeKills);
  const next = WEAPON_EVOLUTION_TIERS.find((t) => t.level === cur.level + 1);
  if (!next) return 100;
  const span = Math.max(1, next.minKills - cur.minKills);
  return Math.max(0, Math.min(100, Math.round(((safeKills - cur.minKills) / span) * 100)));
}

export function computeComboMultiplier(comboCount: number): number {
  const c = Math.max(0, Math.floor(comboCount));
  if (c >= 10) return 5;
  if (c >= 7) return 4;
  if (c >= 4) return 3;
  if (c >= 2) return 2;
  return 1;
}

export function createHeroEvolutionState(): HeroEvolutionState {
  const base = WEAPON_EVOLUTION_TIERS[0];
  return {
    kills: 0,
    comboCount: 0,
    comboTimerSec: 0,
    score: 0,
    multiplier: 1,
    level: base.level,
    tierLabel: base.label,
    damageMult: base.damageMult,
    cooldownMult: base.cooldownMult,
    burstCount: base.burstCount,
    auraColor: base.auraColor,
    progressPct: 0,
  };
}

export type KoScoreKind = 'rival' | 'gank' | 'monster' | 'boss' | 'zone' | 'cover';

export function getKoBasePoints(kind: KoScoreKind): number {
  switch (kind) {
    case 'boss':
      return 500;
    case 'monster':
      return 200;
    case 'gank':
      return 150;
    case 'zone':
      return 300;
    case 'cover':
      return 50;
    default:
      return 100;
  }
}

export function registerHeroKillEvolution(
  state: HeroEvolutionState,
  kind: KoScoreKind,
): { next: HeroEvolutionState; pointsEarned: number; justEvolved: boolean; newTier: WeaponEvolutionTier } {
  const isCombatKill = kind !== 'zone' && kind !== 'cover';
  const nextKills = state.kills + (isCombatKill ? 1 : 0);
  const nextCombo = isCombatKill ? state.comboCount + 1 : state.comboCount;
  const nextTimer = isCombatKill ? COMBO_DECAY_SEC : state.comboTimerSec;
  const nextMult = computeComboMultiplier(nextCombo);
  const pointsEarned = getKoBasePoints(kind) * nextMult;
  const tier = getEvolutionTierForKills(nextKills);
  const justEvolved = tier.level > state.level;

  return {
    next: {
      kills: nextKills,
      comboCount: nextCombo,
      comboTimerSec: nextTimer,
      score: state.score + pointsEarned,
      multiplier: nextMult,
      level: tier.level,
      tierLabel: tier.label,
      damageMult: tier.damageMult,
      cooldownMult: tier.cooldownMult,
      burstCount: tier.burstCount,
      auraColor: tier.auraColor,
      progressPct: getEvolutionProgressPct(nextKills),
    },
    pointsEarned,
    justEvolved,
    newTier: tier,
  };
}

export function stepHeroEvolution(state: HeroEvolutionState, dt: number): HeroEvolutionState {
  if (state.comboTimerSec <= 0) return state;
  const safeDt = Math.max(0, dt);
  const remaining = Math.max(0, state.comboTimerSec - safeDt);
  if (remaining > 0) {
    return { ...state, comboTimerSec: remaining };
  }
  return {
    ...state,
    comboCount: 0,
    comboTimerSec: 0,
    multiplier: 1,
  };
}

/* ===========================
 * BOSS TELEGRAPH ATTACKS
 * =========================== */

export type BossTelegraphKind = 'ground_slam' | 'sweep_lane';

export interface BossTelegraphAttack {
  id: string;
  kind: BossTelegraphKind;
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  radius: number; // for ground_slam
  length: number; // for sweep_lane
  width: number; // for sweep_lane
  startAt: number;
  windupSec: number;
  damage: number;
  detonated: boolean;
}

export function createBossTelegraphAttack(
  bossPos: Vec3,
  targetPos: Vec3,
  nowSec: number,
  seed = 1,
  kindOverride?: BossTelegraphKind,
): BossTelegraphAttack {
  const pickLane = kindOverride ? kindOverride === 'sweep_lane' : Math.sin(seed * 12.9898) >= 0;
  const dx = targetPos.x - bossPos.x;
  const dz = targetPos.z - bossPos.z;
  const len = Math.hypot(dx, dz) || 1;
  const dirX = dx / len;
  const dirZ = dz / len;

  if (pickLane) {
    return {
      id: `tele_${Math.round(nowSec * 100)}_${Math.abs(Math.round(seed * 10))}`,
      kind: 'sweep_lane',
      x: bossPos.x,
      z: bossPos.z,
      dirX,
      dirZ,
      radius: 0,
      length: 34,
      width: 6.2,
      startAt: nowSec,
      windupSec: 1.55,
      damage: 0.42,
      detonated: false,
    };
  }
  return {
    id: `tele_${Math.round(nowSec * 100)}_${Math.abs(Math.round(seed * 10))}`,
    kind: 'ground_slam',
    x: targetPos.x,
    z: targetPos.z,
    dirX,
    dirZ,
    radius: 11.5,
    length: 0,
    width: 0,
    startAt: nowSec,
    windupSec: 1.65,
    damage: 0.48,
    detonated: false,
  };
}

export function stepBossTelegraph(
  attack: BossTelegraphAttack,
  nowSec: number,
): { progress: number; phase: 'warning' | 'detonate' | 'done' } {
  const elapsed = Math.max(0, nowSec - attack.startAt);
  const progress = Math.max(0, Math.min(1, elapsed / Math.max(0.2, attack.windupSec)));
  if (attack.detonated) {
    return { progress: 1, phase: 'done' };
  }
  if (progress >= 1) {
    return { progress: 1, phase: 'detonate' };
  }
  return { progress, phase: 'warning' };
}

export function isPointInTelegraph(pt: Vec3, attack: BossTelegraphAttack): boolean {
  if (attack.kind === 'ground_slam') {
    return Math.hypot(pt.x - attack.x, pt.z - attack.z) <= attack.radius;
  }
  const rx = pt.x - attack.x;
  const rz = pt.z - attack.z;
  const along = rx * attack.dirX + rz * attack.dirZ;
  if (along < 0 || along > attack.length) return false;
  const perp = Math.abs(-rx * attack.dirZ + rz * attack.dirX);
  return perp <= attack.width * 0.5;
}

/* ===========================
 * DESTRUCTIBLE COVER BARRICADES
 * =========================== */

export type CoverDamageStage = 'intact' | 'cracked' | 'critical' | 'destroyed';

export interface DestructibleCoverState {
  hp: number;
  maxHp: number;
  stage: CoverDamageStage;
}

export function createCoverState(maxHp = 100): DestructibleCoverState {
  const safeMax = Math.max(10, maxHp);
  return { hp: safeMax, maxHp: safeMax, stage: 'intact' };
}

export function getCoverStage(hp: number, maxHp: number): CoverDamageStage {
  if (hp <= 0) return 'destroyed';
  const ratio = hp / Math.max(1, maxHp);
  if (ratio <= 0.35) return 'critical';
  if (ratio <= 0.72) return 'cracked';
  return 'intact';
}

export function getCoverColorForStage(stage: CoverDamageStage): string {
  switch (stage) {
    case 'critical':
      return '#ef4444';
    case 'cracked':
      return '#f59e0b';
    case 'destroyed':
      return '#1e293b';
    default:
      return '#94a3b8';
  }
}

export function applyCoverDamage(
  state: DestructibleCoverState,
  damage: number,
): { next: DestructibleCoverState; justDestroyed: boolean; stageChanged: boolean } {
  if (state.stage === 'destroyed') {
    return { next: state, justDestroyed: false, stageChanged: false };
  }
  const nextHp = Math.max(0, state.hp - Math.max(0, damage));
  const nextStage = getCoverStage(nextHp, state.maxHp);
  return {
    next: { hp: nextHp, maxHp: state.maxHp, stage: nextStage },
    justDestroyed: nextStage === 'destroyed',
    stageChanged: nextStage !== state.stage,
  };
}

/* ===========================
 * DEMOLITION DERBY MODE
 * =========================== */

export function computeDerbyRingRadius(
  elapsedSec: number,
  initialRadius = 64,
  minRadius = 22,
  shrinkDurationSec = 42,
): number {
  const safeElapsed = Math.max(0, elapsedSec);
  const t = Math.max(0, Math.min(1, safeElapsed / Math.max(1, shrinkDurationSec)));
  const eased = t * t * (3 - 2 * t); // smoothstep shrink
  return Number((initialRadius + (minRadius - initialRadius) * eased).toFixed(2));
}

export function isOutsideDerbyRing(
  pos: { x: number; z: number },
  anchor: { x: number; z: number },
  ringRadius: number,
): boolean {
  return Math.hypot(pos.x - anchor.x, pos.z - anchor.z) > ringRadius;
}

export function computeDerbyRamImpact(
  aPos: { x: number; z: number },
  bPos: { x: number; z: number },
  aSpeed: number,
  bSpeed: number,
): { hit: boolean; nx: number; nz: number; damageToA: number; damageToB: number; knockback: number } {
  const dx = bPos.x - aPos.x;
  const dz = bPos.z - aPos.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 4.2 || dist < 0.001) {
    return { hit: false, nx: 0, nz: 0, damageToA: 0, damageToB: 0, knockback: 0 };
  }
  const nx = dx / dist;
  const nz = dz / dist;
  const combined = Math.max(0, aSpeed) + Math.max(0, bSpeed);
  if (combined < 5) {
    return { hit: false, nx, nz, damageToA: 0, damageToB: 0, knockback: 0 };
  }
  const aAdvantage = Math.max(0.25, aSpeed / Math.max(1, combined));
  const bAdvantage = Math.max(0.25, bSpeed / Math.max(1, combined));
  const baseDmg = Math.min(0.45, combined * 0.012);
  return {
    hit: true,
    nx,
    nz,
    damageToA: Number((baseDmg * bAdvantage).toFixed(3)),
    damageToB: Number((baseDmg * aAdvantage).toFixed(3)),
    knockback: Math.min(24, 9 + combined * 0.45),
  };
}

/* ===========================
 * CAPTURE ZONE (KING OF THE HILL)
 * =========================== */

export type KothZoneStatus = 'idle' | 'capturing' | 'contested' | 'captured';

export interface KothZoneState {
  x: number;
  z: number;
  radius: number;
  progressPct: number; // 0..100
  status: KothZoneStatus;
  capturesCount: number;
  zoneIndex: number;
}

export function createKothZoneState(x: number, z: number, radius = 13): KothZoneState {
  return {
    x,
    z,
    radius,
    progressPct: 0,
    status: 'idle',
    capturesCount: 0,
    zoneIndex: 0,
  };
}

export function pickNextKothAnchor(
  arenaLimit: number,
  seed: number,
  prevIndex: number,
): { x: number; z: number; zoneIndex: number } {
  const lim = Math.max(24, arenaLimit * 0.56);
  const spots = [
    { x: 0, z: 0 },
    { x: -lim, z: -lim * 0.65 },
    { x: lim, z: -lim * 0.65 },
    { x: lim, z: lim * 0.65 },
    { x: -lim, z: lim * 0.65 },
    { x: 0, z: -lim * 0.8 },
    { x: 0, z: lim * 0.8 },
  ];
  const shift = 1 + (Math.abs(Math.floor(Math.sin(seed * 27.13) * 1000)) % (spots.length - 1));
  const nextIdx = (prevIndex + shift) % spots.length;
  return { x: spots[nextIdx].x, z: spots[nextIdx].z, zoneIndex: nextIdx };
}

export function stepKothZone(
  state: KothZoneState,
  heroPos: { x: number; z: number } | null,
  enemyPositions: readonly { x: number; z: number }[],
  dt: number,
): { next: KothZoneState; justCaptured: boolean } {
  if (state.status === 'captured') {
    return { next: state, justCaptured: false };
  }
  const safeDt = Math.max(0, Math.min(0.25, dt));
  const heroInside = heroPos ? Math.hypot(heroPos.x - state.x, heroPos.z - state.z) <= state.radius : false;
  const enemyInside = enemyPositions.some((e) => Math.hypot(e.x - state.x, e.z - state.z) <= state.radius);

  let nextProgress = state.progressPct;
  let status: KothZoneStatus = 'idle';

  if (heroInside && enemyInside) {
    status = 'contested';
  } else if (heroInside) {
    status = 'capturing';
    nextProgress = Math.min(100, nextProgress + safeDt * 24);
  } else {
    status = 'idle';
    nextProgress = Math.max(0, nextProgress - safeDt * 6);
  }

  if (nextProgress >= 100) {
    return {
      next: {
        ...state,
        progressPct: 100,
        status: 'captured',
        capturesCount: state.capturesCount + 1,
      },
      justCaptured: true,
    };
  }

  return {
    next: {
      ...state,
      progressPct: Math.round(nextProgress * 10) / 10,
      status,
    },
    justCaptured: false,
  };
}
