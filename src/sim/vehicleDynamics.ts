export interface VehicleDynamicsProfile {
  wheelbase: number;
  wheelRadius: number;
  idleVibM: number;
  maxSteerRad: number;
  suspensionStiffness: number;
  suspensionDamping: number;
  bodyPitchGain: number;
  bodyRollGain: number;
  maxTiltRad: number;
}

export interface VehicleChassisState {
  pitch: number;
  roll: number;
  pitchVel: number;
  rollVel: number;
  heave: number;
  heaveVel: number;
  bodyOffsetY: number;
  wheelAngle: number;
  wheelSpin: number;
  wheelDelta: number;
  steerAngle: number;
  prevSpeed: number;
}

export interface VehicleChassisStepInput {
  assetId: string;
  speed: number;
  yaw?: number;
  groundY?: number;
  normal?: { x: number; y: number; z: number };
  targetSteer?: number;
  clockSec?: number;
  dt: number;
  phaseSeed?: number;
}

export function resolveVehicleProfile(assetId: string): VehicleDynamicsProfile {
  if (assetId.includes('tractor')) {
    return { wheelbase: 3.1, wheelRadius: 0.92, idleVibM: 0.028, maxSteerRad: 0.5, suspensionStiffness: 34, suspensionDamping: 6.2, bodyPitchGain: 0.042, bodyRollGain: 0.072, maxTiltRad: 0.2 };
  }
  if (assetId.includes('monster')) {
    return { wheelbase: 3.6, wheelRadius: 1.05, idleVibM: 0.022, maxSteerRad: 0.48, suspensionStiffness: 28, suspensionDamping: 5.5, bodyPitchGain: 0.045, bodyRollGain: 0.085, maxTiltRad: 0.22 };
  }
  if (assetId.includes('dump') || assetId.includes('cargo')) {
    return { wheelbase: 3.5, wheelRadius: 0.62, idleVibM: 0.018, maxSteerRad: 0.45, suspensionStiffness: 32, suspensionDamping: 6.5, bodyPitchGain: 0.04, bodyRollGain: 0.075, maxTiltRad: 0.19 };
  }
  if (assetId.includes('sport') || assetId.includes('supercar')) {
    return { wheelbase: 2.7, wheelRadius: 0.36, idleVibM: 0.008, maxSteerRad: 0.42, suspensionStiffness: 58, suspensionDamping: 9.2, bodyPitchGain: 0.025, bodyRollGain: 0.032, maxTiltRad: 0.1 };
  }
  if (assetId.includes('tank')) {
    return { wheelbase: 3.8, wheelRadius: 0.5, idleVibM: 0.025, maxSteerRad: 0.22, suspensionStiffness: 40, suspensionDamping: 8.5, bodyPitchGain: 0.03, bodyRollGain: 0.025, maxTiltRad: 0.09 };
  }
  return { wheelbase: 2.9, wheelRadius: 0.42, idleVibM: 0.008, maxSteerRad: 0.46, suspensionStiffness: 42, suspensionDamping: 7.4, bodyPitchGain: 0.032, bodyRollGain: 0.052, maxTiltRad: 0.14 };
}

export function createVehicleChassisState(): VehicleChassisState {
  return {
    pitch: 0,
    roll: 0,
    pitchVel: 0,
    rollVel: 0,
    heave: 0,
    heaveVel: 0,
    bodyOffsetY: 0,
    wheelAngle: 0,
    wheelSpin: 0,
    wheelDelta: 0,
    steerAngle: 0,
    prevSpeed: 0,
  };
}

export function stepVehicleChassis(
  state: VehicleChassisState,
  input: VehicleChassisStepInput,
): VehicleChassisState {
  const profile = resolveVehicleProfile(input.assetId);
  const safeDt = Math.min(0.05, Math.max(0.001, input.dt));
  const accel = (input.speed - state.prevSpeed) / safeDt;
  const steer = input.targetSteer ?? 0;
  const vib = Math.sin((input.clockSec ?? 0) * 28 + (input.phaseSeed ?? 0)) * profile.idleVibM;

  let slopePitch = 0;
  let slopeRoll = 0;
  if (input.normal) {
    const yaw = input.yaw ?? 0;
    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);
    slopePitch = -(input.normal.x * fx + input.normal.z * fz) * 0.6;
    slopeRoll = (input.normal.x * rx + input.normal.z * rz) * 0.6;
  }

  const targetPitch = Math.max(-profile.maxTiltRad, Math.min(profile.maxTiltRad, slopePitch - accel * profile.bodyPitchGain * 0.08));
  const targetRoll = Math.max(-profile.maxTiltRad, Math.min(profile.maxTiltRad, slopeRoll - steer * Math.min(1, Math.abs(input.speed) / 8) * profile.bodyRollGain * 2.2));
  const pitchAcc = (targetPitch - state.pitch) * profile.suspensionStiffness - state.pitchVel * profile.suspensionDamping;
  const rollAcc = (targetRoll - state.roll) * profile.suspensionStiffness - state.rollVel * profile.suspensionDamping;
  const heaveAcc = (vib - state.heave) * profile.suspensionStiffness - state.heaveVel * profile.suspensionDamping;

  state.pitchVel += pitchAcc * safeDt;
  state.rollVel += rollAcc * safeDt;
  state.heaveVel += heaveAcc * safeDt;
  state.pitch += state.pitchVel * safeDt;
  state.roll += state.rollVel * safeDt;
  state.heave += state.heaveVel * safeDt;
  state.bodyOffsetY = state.heave;
  state.steerAngle += (steer - state.steerAngle) * Math.min(1, safeDt * 10);
  const deltaSpin = (input.speed * safeDt) / Math.max(0.2, profile.wheelRadius);
  state.wheelAngle += deltaSpin;
  state.wheelSpin += deltaSpin;
  state.wheelDelta = deltaSpin;
  state.prevSpeed = input.speed;
  return state;
}
