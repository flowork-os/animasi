import type { TerrainState } from './types.ts';

export const NEON_PLANK_COLLIDER = {
  cx: 0,
  cz: 0,
  halfW: 1.5,
  halfD: 6.5,
  rotY: 0,
  height: 6.5,
  boardMaxY: 6.5,
};

export interface BorderTreeData {
  index?: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  scale: number;
  rotY: number;
  variant: 'oak' | 'pine';
  hitAt: number | null;
  regrowBurstDone?: boolean;
  toppleNx?: number;
  toppleNz?: number;
  axisX?: number;
  axisZ?: number;
  toppleSpd?: number;
}

export interface WorldPropSmashState {
  active: boolean;
  smashed: boolean;
  hidden: boolean;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeY: number;
  homeZ: number;
  homeRotY: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  spinX: number;
  spinY?: number;
  spinZ: number;
  age: number;
  bounces?: number;
  settleAt?: number;
  respawnAt: number | null;
}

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
  // nx/nz point from actor into OBB so subtracting nx*overlap pushes actor out
  return { colliding: true, nx: -wx, nz: -wz, overlap, pushX: wx * overlap, pushZ: wz * overlap };
}

export function testObbProjectileHit(
  pos: { x: number; y: number; z: number },
  radius: number,
  obbPos: { x: number; y: number; z: number },
  obbRotY: number,
  halfW: number,
  halfD: number,
  minY = 0,
  maxY = 6.5,
): boolean {
  if (pos.y + radius < obbPos.y + minY || pos.y - radius > obbPos.y + maxY) return false;
  return testObbCirclePush(pos, radius, obbPos, obbRotY, halfW, halfD).colliding;
}

export function carveTerrainCrater(
  terrain: TerrainState,
  cx: number,
  cz: number,
  radius = 4.5,
  depth = 0.8,
): TerrainState {
  const { size, res } = terrain;
  const half = size * 0.5;
  const r2 = radius * radius;
  let modified = false;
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
      terrain.heights[idx] -= depth * t * t;
      terrain.paint[idx] = 2;
      modified = true;
    }
  }
  if (modified) terrain.version = (terrain.version ?? 0) + 1;
  return terrain;
}

export function computeBorderTreeData(terrainSize: number, count = 44): BorderTreeData[] {
  const list: BorderTreeData[] = [];
  const half = Math.max(40, terrainSize * 0.48);
  const perSide = Math.max(4, Math.floor(count / 4));
  for (let i = 0; i < perSide * 4; i++) {
    const side = Math.floor(i / perSide);
    const t = ((i % perSide) + 0.5) / perSide;
    const jitter = Math.sin(i * 12.9898) * 3.5;
    const span = (t * 2 - 1) * (half - 4);
    let x = 0;
    let z = 0;
    if (side === 0) { x = span; z = -half + jitter; }
    else if (side === 1) { x = span; z = half + jitter; }
    else if (side === 2) { x = -half + jitter; z = span; }
    else { x = half + jitter; z = span; }
    const scale = 0.85 + Math.abs(Math.sin(i * 3.71)) * 0.65;
    list.push({
      index: i,
      x,
      y: 0,
      z,
      radius: 1.05 * scale,
      scale,
      rotY: (i * 2.13) % (Math.PI * 2),
      variant: i % 2 === 0 ? 'oak' : 'pine',
      hitAt: null,
      regrowBurstDone: false,
    });
  }
  return list;
}

export function getBorderTreePose(
  tree: BorderTreeData,
  clockSec: number,
  idx = 0,
): {
  phase: 'standing' | 'falling' | 'down' | 'regrowing';
  scale: number;
  tiltRad: number;
  rotX: number;
  rotZ: number;
} {
  if (tree.hitAt === null) {
    const sway = Math.sin(clockSec * 0.9 + idx * 0.7) * 0.025;
    return { phase: 'standing', scale: tree.scale, tiltRad: 0, rotX: sway * 0.6, rotZ: sway };
  }
  const elapsed = Math.max(0, clockSec - tree.hitAt);
  const fallDur = 0.75;
  const holdDur = 7.0;
  const regrowDur = 1.4;
  if (elapsed < fallDur) {
    const t = elapsed / fallDur;
    const tilt = Math.pow(t, 2) * (Math.PI * 0.46);
    const ax = tree.axisX ?? tree.toppleNz ?? 0;
    const az = tree.axisZ ?? -(tree.toppleNx ?? 1);
    return { phase: 'falling', scale: tree.scale, tiltRad: tilt, rotX: ax * tilt, rotZ: az * tilt };
  }
  if (elapsed < fallDur + holdDur) {
    const tilt = Math.PI * 0.46;
    const ax = tree.axisX ?? tree.toppleNz ?? 0;
    const az = tree.axisZ ?? -(tree.toppleNx ?? 1);
    return { phase: 'down', scale: tree.scale * Math.max(0.05, 1 - (elapsed - fallDur) / 1.5), tiltRad: tilt, rotX: ax * tilt, rotZ: az * tilt };
  }
  if (elapsed < fallDur + holdDur + regrowDur) {
    const t = (elapsed - fallDur - holdDur) / regrowDur;
    const sc = Math.max(0.05, Math.min(1, t));
    return { phase: 'regrowing', scale: tree.scale * sc, tiltRad: 0, rotX: 0, rotZ: 0 };
  }
  return { phase: 'standing', scale: tree.scale, tiltRad: 0, rotX: 0, rotZ: 0 };
}

export function createWorldPropSmash(
  x = 0,
  y = 0,
  z = 0,
  homeRotY = 0,
  vx = 0,
  vy = 10,
  vz = 0,
  clockSec = 0,
): WorldPropSmashState {
  return {
    active: true,
    smashed: true,
    hidden: false,
    x,
    y,
    z,
    homeX: x,
    homeY: y,
    homeZ: z,
    homeRotY,
    vx,
    vy,
    vz,
    rotX: 0,
    rotY: homeRotY,
    rotZ: 0,
    spinX: 4.2,
    spinZ: 3.1,
    age: 0,
    bounces: 0,
    settleAt: clockSec + 2.6,
    respawnAt: clockSec + 9.0,
  };
}

export function stepWorldPropSmash(
  state: WorldPropSmashState,
  dt: number,
  groundY = 0,
  boundsHalf = 100,
  clockElapsed = 0,
): 'flying' | 'hidden' | 'respawned' {
  if (state.respawnAt !== null && clockElapsed >= state.respawnAt) {
    state.hidden = false;
    state.active = false;
    state.smashed = false;
    state.x = state.homeX;
    state.y = state.homeY;
    state.z = state.homeZ;
    state.rotX = 0;
    state.rotY = state.homeRotY;
    state.rotZ = 0;
    return 'respawned';
  }
  if (state.hidden || (state.settleAt !== undefined && clockElapsed >= state.settleAt)) {
    state.hidden = true;
    return 'hidden';
  }
  state.age += dt;
  state.vy -= 22 * dt;
  state.x = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, state.x + state.vx * dt));
  state.y += state.vy * dt;
  state.z = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, state.z + state.vz * dt));
  state.rotX += state.spinX * dt;
  state.rotZ += state.spinZ * dt;
  if (state.y <= groundY) {
    state.y = groundY;
    state.vy = -state.vy * 0.28;
    state.vx *= 0.82;
    state.vz *= 0.82;
    state.spinX *= 0.82;
    state.spinZ *= 0.82;
  }
  return 'flying';
}
