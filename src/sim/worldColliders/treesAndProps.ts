export interface BorderTreeData {
  index?: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  height?: number;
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

export function computeBorderTreeData(
  terrainSizeOrCount: number,
  countOrSize = 44,
  sampleHeight?: (x: number, z: number) => number,
): BorderTreeData[] {
  const terrainSize = sampleHeight ? countOrSize : terrainSizeOrCount;
  const count = sampleHeight ? terrainSizeOrCount : countOrSize;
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
      y: sampleHeight ? sampleHeight(x, z) : 0,
      z,
      height: 7.5 * scale,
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
  xOrPos: number | { x: number; y: number; z: number } = 0,
  yOrRot = 0,
  zOrNx = 0,
  homeRotOrNz = 0,
  vxOrSpeed = 0,
  vyOrClock = 10,
  vzOrFlag: number | boolean = 0,
  clockSecArg = 0,
): WorldPropSmashState {
  const isObj = typeof xOrPos === 'object';
  const x = isObj ? xOrPos.x : xOrPos;
  const y = isObj ? xOrPos.y : yOrRot;
  const z = isObj ? xOrPos.z : zOrNx;
  const homeRotY = isObj ? yOrRot : homeRotOrNz;
  const vx = isObj ? zOrNx * Math.max(4, vxOrSpeed * 0.45) : vxOrSpeed;
  const vy = isObj ? Math.max(6, Math.min(16, vxOrSpeed * 0.45 + 4)) : vyOrClock;
  const vz = isObj ? homeRotOrNz * Math.max(4, vxOrSpeed * 0.45) : (typeof vzOrFlag === 'number' ? vzOrFlag : 0);
  const clockSec = isObj ? vyOrClock : clockSecArg;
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
