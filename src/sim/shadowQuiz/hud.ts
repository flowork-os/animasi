import { formatCandidateHint, formatCandidateLabel, formatRevealPraise } from './catalog.ts';
import { SHADOW_QUIZ_TIMINGS } from './machine.ts';
import type {
  ShadowQuizHudSnapshot,
  ShadowQuizMachineState,
  ShadowQuizPhase,
} from './types.ts';

export function buildShadowQuizHudSnapshot(state: ShadowQuizMachineState): ShadowQuizHudSnapshot {
  const plan = state.plan;
  const round = plan?.rounds[state.roundIndex] ?? null;
  if (!state.active && state.phase !== 'DONE') {
    return {
      active: false, phase: 'INTRO', round: 0, total: 0, lang: 'id', theme: 'mixed',
      countdown: 0, revealed: false, stoppedAtStage: false, promptText: '', answerLabel: '',
      praiseText: '', hintText: '', soundCue: '', accentColor: '#f59e0b', correctOptionIndex: -1,
      options: [], progress01: 0,
    };
  }
  if (!plan || !round) {
    return {
      active: state.active, phase: state.phase, round: 0, total: plan?.rounds.length ?? 0,
      lang: plan?.lang ?? 'id', theme: plan?.theme ?? 'mixed', countdown: 0, revealed: false,
      stoppedAtStage: false, promptText: '', answerLabel: '', praiseText: '', hintText: '',
      soundCue: '', accentColor: '#f59e0b', correctOptionIndex: -1, options: [], progress01: 1,
    };
  }

  const revealed = state.phase === 'REVEAL' || state.phase === 'CELEBRATE' || state.phase === 'DRIVE_OUT' || state.phase === 'DONE';
  const stoppedAtStage = state.phase !== 'INTRO' && state.phase !== 'DRIVE_OUT';
  const durationMap: Record<ShadowQuizPhase, number> = {
    INTRO: SHADOW_QUIZ_TIMINGS.INTRO,
    SPIN_MYSTERY: SHADOW_QUIZ_TIMINGS.SPIN_MYSTERY,
    COUNTDOWN: SHADOW_QUIZ_TIMINGS.COUNTDOWN,
    REVEAL: SHADOW_QUIZ_TIMINGS.REVEAL,
    CELEBRATE: SHADOW_QUIZ_TIMINGS.CELEBRATE,
    DRIVE_OUT: SHADOW_QUIZ_TIMINGS.DRIVE_OUT,
    DONE: 1,
  };
  const roundTotalSec =
    SHADOW_QUIZ_TIMINGS.INTRO +
    SHADOW_QUIZ_TIMINGS.SPIN_MYSTERY +
    SHADOW_QUIZ_TIMINGS.COUNTDOWN +
    SHADOW_QUIZ_TIMINGS.REVEAL +
    SHADOW_QUIZ_TIMINGS.CELEBRATE +
    SHADOW_QUIZ_TIMINGS.DRIVE_OUT;

  let elapsedInRound = Math.min(state.phaseElapsed, durationMap[state.phase]);
  if (state.phase === 'SPIN_MYSTERY') elapsedInRound += SHADOW_QUIZ_TIMINGS.INTRO;
  else if (state.phase === 'COUNTDOWN') elapsedInRound += SHADOW_QUIZ_TIMINGS.INTRO + SHADOW_QUIZ_TIMINGS.SPIN_MYSTERY;
  else if (state.phase === 'REVEAL') elapsedInRound += SHADOW_QUIZ_TIMINGS.INTRO + SHADOW_QUIZ_TIMINGS.SPIN_MYSTERY + SHADOW_QUIZ_TIMINGS.COUNTDOWN;
  else if (state.phase === 'CELEBRATE') elapsedInRound += SHADOW_QUIZ_TIMINGS.INTRO + SHADOW_QUIZ_TIMINGS.SPIN_MYSTERY + SHADOW_QUIZ_TIMINGS.COUNTDOWN + SHADOW_QUIZ_TIMINGS.REVEAL;
  else if (state.phase === 'DRIVE_OUT') elapsedInRound += SHADOW_QUIZ_TIMINGS.INTRO + SHADOW_QUIZ_TIMINGS.SPIN_MYSTERY + SHADOW_QUIZ_TIMINGS.COUNTDOWN + SHADOW_QUIZ_TIMINGS.REVEAL + SHADOW_QUIZ_TIMINGS.CELEBRATE;
  else if (state.phase === 'DONE') elapsedInRound = roundTotalSec;

  const progress01 = Math.max(0, Math.min(1, (state.roundIndex + elapsedInRound / roundTotalSec) / Math.max(1, plan.rounds.length)));
  const promptText = state.phase === 'INTRO' || state.phase === 'DRIVE_OUT'
    ? (plan.lang === 'en' ? 'NEXT MYSTERY STAGE!' : 'MENUJU PANGGUNG MISTERI!')
    : (plan.lang === 'en' ? 'GUESS THE SHADOW!' : 'TEBAK BAYANGANNYA!');

  return {
    active: state.active,
    phase: state.phase,
    round: state.roundIndex + 1,
    total: plan.rounds.length,
    lang: plan.lang,
    theme: plan.theme,
    countdown: state.phase === 'COUNTDOWN' ? state.lastCountdownTick : 0,
    revealed,
    stoppedAtStage,
    promptText,
    answerLabel: revealed ? formatCandidateLabel(round.winner, plan.lang) : '???',
    praiseText: revealed ? formatRevealPraise(round.winner, plan.lang) : '',
    hintText: formatCandidateHint(round.winner, plan.lang),
    soundCue: round.winner.soundCue,
    accentColor: round.winner.accentColor,
    correctOptionIndex: round.correctOptionIndex,
    options: round.options.map((o) => ({
      assetId: o.candidate.assetId,
      label: formatCandidateLabel(o.candidate, plan.lang),
      cta: o.cta,
      isWinner: o.isWinner,
    })),
    progress01,
  };
}
