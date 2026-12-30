/**
 * Thin re-export barrel for `movementSounds` nano-modules (doc/goldenrules.md Bagian 0).
 * Keeps 100% backwards-compatible imports across the codebase while every
 * implementation file remains single-purpose and <= 200 lines.
 */
export type {
  EmergencySirenKind,
  StepSoundProfile,
  StepSoundStyle,
  VehicleMotionSoundProfile,
  VehiclePulseKind,
} from './movementSounds/types.ts';

export {
  computeVehicleAudioParams,
  getFallbackVehicleSoundProfile,
  resolveStepIntervalSec,
  resolveStepSoundProfile,
  resolveVehicleMovementSound,
  STEP_SOUND_PROFILES,
  TRACKED_STEP_SOUND_IDS,
  TRACKED_VEHICLE_SOUND_IDS,
  VEHICLE_MOVEMENT_SOUNDS,
} from './movementSounds/resolvers.ts';
