/**
 * Pure vehicle chassis & suspension kinematics solver (no Three.js dependency).
 * Computes terrain-aligned pitch/roll, mass-class spring-damper heave,
 * acceleration squat & braking dive, cornering body roll (or motorcycle
 * inward counter-lean), subtle idle vibration / road chatter, and radius-aware
 * wheel spin rate.
 */

export type VehicleDynamicsClass =
  | 'supercar'
  | 'sedan'
  | 'suv'
  | 'van'
  | 'truck'
  | 'bus'
  | 'monster'
  | 'tank'
  | 'bike'
  | 'trailer';

export interface VehicleDynamicsProfile {
  kind: VehicleDynamicsClass;
  wheelRadius: number;
  maxSteerRad: number;
  /** Spring stiffness (higher = stiffer, crisper response) */
  springK: number;
  /** Damping ratio coefficient */
  damping: number;
  /** Pitch response to longitudinal acceleration (rad per m/s²) */
  pitchPerAccel: number;
  maxPitchRad: number;
  /** Roll response to lateral acceleration (rad per m/s²). Positive = car outward lean, negative = bike inward lean. */
  rollPerLatAccel: number;
  maxRollRad: number;
  /** Vertical suspension travel limit (meters) */
  maxHeaveM: number;
  /** Amplitude of subtle engine idle vibration */
  idleVibM: number;
  /** Idle vibration angular frequency (rad/s) */
  idleVibFreq: number;
  /** Road surface chatter amplitude at cruising speed */
  roadChatterM: number;
  /** How strongly chassis follows terrain slope (0..1) */
  slopeFollow: number;
}

export const VEHICLE_DYNAMICS_PROFILES: Record<VehicleDynamicsClass, VehicleDynamicsProfile> = {
  supercar: {
    kind: 'supercar',
    wheelRadius: 0.36,
    maxSteerRad: 0.44,
    springK: 68,
    damping: 11.5,
    pitchPerAccel: 0.0055,
    maxPitchRad: 0.075,
    rollPerLatAccel: 0.006,
    maxRollRad: 0.075,
    maxHeaveM: 0.06,
    idleVibM: 0.004,
    idleVibFreq: 42,
    roadChatterM: 0.014,
    slopeFollow: 0.92,
  },
  sedan: {
    kind: 'sedan',
    wheelRadius: 0.4,
    maxSteerRad: 0.48,
    springK: 48,
    damping: 9.2,
    pitchPerAccel: 0.009,
    maxPitchRad: 0.11,
    rollPerLatAccel: 0.011,
    maxRollRad: 0.12,
    maxHeaveM: 0.09,
    idleVibM: 0.005,
    idleVibFreq: 28,
    roadChatterM: 0.018,
    slopeFollow: 0.9,
  },
  suv: {
    kind: 'suv',
    wheelRadius: 0.47,
    maxSteerRad: 0.48,
    springK: 34,
    damping: 7.4,
    pitchPerAccel: 0.012,
    maxPitchRad: 0.14,
    rollPerLatAccel: 0.017,
    maxRollRad: 0.16,
    maxHeaveM: 0.14,
    idleVibM: 0.006,
    idleVibFreq: 24,
    roadChatterM: 0.028,
    slopeFollow: 0.92,
  },
  van: {
    kind: 'van',
    wheelRadius: 0.44,
    maxSteerRad: 0.46,
    springK: 32,
    damping: 7.0,
    pitchPerAccel: 0.013,
    maxPitchRad: 0.14,
    rollPerLatAccel: 0.02,
    maxRollRad: 0.18,
    maxHeaveM: 0.12,
    idleVibM: 0.006,
    idleVibFreq: 22,
    roadChatterM: 0.024,
    slopeFollow: 0.9,
  },
  truck: {
    kind: 'truck',
    wheelRadius: 0.52,
    maxSteerRad: 0.4,
    springK: 24,
    damping: 5.8,
    pitchPerAccel: 0.014,
    maxPitchRad: 0.13,
    rollPerLatAccel: 0.021,
    maxRollRad: 0.16,
    maxHeaveM: 0.15,
    idleVibM: 0.012,
    idleVibFreq: 18,
    roadChatterM: 0.032,
    slopeFollow: 0.88,
  },
  bus: {
    kind: 'bus',
    wheelRadius: 0.52,
    maxSteerRad: 0.36,
    springK: 18,
    damping: 5.2,
    pitchPerAccel: 0.012,
    maxPitchRad: 0.1,
    rollPerLatAccel: 0.024,
    maxRollRad: 0.17,
    maxHeaveM: 0.14,
    idleVibM: 0.009,
    idleVibFreq: 16,
    roadChatterM: 0.022,
    slopeFollow: 0.85,
  },
  monster: {
    kind: 'monster',
    wheelRadius: 0.74,
    maxSteerRad: 0.5,
    springK: 22,
    damping: 4.9,
    pitchPerAccel: 0.018,
    maxPitchRad: 0.2,
    rollPerLatAccel: 0.025,
    maxRollRad: 0.22,
    maxHeaveM: 0.22,
    idleVibM: 0.015,
    idleVibFreq: 20,
    roadChatterM: 0.045,
    slopeFollow: 0.94,
  },
  tank: {
    kind: 'tank',
    wheelRadius: 0.38,
    maxSteerRad: 0.0,
    springK: 52,
    damping: 10.5,
    pitchPerAccel: 0.011,
    maxPitchRad: 0.12,
    rollPerLatAccel: 0.004,
    maxRollRad: 0.05,
    maxHeaveM: 0.05,
    idleVibM: 0.01,
    idleVibFreq: 15,
    roadChatterM: 0.018,
    slopeFollow: 0.95,
  },
  bike: {
    kind: 'bike',
    wheelRadius: 0.43,
    maxSteerRad: 0.52,
    springK: 50,
    damping: 8.6,
    pitchPerAccel: 0.016,
    maxPitchRad: 0.18,
    // Negative = motorcycle counter-leans INTO the turn
    rollPerLatAccel: -0.038,
    maxRollRad: 0.42,
    maxHeaveM: 0.08,
    idleVibM: 0.008,
    idleVibFreq: 38,
    roadChatterM: 0.022,
    slopeFollow: 0.9,
  },
  trailer: {
    kind: 'trailer',
    wheelRadius: 0.48,
    maxSteerRad: 0,
    springK: 26,
    damping: 6.5,
    pitchPerAccel: 0.005,
    maxPitchRad: 0.08,
    rollPerLatAccel: 0.016,
    maxRollRad: 0.14,
    maxHeaveM: 0.11,
    idleVibM: 0,
    idleVibFreq: 0,
    roadChatterM: 0.024,
    slopeFollow: 0.9,
  },
};

