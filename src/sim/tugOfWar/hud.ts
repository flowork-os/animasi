import { buildEndCtaText, buildGuessPrompt } from '../showEngagement.ts';
import type { TugHudSnapshot, TugPlan, TugState } from './types.ts';

export const TUG_COUNTDOWN_SEC = 2.6;

export function buildTugHudSnapshot(plan: TugPlan, state: TugState): TugHudSnapshot {
  const isId = plan.lang === 'id';
  const curMatch = state.matches[state.matchCursor];
  const lSpec = plan.contenders[state.left.contenderIdx] ?? plan.contenders[0];
  const rSpec = plan.contenders[state.right.contenderIdx] ?? plan.contenders[1];
  const totalF = Math.max(1, state.left.force + state.right.force);
  const balance01 = Math.max(0, Math.min(1, 0.5 + (state.markerZ / plan.winThresholdM) * 0.5));
  const countdownValue =
    state.phase === 'countdown'
      ? Math.max(0, Math.min(3, Math.ceil((TUG_COUNTDOWN_SEC - state.phaseElapsedSec) * 1.15)))
      : 0;
  const champSpec = state.championIdx !== null ? plan.contenders[state.championIdx] : null;

  return {
    lang: plan.lang,
    format: plan.format,
    clashStyle: plan.clashStyle,
    phase: state.phase,
    stageLabel: isId ? curMatch.stageLabelId : curMatch.stageLabelEn,
    matchNumber: state.matchCursor + 1,
    totalMatches: state.matches.length,
    left: {
      label: lSpec.label,
      colorHex: lSpec.colorHex,
      weightTons: lSpec.weightTons,
      torqueKn: lSpec.torqueKn,
      forcePct: Math.round((state.left.force / totalF) * 100),
      slip01: state.left.slip01,
      damage01: state.left.damage01,
      isHero: lSpec.isHero,
    },
    right: {
      label: rSpec.label,
      colorHex: rSpec.colorHex,
      weightTons: rSpec.weightTons,
      torqueKn: rSpec.torqueKn,
      forcePct: Math.round((state.right.force / totalF) * 100),
      slip01: state.right.slip01,
      damage01: state.right.damage01,
      isHero: rSpec.isHero,
    },
    balance01,
    markerMeters: Math.round(state.markerZ * 10) / 10,
    winThresholdM: plan.winThresholdM,
    countdownValue,
    slowMoActive: state.timeScale < 0.85,
    calloutText: state.calloutText,
    calloutColor: state.calloutColor,
    championLabel: champSpec?.label ?? null,
    championColor: champSpec?.colorHex ?? null,
    guessPrompt:
      state.phase === 'intro_guess'
        ? buildGuessPrompt(
            [
              { label: lSpec.label, colorHex: lSpec.colorHex },
              { label: rSpec.label, colorHex: rSpec.colorHex },
            ],
            plan.lang,
            'win',
          )
        : null,
    endCta:
      state.phase === 'champion' || state.phase === 'match_over'
        ? buildEndCtaText(plan.lang)
        : null,
    bracket: state.matches.map((m) => ({
      index: m.index,
      stage: m.stage,
      leftLabel: m.leftIdx >= 0 ? plan.contenders[m.leftIdx]?.label ?? '?' : 'TBD',
      rightLabel: m.rightIdx >= 0 ? plan.contenders[m.rightIdx]?.label ?? '?' : 'TBD',
      winnerLabel: m.winnerIdx !== null ? plan.contenders[m.winnerIdx]?.label ?? null : null,
      active: m.index === state.matchCursor,
    })),
  };
}
