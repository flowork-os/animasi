/**
 * Thin re-export barrel for `eduPhaseMachine` nano-modules (doc/goldenrules.md Bagian 0).
 */
export {
  PHASE_TIMING_PRESETS,
  type AutoEduMachineState,
  type AutoEduPhase,
  type AutoEduPhaseEvent,
  type PhaseTimingConfig,
} from './eduPhaseMachine/types.ts';

export {
  createAutoEduMachine,
  estimateEpisodeDurationSec,
  getEpisodeProgress,
  getPhaseProgress,
  setAutoEduPaused,
  startAutoEduMachine,
  stepAutoEduMachine,
} from './eduPhaseMachine/machine.ts';
