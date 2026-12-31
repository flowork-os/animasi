import { formatRevealPraise } from './catalog.ts';
import type {
  ShadowQuizDrivePose,
  ShadowQuizEpisodePlan,
  ShadowQuizEvent,
  ShadowQuizMachineState,
  ShadowQuizPhase,
  ShadowQuizTurntablePose,
} from './types.ts';

export const SHADOW_QUIZ_TIMINGS = {
  INTRO: 2.8,        // Host drives across the map toward the spotlight stage past reklame
  SPIN_MYSTERY: 1.8, // Host stops; black silhouette spins on the turntable
  COUNTDOWN: 3.0,    // 3-2-1 countdown
  REVEAL: 1.8,       // Full color model/image + sound + confetti + praise
  CELEBRATE: 1.6,    // Pause showing winner highlight
  DRIVE_OUT: 2.2,    // Host drives away along the map to next stop
} as const;

export function createShadowQuizMachine(): ShadowQuizMachineState {
  return {
    active: false, plan: null, roundIndex: 0, phase: 'INTRO',
    phaseElapsed: 0, totalElapsed: 0, lastCountdownTick: 0, revealTriggered: false, episodeCount: 0,
  };
}

export function startShadowQuizMachine(
  prev: ShadowQuizMachineState,
  plan: ShadowQuizEpisodePlan,
): { state: ShadowQuizMachineState; events: ShadowQuizEvent[] } {
  const firstRound = plan.rounds[0];
  const state: ShadowQuizMachineState = {
    active: Boolean(firstRound), plan, roundIndex: 0,
    phase: firstRound ? 'INTRO' : 'DONE', phaseElapsed: 0, totalElapsed: 0,
    lastCountdownTick: 0, revealTriggered: false, episodeCount: prev.episodeCount,
  };
  const events: ShadowQuizEvent[] = firstRound
    ? [{ type: 'round_enter', roundIndex: 0, winner: firstRound.winner }]
    : [{ type: 'episode_done', episodeCount: prev.episodeCount }];
  return { state, events };
}

export function stopShadowQuizMachine(prev: ShadowQuizMachineState): ShadowQuizMachineState {
  return { ...createShadowQuizMachine(), episodeCount: prev.episodeCount };
}

export function stepShadowQuizMachine(
  prev: ShadowQuizMachineState,
  dtRaw: number,
): { state: ShadowQuizMachineState; events: ShadowQuizEvent[] } {
  if (!prev.active || !prev.plan || prev.phase === 'DONE') return { state: prev, events: [] };
  const dt = Math.max(0, Math.min(0.25, Number.isFinite(dtRaw) ? dtRaw : 0));
  const events: ShadowQuizEvent[] = [];
  let phase: ShadowQuizPhase = prev.phase;
  let phaseElapsed = prev.phaseElapsed + dt;
  const totalElapsed = prev.totalElapsed + dt;
  let roundIndex = prev.roundIndex;
  let lastCountdownTick: 0 | 1 | 2 | 3 = prev.lastCountdownTick;
  let revealTriggered = prev.revealTriggered;
  let episodeCount = prev.episodeCount;
  let active: boolean = prev.active;

  const round = prev.plan.rounds[roundIndex];
  if (!round) {
    return { state: { ...prev, active: false, phase: 'DONE' }, events: [{ type: 'episode_done', episodeCount }] };
  }

  if (phase === 'INTRO' && phaseElapsed >= SHADOW_QUIZ_TIMINGS.INTRO) {
    phase = 'SPIN_MYSTERY';
    phaseElapsed = 0;
  } else if (phase === 'SPIN_MYSTERY' && phaseElapsed >= SHADOW_QUIZ_TIMINGS.SPIN_MYSTERY) {
    phase = 'COUNTDOWN';
    phaseElapsed = 0;
    lastCountdownTick = 3;
    events.push({ type: 'countdown_tick', value: 3, roundIndex });
  } else if (phase === 'COUNTDOWN') {
    const remaining = SHADOW_QUIZ_TIMINGS.COUNTDOWN - phaseElapsed;
    const tick = remaining > 2 ? 3 : remaining > 1 ? 2 : remaining > 0 ? 1 : 0;
    if (tick !== 0 && tick !== lastCountdownTick) {
      lastCountdownTick = tick;
      events.push({ type: 'countdown_tick', value: tick, roundIndex });
    }
    if (phaseElapsed >= SHADOW_QUIZ_TIMINGS.COUNTDOWN) {
      phase = 'REVEAL';
      phaseElapsed = 0;
      lastCountdownTick = 0;
      revealTriggered = true;
      events.push({
        type: 'reveal', roundIndex, winner: round.winner,
        praiseText: formatRevealPraise(round.winner, prev.plan.lang),
      });
    }
  } else if (phase === 'REVEAL' && phaseElapsed >= SHADOW_QUIZ_TIMINGS.REVEAL) {
    phase = 'CELEBRATE';
    phaseElapsed = 0;
    events.push({ type: 'celebrate', roundIndex, winner: round.winner });
  } else if (phase === 'CELEBRATE' && phaseElapsed >= SHADOW_QUIZ_TIMINGS.CELEBRATE) {
    phase = 'DRIVE_OUT';
    phaseElapsed = 0;
    events.push({ type: 'drive_out', roundIndex });
  } else if (phase === 'DRIVE_OUT' && phaseElapsed >= SHADOW_QUIZ_TIMINGS.DRIVE_OUT) {
    const nextRoundIdx = roundIndex + 1;
    if (nextRoundIdx < prev.plan.rounds.length) {
      roundIndex = nextRoundIdx;
      phase = 'INTRO';
      phaseElapsed = 0;
      lastCountdownTick = 0;
      revealTriggered = false;
      events.push({ type: 'round_enter', roundIndex, winner: prev.plan.rounds[roundIndex].winner });
    } else {
      episodeCount += 1;
      if (prev.plan.loop) {
        roundIndex = 0;
        phase = 'INTRO';
        phaseElapsed = 0;
        lastCountdownTick = 0;
        revealTriggered = false;
        events.push({ type: 'episode_done', episodeCount });
        events.push({ type: 'round_enter', roundIndex: 0, winner: prev.plan.rounds[0].winner });
      } else {
        phase = 'DONE';
        active = false;
        events.push({ type: 'episode_done', episodeCount });
      }
    }
  }

  return {
    state: {
      active, plan: prev.plan, roundIndex, phase, phaseElapsed, totalElapsed,
      lastCountdownTick, revealTriggered, episodeCount,
    },
    events,
  };
}

