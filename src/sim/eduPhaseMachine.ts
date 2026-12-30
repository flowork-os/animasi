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

export interface AutoEduEvent {
  type: 'round_start' | 'phase_enter' | 'countdown_tick' | 'episode_done';
  phase: AutoEduPhase;
  roundIndex: number;
  countdownValue?: 0 | 1 | 2 | 3;
}

export interface AutoEduMachineConfig {
  format?: 'short_9_16' | 'long_16_9';
  roundCount: number;
  activeModes?: string[];
}

export interface AutoEduMachineState {
  phase: AutoEduPhase;
  format: 'short_9_16' | 'long_16_9';
  activeModes: string[];
  roundIndex: number;
  totalRounds: number;
  phaseElapsedSec: number;
  phaseDurationSec: number;
  totalElapsedSec: number;
  lastCountdownTick: 0 | 1 | 2 | 3;
  paused: boolean;
  active: boolean;
  finished: boolean;
}

const PHASE_DURATIONS: Record<AutoEduPhase, number> = {
  IDLE: 0,
  HOOK: 1.8,
  SETUP: 2.2,
  ACTION: 3.4,
  COUNTDOWN: 3.2,
  REVEAL: 2.8,
  CELEBRATE: 1.8,
  CTA: 2.2,
  DONE: 0,
};

export function createAutoEduMachine(
  configOrRounds: AutoEduMachineConfig | number = 5,
): AutoEduMachineState {
  const cfg: AutoEduMachineConfig =
    typeof configOrRounds === 'number'
      ? { roundCount: configOrRounds, format: 'short_9_16', activeModes: ['guess_sound'] }
      : configOrRounds;
  return {
    phase: 'IDLE',
    format: cfg.format ?? 'short_9_16',
    activeModes: cfg.activeModes ?? ['guess_sound'],
    roundIndex: 0,
    totalRounds: Math.max(1, cfg.roundCount),
    phaseElapsedSec: 0,
    phaseDurationSec: 0,
    totalElapsedSec: 0,
    lastCountdownTick: 0,
    paused: false,
    active: false,
    finished: false,
  };
}

export function startAutoEduMachine(
  stateOrRounds: AutoEduMachineState | number = 5,
): { state: AutoEduMachineState; events: AutoEduEvent[] } {
  const base =
    typeof stateOrRounds === 'number' ? createAutoEduMachine(stateOrRounds) : stateOrRounds;
  const next: AutoEduMachineState = {
    ...base,
    phase: 'HOOK',
    roundIndex: 0,
    phaseElapsedSec: 0,
    phaseDurationSec: PHASE_DURATIONS.HOOK,
    totalElapsedSec: 0,
    lastCountdownTick: 0,
    paused: false,
    active: true,
    finished: false,
  };
  return {
    state: next,
    events: [
      { type: 'round_start', phase: 'HOOK', roundIndex: 0 },
      { type: 'phase_enter', phase: 'HOOK', roundIndex: 0 },
    ],
  };
}

export function stepAutoEduMachine(
  state: AutoEduMachineState,
  dt: number,
): { state: AutoEduMachineState; events: AutoEduEvent[]; phaseChanged: boolean } {
  if (!state.active || state.finished || state.paused || state.phase === 'IDLE' || state.phase === 'DONE') {
    return { state, events: [], phaseChanged: false };
  }
  const safeDt = Math.max(0, dt);
  let phase: AutoEduPhase = state.phase;
  let roundIndex = state.roundIndex;
  let phaseElapsedSec = state.phaseElapsedSec + safeDt;
  let phaseDurationSec = state.phaseDurationSec || PHASE_DURATIONS[phase];
  let lastCountdownTick = state.lastCountdownTick;
  let phaseChanged = false;
  let active = true;
  let finished = false;
  const events: AutoEduEvent[] = [];

  if (phase === 'COUNTDOWN') {
    const remaining = Math.max(0, phaseDurationSec - phaseElapsedSec);
    const tick: 0 | 1 | 2 | 3 = remaining > 2.0 ? 3 : remaining > 1.0 ? 2 : remaining > 0.05 ? 1 : 0;
    if (tick > 0 && tick !== lastCountdownTick) {
      lastCountdownTick = tick;
      events.push({ type: 'countdown_tick', phase, roundIndex, countdownValue: tick });
    }
  }

  if (phaseElapsedSec >= phaseDurationSec) {
    phaseElapsedSec = 0;
    phaseChanged = true;
    lastCountdownTick = 0;
    if (phase === 'HOOK') phase = 'SETUP';
    else if (phase === 'SETUP') phase = 'ACTION';
    else if (phase === 'ACTION') phase = 'COUNTDOWN';
    else if (phase === 'COUNTDOWN') phase = 'REVEAL';
    else if (phase === 'REVEAL') phase = 'CELEBRATE';
    else if (phase === 'CELEBRATE') {
      if (roundIndex + 1 < state.totalRounds) {
        roundIndex += 1;
        phase = 'SETUP';
        events.push({ type: 'round_start', phase, roundIndex });
      } else {
        phase = 'CTA';
      }
    } else if (phase === 'CTA') {
      phase = 'DONE';
      active = false;
      finished = true;
      events.push({ type: 'episode_done', phase, roundIndex });
    }
    phaseDurationSec = PHASE_DURATIONS[phase];
    events.push({ type: 'phase_enter', phase, roundIndex });
  }

  return {
    phaseChanged,
    events,
    state: {
      ...state,
      phase,
      roundIndex,
      phaseElapsedSec,
      phaseDurationSec,
      totalElapsedSec: state.totalElapsedSec + safeDt,
      lastCountdownTick,
      active,
      finished,
    },
  };
}

export function getPhaseProgress(state: AutoEduMachineState): number {
  if (state.phaseDurationSec <= 0) return 0;
  return Math.max(0, Math.min(1, state.phaseElapsedSec / state.phaseDurationSec));
}

export function getEpisodeProgress(state: AutoEduMachineState): number {
  if (state.finished || state.phase === 'DONE') return 1;
  if (!state.active || state.totalRounds <= 0) return 0;
  return Math.max(0, Math.min(1, (state.roundIndex + getPhaseProgress(state) * 0.85) / state.totalRounds));
}
