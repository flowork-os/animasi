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
  { level: 1, label: 'ROOKIE', minKills: 0, damageMult: 1.0, cooldownMult: 1.0, burstCount: 1, auraColor: '#22d3ee', ringScale: 1.0 },
  { level: 2, label: 'STRIKER', minKills: 3, damageMult: 1.2, cooldownMult: 0.86, burstCount: 1, auraColor: '#facc15', ringScale: 1.18 },
  { level: 3, label: 'VANGUARD', minKills: 7, damageMult: 1.4, cooldownMult: 0.74, burstCount: 2, auraColor: '#f97316', ringScale: 1.36 },
  { level: 4, label: 'APEX', minKills: 12, damageMult: 1.65, cooldownMult: 0.62, burstCount: 3, auraColor: '#f43f5e', ringScale: 1.55 },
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
  progressPct: number;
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
    case 'boss': return 500;
    case 'monster': return 200;
    case 'gank': return 150;
    case 'zone': return 300;
    case 'cover': return 50;
    default: return 100;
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
  if (remaining > 0) return { ...state, comboTimerSec: remaining };
  return { ...state, comboCount: 0, comboTimerSec: 0, multiplier: 1 };
}
