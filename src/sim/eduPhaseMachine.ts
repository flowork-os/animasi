import type {
  AutoEduSingleModeId,
  EpisodeFormatPreset,
  EpisodeSpec,
} from './eduAutoDirector.ts';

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
  lastCountdownTick: number; // 0 when none emitted in this round
}

const ROUND_PHASES: AutoEduPhase[] = [
  'SETUP',
  'ACTION',
  'COUNTDOWN',
  'REVEAL',
  'CELEBRATE',
];

export function estimateEpisodeDurationSec(
  roundCount: number,
  timing: PhaseTimingConfig,
): number {
  const safeRounds = Math.max(1, roundCount);
  const perRound =
    timing.setupSec +
    timing.actionSec +
    timing.countdownSec +
    timing.revealSec +
    timing.celebrateSec;
  return Number((timing.hookSec + safeRounds * perRound + timing.ctaSec).toFixed(2));
}

function getPhaseDuration(phase: AutoEduPhase, timing: PhaseTimingConfig): number {
  switch (phase) {
    case 'HOOK':
      return timing.hookSec;
    case 'SETUP':
      return timing.setupSec;
    case 'ACTION':
      return timing.actionSec;
    case 'COUNTDOWN':
      return timing.countdownSec;
    case 'REVEAL':
      return timing.revealSec;
    case 'CELEBRATE':
      return timing.celebrateSec;
    case 'CTA':
      return timing.ctaSec;
    default:
      return 0;
  }
}

function resolveSubModeForRound(
  activeModes: readonly AutoEduSingleModeId[],
  roundIndex: number,
): AutoEduSingleModeId {
  if (activeModes.length === 0) return 'guess_sound';
  return activeModes[Math.abs(roundIndex) % activeModes.length];
}

export function createAutoEduMachine(
  spec: Pick<EpisodeSpec, 'format' | 'roundCount' | 'activeModes'>,
  timingOverride?: Partial<PhaseTimingConfig>,
): AutoEduMachineState {
  const timing: PhaseTimingConfig = {
    ...PHASE_TIMING_PRESETS[spec.format],
    ...timingOverride,
  };
  const roundCount = Math.max(1, spec.roundCount);
  const activeModes = spec.activeModes.length > 0 ? [...spec.activeModes] : ['guess_sound' as AutoEduSingleModeId];
  return {
    phase: 'IDLE',
    paused: false,
    format: spec.format,
    timing,
    roundCount,
    roundIndex: 0,
    activeModes,
    activeSubMode: resolveSubModeForRound(activeModes, 0),
    phaseElapsedSec: 0,
    phaseDurationSec: 0,
    totalElapsedSec: 0,
    estimatedTotalSec: estimateEpisodeDurationSec(roundCount, timing),
    lastCountdownTick: 0,
  };
}

export function startAutoEduMachine(
  state: AutoEduMachineState,
): { state: AutoEduMachineState; events: AutoEduPhaseEvent[] } {
  const next: AutoEduMachineState = {
    ...state,
    phase: 'HOOK',
    paused: false,
    roundIndex: 0,
    activeSubMode: resolveSubModeForRound(state.activeModes, 0),
    phaseElapsedSec: 0,
    phaseDurationSec: state.timing.hookSec,
    totalElapsedSec: 0,
    lastCountdownTick: 0,
  };
  return {
    state: next,
    events: [
      {
        type: 'phase_enter',
        phase: 'HOOK',
        roundIndex: 0,
        activeSubMode: next.activeSubMode,
      },
    ],
  };
}

export function setAutoEduPaused(
  state: AutoEduMachineState,
  paused: boolean,
): AutoEduMachineState {
  return { ...state, paused };
}

/**
 * Advances the automatic episode phase machine by `dtSec`.
 * Emits exact lifecycle & `3 -> 2 -> 1` countdown events without touching timers or DOM.
 */
