import type { EngineSoundClass } from '../types.ts';
import type { StepSoundProfile, VehicleMotionSoundProfile } from './types.ts';
import { EMERGENCY_AND_CAR_SOUNDS } from './emergencyAndCars.ts';
import { HEAVY_AND_TRAILER_SOUNDS } from './heavyAndTrailers.ts';
import { TANK_AND_AIRCRAFT_SOUNDS } from './tanksAndAircraft.ts';
import { CHARACTER_STEP_PROFILES } from './characterSteps.ts';
import { ANIMAL_STEP_PROFILES_A } from './animalStepsA.ts';
import { ANIMAL_STEP_PROFILES_B } from './animalStepsB.ts';

export const VEHICLE_MOVEMENT_SOUNDS: Record<string, VehicleMotionSoundProfile> = {
  ...EMERGENCY_AND_CAR_SOUNDS,
  ...HEAVY_AND_TRAILER_SOUNDS,
  ...TANK_AND_AIRCRAFT_SOUNDS,
};

export const STEP_SOUND_PROFILES: Record<string, StepSoundProfile> = {
  ...CHARACTER_STEP_PROFILES,
  ...ANIMAL_STEP_PROFILES_A,
  ...ANIMAL_STEP_PROFILES_B,
};

export const TRACKED_VEHICLE_SOUND_IDS = Object.keys(VEHICLE_MOVEMENT_SOUNDS);
export const TRACKED_STEP_SOUND_IDS = Object.keys(STEP_SOUND_PROFILES);

/** Fallback generic vehicle profile mapped from legacy EngineSoundClass. */
export function getFallbackVehicleSoundProfile(cls: EngineSoundClass): VehicleMotionSoundProfile {
  if (cls === 'truck') return VEHICLE_MOVEMENT_SOUNDS.cargo_truck;
  if (cls === 'tractor') return VEHICLE_MOVEMENT_SOUNDS.farm_tractor;
  if (cls === 'aircraft') return VEHICLE_MOVEMENT_SOUNDS.prop_plane;
  if (cls === 'heli') return VEHICLE_MOVEMENT_SOUNDS.helicopter;
  return VEHICLE_MOVEMENT_SOUNDS.sport_car;
}

/** Resolve the exact per-object movement/engine sound profile, with safe fallback to EngineSoundClass. */
export function resolveVehicleMovementSound(
  assetId: string | null | undefined,
  fallbackClass: EngineSoundClass = 'sedan',
): VehicleMotionSoundProfile {
  if (assetId && VEHICLE_MOVEMENT_SOUNDS[assetId]) {
    return VEHICLE_MOVEMENT_SOUNDS[assetId];
  }
  return getFallbackVehicleSoundProfile(fallbackClass);
}

/** Resolve the exact per-object footstep/hoof/paw sound profile for characters & animals. */
export function resolveStepSoundProfile(
  assetId: string | null | undefined,
): StepSoundProfile | null {
  if (!assetId) return null;
  return STEP_SOUND_PROFILES[assetId] ?? null;
}

/** Compute instantaneous oscillator/filter/gain targets for a moving vehicle at a given speed ratio. */
export function computeVehicleAudioParams(
  profile: VehicleMotionSoundProfile,
  speedAbs: number,
  maxSpeed: number,
): {
  ratio: number;
  freq: number;
  subFreq: number;
  filterFreq: number;
  gain: number;
  whineFreq: number;
  whineGain: number;
  noiseFreq: number;
  noiseGain: number;
  pulseIntervalSec: number;
} {
  const safeMax = Math.max(5, maxSpeed);
  const absSpd = Math.abs(speedAbs);
  const ratio = Math.max(0, Math.min(1.4, absSpd / safeMax));
  const freq = profile.baseFreq + (profile.maxFreq - profile.baseFreq) * ratio;
  const subFreq = freq * profile.subRatio;
  const filterFreq = profile.filterBase + ratio * profile.filterSpan;
  const pBase = profile.pulseIntervalBase ?? 0.35;
  const pMin = profile.pulseIntervalMin ?? 0.12;
  const pulseIntervalSec = Math.max(pMin, pBase - (pBase - pMin) * Math.min(1, ratio));
  if (absSpd < 0.25) {
    return {
      ratio: 0,
      freq,
      subFreq,
      filterFreq,
      gain: 0,
      whineFreq: profile.whineFreqBase ?? 0,
      whineGain: 0,
      noiseFreq: profile.noiseFreqBase ?? 420,
      noiseGain: 0,
      pulseIntervalSec,
    };
  }
  const speedFade = Math.min(1, (absSpd - 0.25) / 1.4);
  const gain = (0.028 + ratio * 0.175) * profile.gainScale * speedFade;
  const whineFreq = (profile.whineFreqBase ?? 0) + ratio * (profile.whineFreqSpan ?? 0);
  const whineGain = (profile.whineGain ?? 0) * (0.18 + Math.min(1.1, ratio) * 0.82) * speedFade;
  const noiseFreq = (profile.noiseFreqBase ?? 420) + ratio * (profile.noiseFreqSpan ?? 0);
  const noiseGain = (profile.noiseMix ?? 0) * (0.08 + Math.min(1.1, ratio) * 0.92) * speedFade;
  return {
    ratio,
    freq,
    subFreq,
    filterFreq,
    gain,
    whineFreq,
    whineGain,
    noiseFreq,
    noiseGain,
    pulseIntervalSec,
  };
}

/** Compute footstep / hoof / paw trigger interval that tightens naturally with movement speed. */
export function resolveStepIntervalSec(
  profile: StepSoundProfile,
  speedAbs: number,
  maxSpeed: number,
): number {
  const safeMax = Math.max(3, maxSpeed);
  const norm = Math.max(0, Math.min(1, Math.abs(speedAbs) / safeMax));
  return Math.max(
    profile.minIntervalSec,
    profile.baseIntervalSec - (profile.baseIntervalSec - profile.minIntervalSec) * norm,
  );
}
