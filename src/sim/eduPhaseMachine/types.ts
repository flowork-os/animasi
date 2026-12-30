import type { AutoEduSingleModeId, EpisodeFormatPreset } from '../eduAutoDirector.ts';

export type AutoEduPhase =
  | 'IDLE'
  | 'HOOK'
  | 'SETUP'
  | 'ACTION'
  | 'COUNTDOWN'
  | 'REVEAL'
  | 'CELEBRATE'
  | 'CTA'
  | 'DONE';

export interface PhaseTimingConfig {
  hookSec: number;
  setupSec: number;
  actionSec: number;
  countdownSec: number;
  revealSec: number;
  celebrateSec: number;
  ctaSec: number;
}

export const PHASE_TIMING_PRESETS: Record<EpisodeFormatPreset, PhaseTimingConfig> = {
  // Fast high-retention pacing targeting ~35–55 seconds for YouTube Shorts (9:16)
  short_9_16: {
    hookSec: 2.2,
    setupSec: 1.4,
    actionSec: 3.0,
    countdownSec: 3.0,
    revealSec: 2.2,
    celebrateSec: 1.4,
    ctaSec: 2.4,
  },
  // Comfortable relaxed pacing for YouTube Long-Form (16:9)
  long_16_9: {
    hookSec: 3.6,
    setupSec: 2.4,
    actionSec: 5.5,
    countdownSec: 3.0,
    revealSec: 3.8,
    celebrateSec: 2.4,
    ctaSec: 4.5,
  },
};

export interface AutoEduPhaseEvent {
  type:
    | 'phase_enter'
    | 'round_start'
    | 'countdown_tick'
    | 'episode_complete';
  phase: AutoEduPhase;
  roundIndex: number;
  activeSubMode: AutoEduSingleModeId;
  countdownValue?: 3 | 2 | 1;
}

export interface AutoEduMachineState {
  phase: AutoEduPhase;
  paused: boolean;
  format: EpisodeFormatPreset;
  timing: PhaseTimingConfig;
  roundCount: number;
  roundIndex: number;
  activeModes: AutoEduSingleModeId[];
  activeSubMode: AutoEduSingleModeId;
  phaseElapsedSec: number;
  phaseDurationSec: number;
  totalElapsedSec: number;
  estimatedTotalSec: number;
  lastCountdownTick: number;
}