export function stepAutoEduMachine(
  state: AutoEduMachineState,
  dtSec: number,
): { state: AutoEduMachineState; events: AutoEduPhaseEvent[] } {
  if (state.paused || state.phase === 'IDLE' || state.phase === 'DONE' || dtSec <= 0) {
    return { state, events: [] };
  }

  const events: AutoEduPhaseEvent[] = [];
  let next: AutoEduMachineState = { ...state };
  let remaining = dtSec;
  let guard = 0;

  while (remaining > 0 && next.phase !== 'DONE' && guard < 32) {
    guard += 1;
    const leftInPhase = Math.max(0, next.phaseDurationSec - next.phaseElapsedSec);
    const step = Math.min(remaining, leftInPhase);
    next.phaseElapsedSec += step;
    next.totalElapsedSec += step;
    remaining -= step;

    // Emit crisp 3 -> 2 -> 1 countdown ticks during COUNTDOWN phase
    if (next.phase === 'COUNTDOWN' && next.phaseDurationSec > 0) {
      const timeLeft = Math.max(0.0001, next.phaseDurationSec - next.phaseElapsedSec);
      const frac = timeLeft / next.phaseDurationSec;
      const tickVal: 3 | 2 | 1 = frac > 2 / 3 ? 3 : frac > 1 / 3 ? 2 : 1;
      if (next.lastCountdownTick === 0 || tickVal < next.lastCountdownTick) {
        next.lastCountdownTick = tickVal;
        events.push({
          type: 'countdown_tick',
          phase: 'COUNTDOWN',
          roundIndex: next.roundIndex,
          activeSubMode: next.activeSubMode,
          countdownValue: tickVal,
        });
      }
    }

    if (next.phaseElapsedSec + 1e-6 >= next.phaseDurationSec) {
      next = advanceToNextPhase(next, events);
    }
  }

  return { state: next, events };
}

function advanceToNextPhase(
  state: AutoEduMachineState,
  events: AutoEduPhaseEvent[],
): AutoEduMachineState {
  let nextPhase: AutoEduPhase = 'DONE';
  let nextRound = state.roundIndex;

  if (state.phase === 'HOOK') {
    nextPhase = 'SETUP';
    nextRound = 0;
  } else if (state.phase === 'CTA') {
    nextPhase = 'DONE';
  } else {
    const idx = ROUND_PHASES.indexOf(state.phase);
    if (idx >= 0 && idx < ROUND_PHASES.length - 1) {
      nextPhase = ROUND_PHASES[idx + 1];
    } else if (state.roundIndex + 1 < state.roundCount) {
      nextRound = state.roundIndex + 1;
      nextPhase = 'SETUP';
    } else {
      nextPhase = 'CTA';
    }
  }

  const activeSubMode = resolveSubModeForRound(state.activeModes, nextRound);
  const next: AutoEduMachineState = {
    ...state,
    phase: nextPhase,
    roundIndex: nextRound,
    activeSubMode,
    phaseElapsedSec: 0,
    phaseDurationSec: getPhaseDuration(nextPhase, state.timing),
    lastCountdownTick: 0,
  };

  if (nextPhase === 'SETUP') {
    events.push({
      type: 'round_start',
      phase: nextPhase,
      roundIndex: nextRound,
      activeSubMode,
    });
  }
  events.push({
    type: nextPhase === 'DONE' ? 'episode_complete' : 'phase_enter',
    phase: nextPhase,
    roundIndex: nextRound,
    activeSubMode,
  });

  return next;
}

/** Normalized 0..1 progress of the current phase. */
export function getPhaseProgress(state: AutoEduMachineState): number {
  if (state.phaseDurationSec <= 0) return state.phase === 'DONE' ? 1 : 0;
  return Math.max(0, Math.min(1, state.phaseElapsedSec / state.phaseDurationSec));
}

/** Normalized 0..1 progress across the entire episode. */
export function getEpisodeProgress(state: AutoEduMachineState): number {
  if (state.phase === 'DONE') return 1;
  if (state.estimatedTotalSec <= 0) return 0;
  return Math.max(0, Math.min(1, state.totalElapsedSec / state.estimatedTotalSec));
}
