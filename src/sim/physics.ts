import type {
  BrushSettings,
  MapPresetId,
  RecordedFrame,
  RecordedLayer,
  TerrainState,
  Vec3,
  Waypoint,
} from './types.ts';
import { getStandardMapPlugin } from '../maps/registry.ts';

export const VEHICLE_JUMP_IMPULSE = 11.5;
export const CHARACTER_JUMP_IMPULSE = 9.5;

export interface VehicleDynState {
  position: Vec3;
  rotationY: number;
  speed: number;
  steerAngle: number;
  pitch: number;
  roll: number;
  verticalVel: number;
  grounded: boolean;
  jumpCooldown: number;
  wheelSpin: number;
  isReversing?: boolean;
}

export function normalizeAngleDeg(deg: number): number {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

export function createTerrainForPreset(
  presetId: MapPresetId,
  customSize?: number,
  customRes?: number,
): TerrainState {
  const plugin = getStandardMapPlugin(presetId);
  const size = customSize ?? plugin?.preset.size ?? 240;
  const res = customRes ?? plugin?.preset.res ?? 57;
  const heights = new Float32Array(res * res);
  const paint = new Uint8Array(res * res);
  const half = size / 2;

  for (let iz = 0; iz < res; iz++) {
    const z = -half + (iz / Math.max(1, res - 1)) * size;
    for (let ix = 0; ix < res; ix++) {
      const x = -half + (ix / Math.max(1, res - 1)) * size;
      const idx = iz * res + ix;
      if (plugin?.sampleTerrain) {
        const s = plugin.sampleTerrain(x, z, size);
        heights[idx] = Number.isFinite(s.height) ? s.height : 0;
        paint[idx] = s.paint | 0;
      } else {
        heights[idx] = 0;
        paint[idx] = 1;
      }
    }
  }

  return {
    presetId,
    size,
    res,
    heights,
    paint,
    waterLevel: plugin?.preset.waterLevel ?? null,
    version: 1,
  };
}

export function sampleTerrainHeight(terrain: TerrainState, x: number, z: number): number {
  const { size, res, heights } = terrain;
  if (!heights || heights.length === 0 || res < 2) return 0;
  const half = size * 0.5;
  const u = Math.max(0, Math.min(1, (x + half) / size)) * (res - 1);
  const v = Math.max(0, Math.min(1, (z + half) / size)) * (res - 1);
  const x0 = Math.floor(u);
  const z0 = Math.floor(v);
  const x1 = Math.min(res - 1, x0 + 1);
  const z1 = Math.min(res - 1, z0 + 1);
  const fx = u - x0;
  const fz = v - z0;
  const h00 = heights[z0 * res + x0] ?? 0;
  const h10 = heights[z0 * res + x1] ?? 0;
  const h01 = heights[z1 * res + x0] ?? 0;
  const h11 = heights[z1 * res + x1] ?? 0;
  const h0 = h00 + (h10 - h00) * fx;
  const h1 = h01 + (h11 - h01) * fx;
  return h0 + (h1 - h0) * fz;
}

export function sampleSurfaceHeight(terrain: TerrainState, x: number, z: number): number {
  const h = sampleTerrainHeight(terrain, x, z);
  if (terrain.waterLevel !== null && Number.isFinite(terrain.waterLevel)) {
    return Math.max(h, terrain.waterLevel);
  }
  return h;
}

export function sampleTerrainNormal(terrain: TerrainState, x: number, z: number): Vec3 {
  const eps = Math.max(0.5, terrain.size / Math.max(8, terrain.res));
  const hL = sampleTerrainHeight(terrain, x - eps, z);
  const hR = sampleTerrainHeight(terrain, x + eps, z);
  const hD = sampleTerrainHeight(terrain, x, z - eps);
  const hU = sampleTerrainHeight(terrain, x, z + eps);
  const nx = hL - hR;
  const ny = 2 * eps;
  const nz = hD - hU;
  const len = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

const PAINT_TO_CODE: Record<string, number> = {
  reset: 0,
  grass: 1,
  soil: 2,
  sand: 3,
  asphalt: 4,
  gravel: 5,
  snow: 6,
  mud: 7,
};

export function applyTerrainBrush(
  terrain: TerrainState,
  worldX: number,
  worldZ: number,
  brush: BrushSettings,
  targetHeight?: number,
): TerrainState {
  if (brush.tool === 'none') return terrain;
  const { size, res } = terrain;
  const half = size * 0.5;
  const heights = new Float32Array(terrain.heights);
  const paint = new Uint8Array(terrain.paint);
  const radius = Math.max(1, brush.radius);
  const r2 = radius * radius;
  const strength = Math.max(0.05, Math.min(2, brush.strength));
  const flatY = targetHeight ?? sampleTerrainHeight(terrain, worldX, worldZ);
  let changed = false;

  for (let iz = 0; iz < res; iz++) {
    const z = -half + (iz / Math.max(1, res - 1)) * size;
    const dz = z - worldZ;
    if (Math.abs(dz) > radius) continue;
    for (let ix = 0; ix < res; ix++) {
      const x = -half + (ix / Math.max(1, res - 1)) * size;
      const dx = x - worldX;
      const d2 = dx * dx + dz * dz;
      if (d2 > r2) continue;
      const falloff = Math.pow(1 - Math.sqrt(d2) / radius, 1.6);
      const idx = iz * res + ix;
      changed = true;
      if (brush.tool === 'raise') {
        heights[idx] += falloff * strength * 1.4;
      } else if (brush.tool === 'lower') {
        heights[idx] -= falloff * strength * 1.4;
      } else if (brush.tool === 'flatten') {
        heights[idx] += (flatY - heights[idx]) * Math.min(1, falloff * strength * 0.55);
      } else if (brush.tool === 'smooth') {
        let sum = heights[idx];
        let cnt = 1;
        if (ix > 0) { sum += heights[idx - 1]; cnt++; }
        if (ix < res - 1) { sum += heights[idx + 1]; cnt++; }
        if (iz > 0) { sum += heights[idx - res]; cnt++; }
        if (iz < res - 1) { sum += heights[idx + res]; cnt++; }
        heights[idx] += (sum / cnt - heights[idx]) * Math.min(1, falloff * strength * 0.65);
      } else if (brush.tool === 'noise') {
        heights[idx] += Math.sin(x * 0.35 + z * 0.27) * falloff * strength * 0.9;
      } else if (brush.tool === 'paint' || brush.tool === 'road') {
        if (falloff > 0.15) {
          paint[idx] = brush.tool === 'road' ? 4 : (PAINT_TO_CODE[brush.texture] ?? 1);
        }
      } else if (brush.tool === 'water') {
        heights[idx] -= falloff * strength * 1.2;
      }
    }
  }

  if (!changed) return terrain;
  return {
    ...terrain,
    heights,
    paint,
    waterLevel: brush.tool === 'water' && terrain.waterLevel === null ? -0.5 : terrain.waterLevel,
    version: (terrain.version ?? 0) + 1,
  };
}

export function resizeTerrain(terrain: TerrainState, newSize: number, newRes: number): TerrainState {
  const heights = new Float32Array(newRes * newRes);
  const paint = new Uint8Array(newRes * newRes);
  const half = newSize * 0.5;
  const oldHalf = terrain.size * 0.5;
  for (let iz = 0; iz < newRes; iz++) {
    const z = -half + (iz / Math.max(1, newRes - 1)) * newSize;
    for (let ix = 0; ix < newRes; ix++) {
      const x = -half + (ix / Math.max(1, newRes - 1)) * newSize;
      const idx = iz * newRes + ix;
      heights[idx] = sampleTerrainHeight(terrain, x, z);
      const ou = Math.max(0, Math.min(1, (x + oldHalf) / terrain.size)) * (terrain.res - 1);
      const ov = Math.max(0, Math.min(1, (z + oldHalf) / terrain.size)) * (terrain.res - 1);
      paint[idx] = terrain.paint[Math.round(ov) * terrain.res + Math.round(ou)] ?? 1;
    }
  }
  return {
    ...terrain,
    size: newSize,
    res: newRes,
    heights,
    paint,
    version: (terrain.version ?? 0) + 1,
  };
}

export function computeCirclePush(
  a: { x: number; z: number },
  ar: number,
  b: { x: number; z: number },
  br: number,
): { colliding: boolean; nx: number; nz: number; overlap: number; pushX: number; pushZ: number } {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const dist = Math.hypot(dx, dz);
  const minDist = ar + br;
  if (dist >= minDist) {
    return { colliding: false, nx: 0, nz: 0, overlap: 0, pushX: 0, pushZ: 0 };
  }
  const nx = dist > 0.0001 ? dx / dist : 1;
  const nz = dist > 0.0001 ? dz / dist : 0;
  const overlap = minDist - dist;
  return { colliding: true, nx, nz, overlap, pushX: -nx * overlap, pushZ: -nz * overlap };
}

export function stepGroundJump(
  y: number,
  vy: number,
  groundY: number,
  dt: number,
  gravity = 28,
): { y: number; verticalVel: number; vy: number; grounded: boolean } {
  let nextVy = vy - gravity * dt;
  let nextY = y + nextVy * dt;
  if (nextY <= groundY) {
    nextY = groundY;
    nextVy = 0;
    return { y: nextY, verticalVel: nextVy, vy: nextVy, grounded: true };
  }
  return { y: nextY, verticalVel: nextVy, vy: nextVy, grounded: false };
}

export function stepVehicleKinematics(
  state: VehicleDynState,
  input: { throttle: number; steer: number; brake?: boolean; jump?: boolean; handbrake?: boolean },
  opts: { maxSpeed: number; accel?: number; drag?: number; turnRate?: number; groundY: number; dt: number; halfSize?: number; boundsHalf?: number },
): VehicleDynState {
  const dt = Math.min(0.05, Math.max(0, opts.dt));
  const maxSpeed = Math.max(4, opts.maxSpeed);
  const accel = opts.accel ?? maxSpeed * 1.45;
  const drag = opts.drag ?? 2.8;
  const turnRate = opts.turnRate ?? 2.2;

  let speed = state.speed + input.throttle * accel * dt;
  if (input.brake || input.handbrake) {
    speed *= Math.max(0, 1 - 6.5 * dt);
  } else if (Math.abs(input.throttle) < 0.05) {
    speed *= Math.max(0, 1 - drag * dt);
  }
  speed = Math.max(-maxSpeed * 0.45, Math.min(maxSpeed, speed));
  if (Math.abs(speed) < 0.05 && Math.abs(input.throttle) < 0.05) speed = 0;

  const steerFactor = Math.min(1, Math.abs(speed) / 4.5) * (speed >= 0 ? 1 : -1);
  const rotationY = state.rotationY - input.steer * turnRate * steerFactor * dt;
  const fwdX = -Math.sin(rotationY);
  const fwdZ = -Math.cos(rotationY);
  let x = state.position.x + fwdX * speed * dt;
  let z = state.position.z + fwdZ * speed * dt;
  const lim = opts.boundsHalf ?? opts.halfSize ?? 0;
  if (lim > 0) {
    x = Math.max(-lim, Math.min(lim, x));
    z = Math.max(-lim, Math.min(lim, z));
  }

  let verticalVel = state.verticalVel ?? 0;
  let y = state.position.y;
  let grounded = state.grounded ?? true;
  let jumpCooldown = Math.max(0, (state.jumpCooldown ?? 0) - dt);
  if (input.jump && grounded && jumpCooldown <= 0) {
    verticalVel = VEHICLE_JUMP_IMPULSE;
    grounded = false;
    jumpCooldown = 0.45;
  }
  const j = stepGroundJump(y, verticalVel, opts.groundY, dt);
  y = j.y;
  verticalVel = j.verticalVel;
  grounded = j.grounded;

  return {
    position: { x, y, z },
    rotationY,
    speed,
    steerAngle: input.steer * 0.42,
    pitch: state.pitch * (1 - Math.min(1, dt * 6)),
    roll: -input.steer * steerFactor * 0.06,
    verticalVel,
    grounded,
    jumpCooldown,
    wheelSpin: (state.wheelSpin ?? 0) + speed * dt * 1.15,
    isReversing: speed < -0.5,
  };
}

export function stepAircraftKinematics(
  state: VehicleDynState,
  input: { throttle: number; steer: number; ascend?: number; climb?: number; brake?: boolean; hover?: boolean },
  opts: { maxSpeed: number; groundY: number; dt: number; boundsHalf?: number; isHeli?: boolean },
): VehicleDynState {
  const dt = Math.min(0.05, Math.max(0, opts.dt));
  const ascend = input.ascend ?? input.climb ?? 0;
  const minSpeed = input.hover || opts.isHeli ? 0 : 0;
  const nextSpeed = Math.max(
    minSpeed,
    Math.min(
      opts.maxSpeed,
      state.speed + input.throttle * opts.maxSpeed * 0.75 * dt - (Math.abs(input.throttle) < 0.05 ? state.speed * 0.55 * dt : 0),
    ),
  );
  const rotationY = state.rotationY - input.steer * 1.65 * dt;
  const fx = -Math.sin(rotationY);
  const fz = -Math.cos(rotationY);
  let x = state.position.x + fx * nextSpeed * dt;
  let z = state.position.z + fz * nextSpeed * dt;
  const lim = opts.boundsHalf ?? 0;
  if (lim > 0) {
    x = Math.max(-lim, Math.min(lim, x));
    z = Math.max(-lim, Math.min(lim, z));
  }
  const y = Math.max(opts.groundY, Math.min(120, state.position.y + ascend * 18 * dt));
  return {
    ...state,
    position: { x, y, z },
    rotationY,
    speed: nextSpeed,
    pitch: Math.max(-0.4, Math.min(0.4, ascend * 0.25)),
    roll: Math.max(-0.55, Math.min(0.55, -input.steer * 0.35)),
    verticalVel: ascend * 18,
    grounded: y <= opts.groundY + 0.05,
  };
}

export function stepTrailerHitch(
  tractorPos: Vec3,
  tractorRotY: number,
  trailerPos: Vec3,
  trailerRotY: number,
  hitchDist = 6.2,
  groundY = 0,
): { position: Vec3; rotationY: number } {
  const anchorX = tractorPos.x + Math.sin(tractorRotY) * (hitchDist * 0.45);
  const anchorZ = tractorPos.z + Math.cos(tractorRotY) * (hitchDist * 0.45);
  const dx = anchorX - trailerPos.x;
  const dz = anchorZ - trailerPos.z;
  const dist = Math.hypot(dx, dz) || 0.001;
  const nextRotY = Math.atan2(-dx, -dz);
  const targetLen = hitchDist * 0.55;
  if (dist > targetLen) {
    return {
      position: {
        x: anchorX - (dx / dist) * targetLen,
        y: groundY,
        z: anchorZ - (dz / dist) * targetLen,
      },
      rotationY: Number.isFinite(nextRotY) ? nextRotY : trailerRotY,
    };
  }
  return { position: { x: trailerPos.x, y: groundY, z: trailerPos.z }, rotationY: trailerRotY };
}

export function sampleWaypointPath(
  waypoints: readonly Waypoint[],
  distanceM: number,
  loop = true,
): { x: number; y?: number; z: number; rotY: number; segmentIdx: number; totalLen: number; done: boolean } {
  if (!waypoints || waypoints.length === 0) {
    return { x: 0, z: 0, rotY: 0, segmentIdx: 0, totalLen: 0, done: true };
  }
  if (waypoints.length === 1) {
    return { x: waypoints[0].x, y: waypoints[0].y, z: waypoints[0].z, rotY: 0, segmentIdx: 0, totalLen: 0, done: !loop };
  }
  const segCount = loop ? waypoints.length : waypoints.length - 1;
  const segLens: number[] = [];
  let totalLen = 0;
  for (let i = 0; i < segCount; i++) {
    const a = waypoints[i];
    const b = waypoints[(i + 1) % waypoints.length];
    const l = Math.max(0.01, Math.hypot(b.x - a.x, b.z - a.z));
    segLens.push(l);
    totalLen += l;
  }
  let d = distanceM;
  let done = false;
  if (loop) {
    d = ((d % totalLen) + totalLen) % totalLen;
  } else if (d >= totalLen) {
    d = totalLen;
    done = true;
  } else if (d < 0) {
    d = 0;
  }
  let acc = 0;
  for (let i = 0; i < segCount; i++) {
    const l = segLens[i];
    if (d <= acc + l || i === segCount - 1) {
      const t = Math.max(0, Math.min(1, (d - acc) / l));
      const a = waypoints[i];
      const b = waypoints[(i + 1) % waypoints.length];
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y !== undefined && b.y !== undefined ? a.y + (b.y - a.y) * t : a.y,
        z: a.z + (b.z - a.z) * t,
        rotY: Math.atan2(-(b.x - a.x), -(b.z - a.z)),
        segmentIdx: i,
        totalLen,
        done,
      };
    }
    acc += l;
  }
  return { x: waypoints[0].x, z: waypoints[0].z, rotY: 0, segmentIdx: 0, totalLen, done };
}

export function sampleRecordedLayer(layer: RecordedLayer, timeSec: number): RecordedFrame | null {
  const frames = layer.frames;
  if (!frames || frames.length === 0) return null;
  if (frames.length === 1) return frames[0];
  const dur = Math.max(0.01, layer.durationSec || frames[frames.length - 1].t || 1);
  const t = ((timeSec % dur) + dur) % dur;
  let lo = 0;
  let hi = frames.length - 1;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = frames[lo];
  const b = frames[hi];
  const span = Math.max(0.0001, b.t - a.t);
  const k = Math.max(0, Math.min(1, (t - a.t) / span));
  return {
    t,
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
    z: a.z + (b.z - a.z) * k,
    rotY: a.rotY + Math.atan2(Math.sin(b.rotY - a.rotY), Math.cos(b.rotY - a.rotY)) * k,
    pitch: (a.pitch ?? 0) + ((b.pitch ?? 0) - (a.pitch ?? 0)) * k,
    roll: (a.roll ?? 0) + ((b.roll ?? 0) - (a.roll ?? 0)) * k,
    speed: (a.speed ?? 0) + ((b.speed ?? 0) - (a.speed ?? 0)) * k,
    horn: a.horn || b.horn,
    lightMode: a.lightMode,
    turnSignal: a.turnSignal,
  };
}
