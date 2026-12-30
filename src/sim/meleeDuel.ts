export interface MeleeParryResult {
  triggered: boolean;
  midpoint: { x: number; z: number };
  slowMoDurationSec: number;
  knockbackDist: number;
}

export function checkMeleeParryClash(input: {
  posA: { x: number; z: number };
  posB: { x: number; z: number };
  isSwingingA: boolean;
  isSwingingB: boolean;
  nowSec: number;
  lastParryAtSec: number;
  clashRadius?: number;
  cooldownSec?: number;
}): MeleeParryResult {
  const cooldown = input.cooldownSec ?? 1.8;
  const radius = input.clashRadius ?? 4.8;
  const mid = { x: (input.posA.x + input.posB.x) * 0.5, z: (input.posA.z + input.posB.z) * 0.5 };
  if (!input.isSwingingA || !input.isSwingingB) {
    return { triggered: false, midpoint: mid, slowMoDurationSec: 0, knockbackDist: 0 };
  }
  if (input.nowSec - input.lastParryAtSec < cooldown) {
    return { triggered: false, midpoint: mid, slowMoDurationSec: 0, knockbackDist: 0 };
  }
  const dist = Math.hypot(input.posA.x - input.posB.x, input.posA.z - input.posB.z);
  return {
    triggered: dist <= radius,
    midpoint: mid,
    slowMoDurationSec: 0.45,
    knockbackDist: 2.2,
  };
}

export function computeRammingDamageBonus(relSpeed: number, massRatioOrHeavy: number | boolean = 1): number {
  const spd = Math.max(0, relSpeed);
  if (spd < 5) return 0;
  const massRatio = typeof massRatioOrHeavy === 'boolean' ? (massRatioOrHeavy ? 1.6 : 1.0) : massRatioOrHeavy;
  return Math.min(0.65, ((spd - 5) / 28) * Math.max(0.5, Math.min(2.0, massRatio)));
}