export function resolveVehicleProfile(assetId: string): VehicleDynamicsProfile {
  switch (assetId) {
    case 'supercar_svj':
    case 'sport_car':
      return VEHICLE_DYNAMICS_PROFILES.supercar;
    case 'police_car':
      return VEHICLE_DYNAMICS_PROFILES.sedan;
    case 'suv_g63':
    case 'suv_offroad':
    case 'pickup_raptor':
      return VEHICLE_DYNAMICS_PROFILES.suv;
    case 'ambulance':
      return VEHICLE_DYNAMICS_PROFILES.van;
    case 'dump_truck':
    case 'cargo_truck':
    case 'fire_truck':
      return VEHICLE_DYNAMICS_PROFILES.truck;
    case 'city_bus':
      return VEHICLE_DYNAMICS_PROFILES.bus;
    case 'monster_truck':
      return VEHICLE_DYNAMICS_PROFILES.monster;
    case 'tank_mini':
    case 'tank_abrams':
    case 'tank_leopard':
    case 'tank_t90':
    case 'tank_merkava':
      return VEHICLE_DYNAMICS_PROFILES.tank;
    case 'gank_motor':
      return VEHICLE_DYNAMICS_PROFILES.bike;
    case 'farm_tractor':
    case 'heavy_tractor':
      return {
        ...VEHICLE_DYNAMICS_PROFILES.truck,
        wheelRadius: 0.68,
        idleVibM: 0.016,
        idleVibFreq: 14,
        roadChatterM: 0.04,
        springK: 28,
        damping: 6.8,
        maxPitchRad: 0.14,
        maxRollRad: 0.15,
      };
    case 'cargo_trailer':
    case 'farm_trailer':
      return {
        ...VEHICLE_DYNAMICS_PROFILES.trailer,
        wheelRadius: assetId === 'farm_trailer' ? 0.44 : 0.48,
      };
    default:
      return VEHICLE_DYNAMICS_PROFILES.sedan;
  }
}

