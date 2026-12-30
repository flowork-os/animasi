import type { Vec3 } from '../types.ts';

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
  grounded?: boolean;
  jumpCooldown?: number;
  wheelSpin: number;
  isReversing?: boolean;
}

export function computeCirclePush(
  a: { x: number; z: number },
  ar: number,
  b: { x: number; z: number },
  br: number,
): { colliding: boolean; nx: number; nz: number; overlap: number; pushX: number; pushZ: number } {
  const dx = b.x - a.x, dz = b.z - a.z;
  const dist = Math.hypot(dx, dz), minDist = ar + br;
  if (dist >= minDist) return { colliding: false, nx: 0, nz: 0, overlap: 0, pushX: 0, pushZ: 0 };
  const nx = dist > 0.0001 ? dx / dist : 1;
  const nz = dist > 0.0001 ? dz / dist : 0;
  const overlap = minDist - dist;
  return { colliding: true, nx, nz, overlap, pushX: -nx * overlap, pushZ: -nz * overlap };
}

export function stepGroundJump(
  y: number,
  vyOrGroundY: number,
  groundYOrVy: number,
  dtOrWantJump: number | boolean,
  gravityOrDt = 28,
  jumpImpulse = VEHICLE_JUMP_IMPULSE,
): { y: number; verticalVel: number; vy: number; grounded: boolean; justJumped: boolean; justLanded: boolean; heightAboveGround: number } {
  const isRich = typeof dtOrWantJump === 'boolean';
  const groundY = isRich ? vyOrGroundY : groundYOrVy;
  let nextVy = isRich ? groundYOrVy : vyOrGroundY;
  const dt = isRich ? gravityOrDt : (dtOrWantJump as number);
  const gravity = isRich ? 28 : gravityOrDt;
  const wasGrounded = y <= groundY + 0.06;
  let justJumped = false;
  if (isRich && dtOrWantJump && wasGrounded && nextVy <= 0.1) { nextVy = jumpImpulse; justJumped = true; }
  nextVy -= gravity * dt;
  const nextY = y + nextVy * dt;
  if (nextY <= groundY) {
    return { y: groundY, verticalVel: 0, vy: 0, grounded: true, justJumped, justLanded: !wasGrounded && !justJumped, heightAboveGround: 0 };
  }
  return { y: nextY, verticalVel: nextVy, vy: nextVy, grounded: false, justJumped, justLanded: false, heightAboveGround: Math.max(0, nextY - groundY) };
}

export function stepVehicleKinematics(
  state: VehicleDynState,
  input: { throttle: number; steer: number; brake?: boolean; jump?: boolean; handbrake?: boolean },
  optsOrMaxSpeed: { maxSpeed: number; accel?: number; drag?: number; turnRate?: number; groundY: number; dt: number; halfSize?: number; boundsHalf?: number } | number,
  dtArg?: number,
  boundsArg?: number,
): VehicleDynState {
  const opts = typeof optsOrMaxSpeed === 'number'
    ? { maxSpeed: optsOrMaxSpeed, dt: dtArg ?? 0.016, groundY: state.position.y, boundsHalf: boundsArg }
    : optsOrMaxSpeed;
  const dt = Math.min(0.05, Math.max(0, opts.dt));
  const maxSpeed = Math.max(4, opts.maxSpeed);
  let speed = state.speed + input.throttle * (opts.accel ?? maxSpeed * 1.45) * dt;
  if (input.brake || input.handbrake) speed *= Math.max(0, 1 - 6.5 * dt);
  else if (Math.abs(input.throttle) < 0.05) speed *= Math.max(0, 1 - (opts.drag ?? 2.8) * dt);
  speed = Math.max(-maxSpeed * 0.45, Math.min(maxSpeed, speed));
  if (Math.abs(speed) < 0.05 && Math.abs(input.throttle) < 0.05) speed = 0;

  const steerFactor = Math.min(1, Math.abs(speed) / 4.5) * (speed >= 0 ? 1 : -1);
  const rotationY = state.rotationY - input.steer * (opts.turnRate ?? 2.2) * steerFactor * dt;
  let x = state.position.x + (-Math.sin(rotationY)) * speed * dt;
  let z = state.position.z + (-Math.cos(rotationY)) * speed * dt;
  const lim = opts.boundsHalf ?? opts.halfSize ?? 0;
  if (lim > 0) { x = Math.max(-lim, Math.min(lim, x)); z = Math.max(-lim, Math.min(lim, z)); }

  let verticalVel = state.verticalVel ?? 0, grounded = state.grounded ?? true;
  let jumpCooldown = Math.max(0, (state.jumpCooldown ?? 0) - dt);
  if (input.jump && grounded && jumpCooldown <= 0) { verticalVel = VEHICLE_JUMP_IMPULSE; grounded = false; jumpCooldown = 0.45; }
  const j = stepGroundJump(state.position.y, verticalVel, opts.groundY, dt);
  return {
    position: { x, y: j.y, z }, rotationY, speed,
    steerAngle: input.steer * 0.42, pitch: state.pitch * (1 - Math.min(1, dt * 6)),
    roll: -input.steer * steerFactor * 0.06, verticalVel: j.verticalVel,
    grounded: j.grounded, jumpCooldown,
    wheelSpin: (state.wheelSpin ?? 0) + speed * dt * 1.15, isReversing: speed < -0.5,
  };
}

