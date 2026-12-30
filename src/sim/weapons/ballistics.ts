import type { WeaponSpec } from './types.ts';

export function canFireWeapon(lastFiredAtSec: number, nowSec: number, spec: WeaponSpec, rateMult = 1): boolean {
  const cd = Math.max(0.08, spec.cooldownSec / Math.max(0.2, rateMult));
  return nowSec - lastFiredAtSec >= cd;
}

export function getWeaponCooldownRatio(lastFiredAtSec: number, nowSec: number, spec: WeaponSpec, rateMult = 1): number {
  const cd = Math.max(0.08, spec.cooldownSec / Math.max(0.2, rateMult));
  return Math.max(0, Math.min(1, (nowSec - lastFiredAtSec) / cd));
}

export function computeWeaponSpawn(
  origin: { x: number; y: number; z: number },
  yaw: number,
  pitchOrSpec: number | WeaponSpec,
  specOrLateral?: WeaponSpec | number,
  lateralOffsetArg = 0,
): { pos: { x: number; y: number; z: number }; dir: { x: number; y: number; z: number }; vel: { x: number; y: number; z: number } } {
  const hasPitch = typeof pitchOrSpec === 'number';
  const pitch = hasPitch ? pitchOrSpec : 0;
  const spec = (hasPitch ? specOrLateral : pitchOrSpec) as WeaponSpec;
  const lateralOffset = hasPitch ? lateralOffsetArg : (typeof specOrLateral === 'number' ? specOrLateral : 0);
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  const fwdX = -Math.sin(yaw) * cosP;
  const fwdY = sinP;
  const fwdZ = -Math.cos(yaw) * cosP;
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  const speed = Math.max(0, spec.speed);
  return {
    pos: {
      x: origin.x + fwdX * spec.muzzleOffsetForward + rightX * lateralOffset,
      y: origin.y + spec.muzzleOffsetY,
      z: origin.z + fwdZ * spec.muzzleOffsetForward + rightZ * lateralOffset,
    },
    dir: { x: fwdX, y: fwdY, z: fwdZ },
    vel: { x: fwdX * speed, y: hasPitch ? fwdY * speed : (spec.gravity > 0 ? Math.min(12, spec.gravity * 0.45) : 0), z: fwdZ * speed },
  };
}

export function stepProjectileMotion(
  pos: { x: number; y: number; z: number },
  vel: { x: number; y: number; z: number },
  gravity: number,
  dt: number,
  homingTarget?: { x: number; y: number; z: number } | null,
  turnRate = 5.5,
): { pos: { x: number; y: number; z: number }; vel: { x: number; y: number; z: number } } {
  let vx = vel.x;
  let vy = vel.y - gravity * dt;
  let vz = vel.z;
  if (homingTarget) {
    const speed = Math.max(1, Math.hypot(vx, vy, vz));
    const dx = homingTarget.x - pos.x;
    const dy = homingTarget.y - pos.y;
    const dz = homingTarget.z - pos.z;
    const dist = Math.max(0.001, Math.hypot(dx, dy, dz));
    const blend = Math.min(1, turnRate * dt);
    vx = vx + ((dx / dist) * speed - vx) * blend;
    vy = vy + ((dy / dist) * speed - vy) * blend;
    vz = vz + ((dz / dist) * speed - vz) * blend;
    const nSpeed = Math.max(0.001, Math.hypot(vx, vy, vz));
    vx = (vx / nSpeed) * speed;
    vy = (vy / nSpeed) * speed;
    vz = (vz / nSpeed) * speed;
  }
  return {
    pos: { x: pos.x + vx * dt, y: pos.y + vy * dt, z: pos.z + vz * dt },
    vel: { x: vx, y: vy, z: vz },
  };
}

export function findWeaponTargetInCone<T extends { id: string; x?: number; y?: number; z?: number; pos?: { x: number; y: number; z: number } }>(
  origin: { x: number; y: number; z: number },
  yawOrDir: number | { x: number; y: number; z: number },
  candidates: readonly T[],
  maxDist = 110,
  minDot = 0.72,
): T | null {
  const fx = typeof yawOrDir === 'object' ? yawOrDir.x : -Math.sin(yawOrDir);
  const fz = typeof yawOrDir === 'object' ? yawOrDir.z : -Math.cos(yawOrDir);
  let best: T | null = null;
  let bestScore = Infinity;
  for (const c of candidates) {
    const cx = c.pos ? c.pos.x : (c.x ?? 0);
    const cz = c.pos ? c.pos.z : (c.z ?? 0);
    const dx = cx - origin.x;
    const dz = cz - origin.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.5 || d > maxDist) continue;
    const dot = (dx * fx + dz * fz) / d;
    if (dot < minDot) continue;
    const score = d * (1.25 - dot * 0.45);
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}
