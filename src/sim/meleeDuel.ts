export interface ParryCheckInput {
  posA: { x: number; z: number };
  posB: { x: number; z: number };
  isSwingingA: boolean;
  isSwingingB: boolean;
  nowSec: number;
  lastParryAtSec: number;
  cooldownSec?: number;
  range?: number;
}

export interface ParryCheckResult {
  triggered: boolean;
  midpoint: { x: number; z: number };
  slowMoDurationSec: number;
  knockbackDist: number;
}

/**
 * Pure check determining whether two close-range melee combatants trigger a dramatic
 * sword/hammer PARRY clash with spark burst, thin slow-mo, and mutual knockback.
 */
export function checkMeleeParryClash(input: ParryCheckInput): ParryCheckResult {
  const cooldown = input.cooldownSec ?? 1.8;
  const maxRange = input.range ?? 6.2;
  const dx = input.posB.x - input.posA.x;
  const dz = input.posB.z - input.posA.z;
  const dist = Math.hypot(dx, dz);
  const midpoint = {
    x: (input.posA.x + input.posB.x) * 0.5,
    z: (input.posA.z + input.posB.z) * 0.5,
  };
  if (
    !input.isSwingingA ||
    !input.isSwingingB ||
    dist > maxRange ||
    input.nowSec - input.lastParryAtSec < cooldown
  ) {
    return { triggered: false, midpoint, slowMoDurationSec: 0, knockbackDist: 0 };
  }
  return {
    triggered: true,
    midpoint,
    slowMoDurationSec: 0.28,
    knockbackDist: 2.8,
  };
}

/**
 * Computes roof auto-turret aim yaw (radians, matching vehicle -Z forward convention)
 * toward the nearest target in range.
 */
export function computeRoofTurretYaw(
  origin: { x: number; z: number },
  target: { x: number; z: number },
): number {
  const dx = target.x - origin.x;
  const dz = target.z - origin.z;
  return Math.atan2(-dx, -dz);
}

/**
 * Computes extra ramming damage multiplier based on relative speed and vehicle mass class.
 */
export function computeRammingDamageBonus(
  relativeSpeed: number,
  isHeavyVehicle: boolean,
): number {
  const base = Math.max(0, relativeSpeed - 5) * 0.012;
  const mult = isHeavyVehicle ? 1.55 : 1.0;
  return Math.min(0.45, Math.round(base * mult * 1000) / 1000);
}