export function stepAircraftKinematics(
  state: VehicleDynState,
  input: { throttle: number; steer: number; ascend?: number; climb?: number; brake?: boolean; hover?: boolean },
  optsOrMaxSpeed: { maxSpeed: number; groundY: number; dt: number; boundsHalf?: number; isHeli?: boolean } | number,
  groundYArg?: number,
  hoverArg?: boolean,
  dtArg?: number,
  boundsArg?: number,
): VehicleDynState {
  const opts = typeof optsOrMaxSpeed === 'number'
    ? { maxSpeed: optsOrMaxSpeed, groundY: groundYArg ?? 0, dt: dtArg ?? 0.016, boundsHalf: boundsArg, isHeli: hoverArg }
    : optsOrMaxSpeed;
  const dt = Math.min(0.05, Math.max(0, opts.dt));
  const ascend = input.ascend ?? input.climb ?? 0;
  const nextSpeed = Math.max(0, Math.min(opts.maxSpeed, state.speed + input.throttle * opts.maxSpeed * 0.75 * dt - (Math.abs(input.throttle) < 0.05 ? state.speed * 0.55 * dt : 0)));
  const rotationY = state.rotationY - input.steer * 1.65 * dt;
  let x = state.position.x + (-Math.sin(rotationY)) * nextSpeed * dt;
  let z = state.position.z + (-Math.cos(rotationY)) * nextSpeed * dt;
  const lim = opts.boundsHalf ?? 0;
  if (lim > 0) { x = Math.max(-lim, Math.min(lim, x)); z = Math.max(-lim, Math.min(lim, z)); }
  const y = Math.max(opts.groundY, Math.min(120, state.position.y + ascend * 18 * dt));
  return {
    ...state, position: { x, y, z }, rotationY, speed: nextSpeed,
    pitch: Math.max(-0.4, Math.min(0.4, ascend * 0.25)),
    roll: Math.max(-0.55, Math.min(0.55, -input.steer * 0.35)),
    verticalVel: ascend * 18, grounded: y <= opts.groundY + 0.05,
  };
}

export function stepTrailerHitch(
  tractorPos: Vec3,
  tractorRotY: number,
  trailerPosOrHalfZ: Vec3 | number,
  trailerRotYOrPos: number | Vec3,
  hitchDistOrRotY = 6.2,
  groundYOrHalfZ = 0,
  groundYArg?: number,
): { position: Vec3; rotationY: number } {
  const hasHalfZ = typeof trailerPosOrHalfZ === 'number';
  const trailerPos = (hasHalfZ ? trailerRotYOrPos : trailerPosOrHalfZ) as Vec3;
  const trailerRotY = hasHalfZ ? hitchDistOrRotY : (trailerRotYOrPos as number);
  const hitchDist = hasHalfZ ? (trailerPosOrHalfZ + groundYOrHalfZ + 1.2) : hitchDistOrRotY;
  const groundY = hasHalfZ ? (groundYArg ?? 0) : groundYOrHalfZ;
  const anchorX = tractorPos.x + Math.sin(tractorRotY) * (hitchDist * 0.45);
  const anchorZ = tractorPos.z + Math.cos(tractorRotY) * (hitchDist * 0.45);
  const dx = anchorX - trailerPos.x, dz = anchorZ - trailerPos.z;
  const dist = Math.hypot(dx, dz) || 0.001;
  const nextRotY = Math.atan2(-dx, -dz), targetLen = hitchDist * 0.55;
  if (dist > targetLen) {
    return {
      position: { x: anchorX - (dx / dist) * targetLen, y: groundY, z: anchorZ - (dz / dist) * targetLen },
      rotationY: Number.isFinite(nextRotY) ? nextRotY : trailerRotY,
    };
  }
  return { position: { x: trailerPos.x, y: groundY, z: trailerPos.z }, rotationY: trailerRotY };
}
