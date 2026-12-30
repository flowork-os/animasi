import type { TerrainState } from '../types.ts';

export const NEON_PLANK_COLLIDER = {
  cx: 0,
  cz: 0,
  halfW: 1.5,
  halfD: 6.5,
  rotY: 0,
  height: 6.5,
  boardMaxY: 6.5,
};

export function testObbCirclePush(
  pos: { x: number; z: number },
  radius: number,
  obbPos: { x: number; z: number },
  obbRotY: number,
  halfW: number,
  halfD: number,
): { colliding: boolean; nx: number; nz: number; overlap: number; pushX: number; pushZ: number } {
  const cos = Math.cos(obbRotY);
  const sin = Math.sin(obbRotY);
  const dx = pos.x - obbPos.x;
  const dz = pos.z - obbPos.z;
  const lx = dx * cos + dz * sin;
  const lz = -dx * sin + dz * cos;
  const clampedX = Math.max(-halfW, Math.min(halfW, lx));
  const clampedZ = Math.max(-halfD, Math.min(halfD, lz));
  const dlx = lx - clampedX;
  const dlz = lz - clampedZ;
  const dist = Math.hypot(dlx, dlz);
  if (dist >= radius) {
    return { colliding: false, nx: 0, nz: 0, overlap: 0, pushX: 0, pushZ: 0 };
  }
  const overlap = radius - dist;
  let nlx = 0;
  let nlz = 1;
  if (dist > 0.0001) {
    nlx = dlx / dist;
    nlz = dlz / dist;
  } else {
    const ox = halfW - Math.abs(lx);
    const oz = halfD - Math.abs(lz);
    if (ox < oz) {
      nlx = lx >= 0 ? 1 : -1;
      nlz = 0;
    } else {
      nlx = 0;
      nlz = lz >= 0 ? 1 : -1;
    }
  }
  const wx = nlx * cos - nlz * sin;
  const wz = nlx * sin + nlz * cos;
  return { colliding: true, nx: -wx, nz: -wz, overlap, pushX: wx * overlap, pushZ: wz * overlap };
}

export function testObbProjectileHit(
  pos: { x: number; y: number; z: number },
  radiusOrObbPos: number | { x: number; y: number; z: number },
  obbPosOrRotY: { x: number; y: number; z: number } | number,
  obbRotYOrHalfW: number,
  halfWOrHalfD: number,
  halfDOrMaxY: number,
  minY = 0,
  maxY = 6.5,
): boolean {
  if (typeof radiusOrObbPos === 'object') {
    const obbPos = radiusOrObbPos;
    const obbRotY = typeof obbPosOrRotY === 'number' ? obbPosOrRotY : 0;
    const halfW = obbRotYOrHalfW;
    const halfD = halfWOrHalfD;
    const maxYVal = halfDOrMaxY;
    if (pos.y < obbPos.y || pos.y > obbPos.y + maxYVal) return false;
    return testObbCirclePush(pos, 0.45, obbPos, obbRotY, halfW, halfD).colliding;
  }
  const radius = radiusOrObbPos;
  const obbPos = obbPosOrRotY as { x: number; y: number; z: number };
  const obbRotY = obbRotYOrHalfW;
  const halfW = halfWOrHalfD;
  const halfD = halfDOrMaxY;
  if (pos.y + radius < obbPos.y + minY || pos.y - radius > obbPos.y + maxY) return false;
  return testObbCirclePush(pos, radius, obbPos, obbRotY, halfW, halfD).colliding;
}

export interface CraterResult {
  changed: boolean;
  minGx: number;
  maxGx: number;
  minGz: number;
  maxGz: number;
}

export function carveTerrainCrater(
  terrain: TerrainState,
  baseHeights: Float32Array | number[],
  cx: number,
  cz: number,
  radius?: number,
  depth?: number,
  maxDrop?: number,
  paintCode?: number,
): CraterResult;
export function carveTerrainCrater(
  terrain: TerrainState,
  cx: number,
  cz: number,
  radius?: number,
  depth?: number,
): TerrainState;
export function carveTerrainCrater(
  terrain: TerrainState,
  cxOrBase: number | Float32Array | number[],
  czOrCx: number,
  radiusOrCz = 4.5,
  depthOrRadius = 0.8,
  depthArg = 0.8,
  maxDropArg = 3.0,
  paintCodeArg = 2,
): TerrainState | CraterResult {
  const hasBase = typeof cxOrBase !== 'number';
  const cx = hasBase ? czOrCx : cxOrBase;
  const cz = hasBase ? radiusOrCz : czOrCx;
  const radius = hasBase ? depthOrRadius : radiusOrCz;
  const depth = hasBase ? depthArg : depthOrRadius;
  const baseHeights = hasBase ? cxOrBase : null;
  const { size, res } = terrain;
  const half = size * 0.5;
  const r2 = radius * radius;
  let modified = false;
  let minGx = res - 1;
  let maxGx = 0;
  let minGz = res - 1;
  let maxGz = 0;
  for (let iz = 0; iz < res; iz++) {
    const z = -half + (iz / Math.max(1, res - 1)) * size;
    const dz = z - cz;
    if (Math.abs(dz) > radius) continue;
    for (let ix = 0; ix < res; ix++) {
      const x = -half + (ix / Math.max(1, res - 1)) * size;
      const dx = x - cx;
      const d2 = dx * dx + dz * dz;
      if (d2 > r2) continue;
      const t = 1 - Math.sqrt(d2) / radius;
      const idx = iz * res + ix;
      let nextH = terrain.heights[idx] - depth * t * t;
      if (baseHeights && baseHeights[idx] !== undefined) {
        nextH = Math.max(baseHeights[idx] - maxDropArg, nextH);
      }
      terrain.heights[idx] = nextH;
      terrain.paint[idx] = paintCodeArg;
      modified = true;
      if (ix < minGx) minGx = ix;
      if (ix > maxGx) maxGx = ix;
      if (iz < minGz) minGz = iz;
      if (iz > maxGz) maxGz = iz;
    }
  }
  if (modified) terrain.version = (terrain.version ?? 0) + 1;
  if (hasBase) {
    return { changed: modified, minGx, maxGx, minGz, maxGz };
  }
  return terrain;
}
