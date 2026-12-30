import type { Vec3 } from '../types.ts';

export const NEON_PLANK_COLLIDER = {
  halfW: 8.6,
  halfD: 0.95,
  boardMaxY: 10.6,
  poleOffsetX: 16.5 * 0.34,
  poleRadius: 0.72,
} as const;

export interface ObbHitResult {
  colliding: boolean;
  overlap: number;
  nx: number;
  nz: number;
}

/**
 * 2D Oriented Box vs Circle push test in XZ plane.
 */
export function testObbCirclePush(
  actorPos: Pick<Vec3, 'x' | 'z'>,
  actorRadius: number,
  boxPos: Pick<Vec3, 'x' | 'z'>,
  boxRotY: number,
  halfW: number,
  halfD: number,
): ObbHitResult {
  const dx = actorPos.x - boxPos.x;
  const dz = actorPos.z - boxPos.z;
  const cos = Math.cos(-boxRotY);
  const sin = Math.sin(-boxRotY);
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;

  const clampedX = Math.max(-halfW, Math.min(halfW, lx));
  const clampedZ = Math.max(-halfD, Math.min(halfD, lz));

  const diffX = lx - clampedX;
  const diffZ = lz - clampedZ;
  const distSq = diffX * diffX + diffZ * diffZ;

  if (distSq > actorRadius * actorRadius) {
    return { colliding: false, overlap: 0, nx: 0, nz: 0 };
  }

  let localNx = 0;
  let localNz = 1;
  let overlap = 0;

  if (distSq > 1e-6) {
    const dist = Math.sqrt(distSq);
    localNx = diffX / dist;
    localNz = diffZ / dist;
    overlap = actorRadius - dist;
  } else {
    const penX = halfW - Math.abs(lx);
    const penZ = halfD - Math.abs(lz);
    if (penX < penZ) {
      localNx = lx >= 0 ? 1 : -1;
      localNz = 0;
      overlap = penX + actorRadius;
    } else {
      localNx = 0;
      localNz = lz >= 0 ? 1 : -1;
      overlap = penZ + actorRadius;
    }
  }

  const wCos = Math.cos(boxRotY);
  const wSin = Math.sin(boxRotY);
  return {
    colliding: true,
    overlap,
    nx: localNx * wCos - localNz * wSin,
    nz: localNx * wSin + localNz * wCos,
  };
}

/**
 * 3D Oriented Box projectile test for billboards.
 */
export function testObbProjectileHit(
  projPos: Vec3,
  boxPos: Vec3,
  boxRotY: number,
  halfW: number,
  halfD: number,
  maxY: number,
  pad = 0.85,
): boolean {
  if (projPos.y < boxPos.y - 0.5 || projPos.y > boxPos.y + maxY + pad) {
    return false;
  }
  const dx = projPos.x - boxPos.x;
  const dz = projPos.z - boxPos.z;
  const cos = Math.cos(-boxRotY);
  const sin = Math.sin(-boxRotY);
  const lx = dx * cos - dz * sin;
  const lz = dx * sin + dz * cos;
  return Math.abs(lx) <= halfW + pad && Math.abs(lz) <= halfD + pad;
}
