export function checkMeleeParryClash(
  ax: number,
  az: number,
  aAttacking: boolean,
  bx: number,
  bz: number,
  bAttacking: boolean,
  clashRadius = 4.2,
): boolean {
  if (!aAttacking || !bAttacking) return false;
  return Math.hypot(ax - bx, az - bz) <= clashRadius;
}

export function computeRammingDamageBonus(relSpeed: number, massRatio = 1): number {
  const spd = Math.max(0, relSpeed);
  if (spd < 5) return 0;
  return Math.min(0.65, ((spd - 5) / 28) * Math.max(0.5, Math.min(2.0, massRatio)));
}