function smooth01(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export function computeShadowQuizDrivePose(
  phase: ShadowQuizPhase,
  phaseElapsed: number,
): ShadowQuizDrivePose {
  if (phase === 'INTRO') {
    const p = Math.max(0, Math.min(1, phaseElapsed / SHADOW_QUIZ_TIMINGS.INTRO));
    const speedCurve = Math.sin(Math.min(1, p * 1.05) * Math.PI);
    return {
      trackT: smooth01(p),
      speedNorm: p > 0.96 ? 0 : Math.max(0.08, 0.25 + speedCurve * 0.7),
      stoppedAtStage: p > 0.96,
      revealed: false,
    };
  }
  if (phase === 'SPIN_MYSTERY' || phase === 'COUNTDOWN') {
    return { trackT: 1, speedNorm: 0, stoppedAtStage: true, revealed: false };
  }
  if (phase === 'REVEAL' || phase === 'CELEBRATE') {
    return { trackT: 1, speedNorm: 0, stoppedAtStage: true, revealed: true };
  }
  if (phase === 'DRIVE_OUT') {
    const p = Math.max(0, Math.min(1, phaseElapsed / SHADOW_QUIZ_TIMINGS.DRIVE_OUT));
    return {
      trackT: 1 + smooth01(p),
      speedNorm: Math.max(0.12, Math.sin(p * Math.PI) * 0.8),
      stoppedAtStage: false,
      revealed: true,
    };
  }
  return { trackT: 1, speedNorm: 0, stoppedAtStage: true, revealed: true };
}

export function computeShadowQuizTurntablePose(
  state: ShadowQuizMachineState,
): ShadowQuizTurntablePose {
  const isSilhouette = state.phase === 'INTRO' || state.phase === 'SPIN_MYSTERY' || state.phase === 'COUNTDOWN';
  const baseAngle = Math.PI * 0.34;
  const spinSpeed = state.phase === 'SPIN_MYSTERY' ? 0.85 : state.phase === 'COUNTDOWN' ? 0.95 : 0.6;
  const rotationY = baseAngle + state.totalElapsed * spinSpeed;
  const bobY = isSilhouette
    ? Math.sin(state.totalElapsed * 2.1) * 0.04
    : Math.max(0, Math.sin(state.phaseElapsed * 5.2)) * (state.phase === 'REVEAL' ? 0.24 : 0.11);
  const scalePulse =
    state.phase === 'REVEAL'
      ? 1 + Math.max(0, 1 - state.phaseElapsed / 0.45) * 0.16
      : state.phase === 'COUNTDOWN'
        ? 1 + Math.sin(state.phaseElapsed * Math.PI * 2) * 0.025
        : 1;
  const spotlightIntensity =
    state.phase === 'INTRO'
      ? Math.min(1, state.phaseElapsed / 0.5)
      : state.phase === 'COUNTDOWN'
        ? 1 + Math.sin(state.phaseElapsed * Math.PI * 2) * 0.12
        : 1.25;
  const revealFlash = state.phase === 'REVEAL' ? Math.max(0, 1 - state.phaseElapsed / 0.55) : 0;
  const stageTintMix = isSilhouette ? 0 : Math.min(1, state.phaseElapsed / 0.4 + (state.phase === 'CELEBRATE' || state.phase === 'DRIVE_OUT' ? 1 : 0));

  return { rotationY, bobY, scalePulse, isSilhouette, spotlightIntensity, revealFlash, stageTintMix };
}
