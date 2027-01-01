import { computeTreeToppleState } from '../pluggable.ts';
import type { TerrainState, Vec3 } from '../types.ts';

export interface WorldPropSmashState {
  vx: number;
  vy: number;
  vz: number;
  x: number;
  y: number;
  z: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  spinX: number;
  spinZ: number;
  bounces: number;
  settleAt: number;
  respawnAt: number;
  hidden: boolean;
  homeX: number;
  homeY: number;
  homeZ: number;
  homeRotY: number;
  isHeavy: boolean;
}

export function createWorldPropSmash(
  homePos: Vec3,
  homeRotY: number,
  hitNx: number,
  hitNz: number,
  impactSpd: number,
  nowSec: number,
  isHeavy = true,
): WorldPropSmashState {
  const len = Math.hypot(hitNx, hitNz) || 1;
  const ux = hitNx / len;
  const uz = hitNz / len;
  const launchSpd = isHeavy
    ? Math.max(8, Math.min(20, impactSpd * 0.95))
    : Math.max(11, Math.min(26, impactSpd * 1.45));
  return {
    vx: ux * launchSpd,
    vy: isHeavy ? 9.5 + Math.min(5, impactSpd * 0.25) : 11 + Math.min(6, impactSpd * 0.35),
    vz: uz * launchSpd,
    x: homePos.x,
    y: homePos.y + 0.1,
    z: homePos.z,
    rotX: 0,
    rotY: homeRotY,
    rotZ: 0,
    spinX: (ux >= 0 ? -1 : 1) * (isHeavy ? 2.4 : 6.2),
    spinZ: (uz >= 0 ? 1 : -1) * (isHeavy ? 2.1 : 5.4),
    bounces: 0,
    settleAt: nowSec + 2.3,
    respawnAt: nowSec + 8.5,
    hidden: false,
    homeX: homePos.x,
    homeY: homePos.y,
    homeZ: homePos.z,
    homeRotY,
    isHeavy,
  };
}

export function stepWorldPropSmash(
  s: WorldPropSmashState,
  dt: number,
  groundY: number,
  boundsHalf: number,
  nowSec: number,
): 'flying' | 'hidden' | 'respawned' {
  if (nowSec >= s.respawnAt) return 'respawned';
  if (s.hidden || nowSec >= s.settleAt) {
    s.hidden = true;
    return 'hidden';
  }
  const safeDt = Math.min(0.05, Math.max(0, dt));
  const limit = Math.max(10, boundsHalf - 3);
  s.x = Math.max(-limit, Math.min(limit, s.x + s.vx * safeDt));
  s.z = Math.max(-limit, Math.min(limit, s.z + s.vz * safeDt));
  s.vy -= 25 * safeDt;
  s.y += s.vy * safeDt;
  if (s.y < groundY) {
    s.y = groundY;
    if (Math.abs(s.vy) > 2.4) {
      s.vy = -s.vy * (s.isHeavy ? 0.34 : 0.48);
      s.vx *= 0.65;
      s.vz *= 0.65;
      s.spinX *= 0.6;
      s.spinZ *= 0.6;
      s.bounces += 1;
    } else {
      s.vy = 0;
    }
  }
  s.rotX += s.spinX * safeDt;
  s.rotZ += s.spinZ * safeDt;
  return 'flying';
}

export interface BorderTreeData {
  index: number;
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY: number;
  radius: number;
  height: number;
  hitAt: number | null;
  axisX: number;
  axisZ: number;
  regrowBurstDone: boolean;
}

export function computeBorderTreeData(
  count: number,
  terrainSize: number,
  getGroundY: (x: number, z: number) => number,
): BorderTreeData[] {
  const out: BorderTreeData[] = [];
  const modStep = Math.max(10, Math.round(terrainSize * 0.045));
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + ((i % 3) - 1) * 0.035;
    const dist = terrainSize * 0.43 + ((i * 19) % modStep);
    const tx = Math.cos(ang) * dist;
    const tz = Math.sin(ang) * dist;
    const sc = 0.95 + ((i * 7) % 10) * 0.06;
    out.push({
      index: i,
      x: tx,
      y: getGroundY(tx, tz),
      z: tz,
      scale: sc,
      rotY: ang * 1.7,
      radius: 1.08 * sc,
      height: 7.0 * sc,
      hitAt: null,
      axisX: 1,
      axisZ: 0,
      regrowBurstDone: false,
    });
  }
  return out;
}

export function getBorderTreePose(tree: BorderTreeData, nowSec: number): {
  phase: 'standing' | 'falling' | 'fallen' | 'regrowing';
  tiltRad: number;
  scale: number;
} {
  if (tree.hitAt === null) return { phase: 'standing', tiltRad: 0, scale: 1 };
  const st = computeTreeToppleState(nowSec - tree.hitAt, 0.75, 7.0, 1.4);
  return { ...st, phase: st.phase === 'down' ? 'fallen' : st.phase };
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
  baseHeights: readonly number[],
  worldX: number,
  worldZ: number,
  radius: number,
  depth: number,
  maxTotalDepth = 2.6,
  paintSoilCode = 2,
): CraterResult {
  const { size, res, heights, paint } = terrain;
  if (res < 2 || heights.length !== res * res) {
    return { changed: false, minGx: 0, maxGx: 0, minGz: 0, maxGz: 0 };
  }
  const half = size / 2;
  const r = Math.max(2, radius);
  const rSq = r * r;
  const step = size / (res - 1);

  const minGx = Math.max(0, Math.floor((worldX - r + half) / step));
  const maxGx = Math.min(res - 1, Math.ceil((worldX + r + half) / step));
  const minGz = Math.max(0, Math.floor((worldZ - r + half) / step));
  const maxGz = Math.min(res - 1, Math.ceil((worldZ + r + half) / step));

  let changed = false;
  for (let gz = minGz; gz <= maxGz; gz++) {
    const vz = gz * step - half;
    for (let gx = minGx; gx <= maxGx; gx++) {
      const vx = gx * step - half;
      const dSq = (vx - worldX) * (vx - worldX) + (vz - worldZ) * (vz - worldZ);
      if (dSq > rSq) continue;

      const u = 1 - Math.sqrt(dSq) / r;
      const falloff = u * u;
      const idx = gz * res + gx;
      const baseH = baseHeights[idx] ?? heights[idx];
      const floorH = baseH - maxTotalDepth;
      const nextH = Math.max(floorH, heights[idx] - falloff * depth);
      if (nextH < heights[idx] - 1e-4) {
        heights[idx] = Number(nextH.toFixed(3));
        changed = true;
      }
      if (falloff > 0.25 && paint[idx] !== paintSoilCode) {
        paint[idx] = paintSoilCode;
        changed = true;
      }
    }
  }
  return { changed, minGx, maxGx, minGz, maxGz };
}