export interface VehicleChassisState {
  initialized: boolean;
  prevSpeed: number;
  prevYaw: number;
  prevGroundY: number;
  pitch: number;
  pitchVel: number;
  roll: number;
  rollVel: number;
  heave: number;
  heaveVel: number;
  smoothSteer: number;
  wheelAngle: number;
}

export function createVehicleChassisState(): VehicleChassisState {
  return {
    initialized: false,
    prevSpeed: 0,
    prevYaw: 0,
    prevGroundY: 0,
    pitch: 0,
    pitchVel: 0,
    roll: 0,
    rollVel: 0,
    heave: 0,
    heaveVel: 0,
    smoothSteer: 0,
    wheelAngle: 0,
  };
}

export interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

export interface VehicleChassisInput {
  assetId: string;
  speed: number;
  yaw: number;
  groundY: number;
  normal: Vec3Like;
  targetSteer: number;
  clockSec: number;
  dt: number;
  /** Optional unique phase offset so fleet vehicles don't vibrate in lockstep */
  phaseSeed?: number;
  /** Multiplier for external impacts (e.g. jump landing bump) */
  bumpImpulse?: number;
}

export interface VehicleChassisOutput {
  pitch: number;
  roll: number;
  bodyOffsetY: number;
  steerAngle: number;
  wheelAngle: number;
  wheelDelta: number;
  slopePitch: number;
  slopeRoll: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function shortestDeltaRad(prev: number, next: number): number {
  let d = next - prev;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Projects a world-space surface normal onto a vehicle's local forward (-Z rotated by yaw)
 * and right (+X rotated by yaw) axes, returning Three.js rotation.x (pitch) and rotation.z (roll).
 */
export function computeTerrainSlopeAngles(
  normal: Vec3Like,
  yaw: number,
  slopeFollow = 1,
): { slopePitch: number; slopeRoll: number } {
  const nLen = Math.hypot(normal.x, normal.y, normal.z) || 1;
  const nx = normal.x / nLen;
  const ny = Math.max(0.25, normal.y / nLen);
  const nz = normal.z / nLen;

  // Forward (-Z) rotated by Y=yaw -> (-sin(yaw), 0, -cos(yaw))
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  // Right (+X) rotated by Y=yaw -> (cos(yaw), 0, -sin(yaw))
  const rx = Math.cos(yaw);
  const rz = -Math.sin(yaw);

  const nDotF = nx * fx + nz * fz;
  const nDotR = nx * rx + nz * rz;

  // Uphill => normal tilts back => nDotF < 0 => positive rotation.x pitches nose (-Z) up.
  const slopePitch = clamp(-Math.atan2(nDotF, ny) * slopeFollow, -0.45, 0.45);
  // Right slope down => normal tilts right => nDotR > 0 => negative rotation.z tilts right (+X) down.
  const slopeRoll = clamp(-Math.atan2(nDotR, ny) * slopeFollow, -0.45, 0.45);

  return { slopePitch, slopeRoll };
}

/**
 * Steps a single vehicle's realistic chassis suspension, slope tracking, steer smoothing,
 * and radius-scaled wheel rotation.
 */
export function stepVehicleChassis(
  state: VehicleChassisState,
  input: VehicleChassisInput,
): VehicleChassisOutput {
  const profile = resolveVehicleProfile(input.assetId);
  const dt = clamp(input.dt, 0.001, 0.05);
  const phase = input.phaseSeed ?? 0;

  if (!state.initialized) {
    state.initialized = true;
    state.prevSpeed = input.speed;
    state.prevYaw = input.yaw;
    state.prevGroundY = input.groundY;
  }

  // Raw kinematics derivatives (clamped so teleports/spawns don't explode springs)
  const rawAccel = (input.speed - state.prevSpeed) / dt;
  const accel = clamp(rawAccel, -16, 16);

  const yawRate = clamp(shortestDeltaRad(state.prevYaw, input.yaw) / dt, -5, 5);
  // Lateral acceleration (positive when turning left while moving forward)
  const latAccel = clamp(input.speed * yawRate, -18, 18);

  const groundVelY = clamp((input.groundY - state.prevGroundY) / dt, -8, 8);

  // Terrain slope in vehicle's local frame
  const { slopePitch, slopeRoll } = computeTerrainSlopeAngles(
    input.normal,
    input.yaw,
    profile.slopeFollow,
  );

  // Dynamic squat (+pitch on accel) / brake dive (-pitch on decel)
  const dynPitch = clamp(accel * profile.pitchPerAccel, -profile.maxPitchRad, profile.maxPitchRad);
  // Dynamic cornering roll: cars lean outward (-roll on left turn), bikes counter-lean inward (+roll on left turn)
  const dynRoll = clamp(-latAccel * profile.rollPerLatAccel, -profile.maxRollRad, profile.maxRollRad);

  const targetPitch = slopePitch + dynPitch;
  const targetRoll = slopeRoll + dynRoll;

  // Road chatter + subtle engine idle micro-rumble
  const absSpd = Math.abs(input.speed);
  const speedRatio = clamp(absSpd / 24, 0, 1.35);
  const chatter =
    speedRatio > 0.02
      ? (Math.sin(input.clockSec * (11.5 + speedRatio * 9.0) + phase * 3.1) * 0.65 +
          Math.sin(input.clockSec * (23.0 + speedRatio * 14.0) + phase * 7.3) * 0.35) *
        profile.roadChatterM *
        Math.min(1.1, speedRatio)
      : 0;
  const idleVib =
    profile.idleVibM > 0
      ? Math.sin(input.clockSec * profile.idleVibFreq + phase * 5.7) *
        profile.idleVibM *
        (1 - clamp(speedRatio, 0, 0.7))
      : 0;
  const pitchChatter = chatter * 0.45;
  const rollChatter = chatter * 0.32 * Math.cos(input.clockSec * 9.2 + phase * 2.1);

  // Vertical spring-damper heave excited by ground elevation changes and bumps
  const targetHeave = clamp(chatter * 0.8 + idleVib, -profile.maxHeaveM, profile.maxHeaveM);
  const bumpForce = clamp(-groundVelY * 0.85, -4.5, 4.5);
  const heaveAcc = (targetHeave - state.heave) * profile.springK - state.heaveVel * profile.damping + bumpForce;
  if (input.bumpImpulse) {
    state.heaveVel += input.bumpImpulse;
  }
  state.heaveVel += heaveAcc * dt;
  state.heave = clamp(state.heave + state.heaveVel * dt, -profile.maxHeaveM, profile.maxHeaveM);

  // Angular spring-damper for pitch & roll
  const angK = profile.springK * 0.95;
  const angD = profile.damping * 1.15;

  const pitchAcc = (targetPitch + pitchChatter - state.pitch) * angK - state.pitchVel * angD;
  state.pitchVel += pitchAcc * dt;
  state.pitch = clamp(state.pitch + state.pitchVel * dt, -0.55, 0.55);

  const rollAcc = (targetRoll + rollChatter - state.roll) * angK - state.rollVel * angD;
  state.rollVel += rollAcc * dt;
  state.roll = clamp(state.roll + state.rollVel * dt, -0.55, 0.55);

  // Smooth steering angle with speed-sensitive high-speed attenuation
  const steerLimit = profile.maxSteerRad * (1 - clamp(absSpd / 55, 0, 0.42));
  const clampedSteer = clamp(input.targetSteer, -steerLimit, steerLimit);
  state.smoothSteer += (clampedSteer - state.smoothSteer) * (1 - Math.exp(-13 * dt));

  // Radius-accurate wheel spin (smaller tires spin faster at same linear speed)
  const wheelDelta = (input.speed * dt) / Math.max(0.2, profile.wheelRadius);
  state.wheelAngle += wheelDelta;

  state.prevSpeed = input.speed;
  state.prevYaw = input.yaw;
  state.prevGroundY = input.groundY;

  return {
    pitch: state.pitch,
    roll: state.roll,
    bodyOffsetY: state.heave,
    steerAngle: state.smoothSteer,
    wheelAngle: state.wheelAngle,
    wheelDelta,
    slopePitch,
    slopeRoll,
  };
}
