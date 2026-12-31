import { SHOW_INTRO_GUESS_SEC } from '../showEngagement.ts';
import {
  advanceBracket,
  advancePushLoser,
  basePullPower,
  makeInitialSide,
  syncCarPositions,
} from './cliff.ts';
import { TUG_COUNTDOWN_SEC } from './hud.ts';
import type { TugEvent, TugPlan, TugState } from './types.ts';

const COUNTDOWN_SEC = TUG_COUNTDOWN_SEC;
const MATCH_OVER_HOLD_SEC_TUG = 2.6;
const MATCH_OVER_HOLD_SEC_PUSH = 3.0;

export function createTugState(plan: TugPlan, round = 1): TugState {
  const matches = plan.matches.map((m) => ({ ...m, winnerIdx: null }));
  const first = matches[0];
  return {
    phase: 'intro_guess',
    elapsedSec: 0,
    phaseElapsedSec: 0,
    countdownTick: 4,
    timeScale: 1,
    cameraShake: 0,
    matchCursor: 0,
    matches,
    markerZ: 0,
    markerVz: 0,
    left: makeInitialSide(first.leftIdx, 'left', plan.clashStyle),
    right: makeInitialSide(first.rightIdx, 'right', plan.clashStyle),
    lastWinnerSide: null,
    championIdx: null,
    calloutText: '',
    calloutColor: '#facc15',
    round,
  };
}

export function stepTugState(
  prev: TugState,
  plan: TugPlan,
  rawDt: number,
): { state: TugState; events: TugEvent[] } {
  const events: TugEvent[] = [];
  const next: TugState = {
    ...prev,
    matches: prev.matches.map((m) => ({ ...m })),
    left: { ...prev.left },
    right: { ...prev.right },
  };
  const dt = Math.max(0, Math.min(0.05, rawDt));
  next.elapsedSec += dt;
  next.phaseElapsedSec += dt;
  next.cameraShake = Math.max(0, next.cameraShake - dt * 2.8);

  const curMatch = next.matches[next.matchCursor];
  const leftSpec = plan.contenders[next.left.contenderIdx];
  const rightSpec = plan.contenders[next.right.contenderIdx];

  if (next.phase === 'intro_guess') {
    const idleSpin = dt * 2.2;
    next.left.wheelSpin += idleSpin;
    next.right.wheelSpin += idleSpin;
    next.left.slip01 = 0.08;
    next.right.slip01 = 0.08;
    if (next.phaseElapsedSec >= SHOW_INTRO_GUESS_SEC) {
      next.phase = 'countdown';
      next.phaseElapsedSec = 0;
      next.countdownTick = 4;
      next.calloutText = plan.lang === 'id' ? curMatch.stageLabelId : curMatch.stageLabelEn;
      next.calloutColor = '#facc15';
    }
    return { state: next, events };
  }

  if (next.phase === 'countdown') {
    const rem = Math.max(0, COUNTDOWN_SEC - next.phaseElapsedSec);
    const tick = Math.min(3, Math.max(1, Math.ceil(rem * 1.15))) as 1 | 2 | 3;
    if (rem > 0.08 && tick < next.countdownTick) {
      next.countdownTick = tick;
      events.push({ type: 'countdown_tick', value: tick });
    }
    const revSpin = dt * 6;
    next.left.wheelSpin += revSpin;
    next.right.wheelSpin += revSpin;
    next.left.slip01 = 0.28;
    next.right.slip01 = 0.28;
    if (next.phaseElapsedSec >= COUNTDOWN_SEC) {
      next.phase = 'clashing';
      next.phaseElapsedSec = 0;
      next.countdownTick = 0;
      next.calloutText = plan.lang === 'id'
        ? (plan.clashStyle === 'push' ? 'DORONG!!' : 'TARIK!!')
        : (plan.clashStyle === 'push' ? 'PUSH!!' : 'PULL!!');
      next.calloutColor = '#22c55e';
      events.push({ type: 'match_start', matchIndex: next.matchCursor, stage: curMatch.stage });
    }
    return { state: next, events };
  }

  if (next.phase === 'clashing') {
    const t = next.phaseElapsedSec;
    const waveL = Math.sin(t * 2.7 + next.matchCursor * 1.9 + plan.seed * 0.01);
    const waveR = Math.sin(t * 2.5 + next.matchCursor * 2.6 + plan.seed * 0.02 + 1.4);

    if (next.left.surgeTimer <= 0 && waveL > 0.94 && t > 1.2) {
      next.left.surgeTimer = 1.1;
      next.calloutText = `${leftSpec.label.toUpperCase()} TURBO!`;
      next.calloutColor = leftSpec.colorHex;
      events.push({ type: 'power_surge', side: 'left' });
    }
    if (next.right.surgeTimer <= 0 && waveR > 0.94 && t > 1.2) {
      next.right.surgeTimer = 1.1;
      next.calloutText = `${rightSpec.label.toUpperCase()} TURBO!`;
      next.calloutColor = rightSpec.colorHex;
      events.push({ type: 'power_surge', side: 'right' });
    }

    next.left.surgeTimer = Math.max(0, next.left.surgeTimer - dt);
    next.right.surgeTimer = Math.max(0, next.right.surgeTimer - dt);

    const pL = basePullPower(leftSpec) * (1 + 0.16 * waveL + (next.left.surgeTimer > 0 ? 0.34 : 0));
    const pR = basePullPower(rightSpec) * (1 + 0.16 * waveR + (next.right.surgeTimer > 0 ? 0.34 : 0));
    next.left.force = pL;
    next.right.force = pR;

    const matchBias = ((next.matchCursor + plan.seed) % 2 === 0 ? -1 : 1) * (t * 2.4);
    const netForce = (pR - pL) + matchBias * 0.65;
    const totalMass = Math.max(12, (leftSpec.weightTons + rightSpec.weightTons) * 0.45);
    next.markerVz = (next.markerVz + (netForce / totalMass) * dt * 1.6) * Math.exp(-2.1 * dt);
    next.markerZ += next.markerVz * dt;
    syncCarPositions(next, plan.clashStyle);

    next.left.slip01 = Math.min(1, 0.35 + (netForce > 0 ? 0.45 : 0.18));
    next.right.slip01 = Math.min(1, 0.35 + (netForce < 0 ? 0.45 : 0.18));
    next.left.wheelSpin += dt * (11 + next.left.slip01 * 12);
    next.right.wheelSpin += dt * (11 + next.right.slip01 * 12);
    next.left.pitchRad = (plan.clashStyle === 'push' ? 0.08 : -0.07) * (0.6 + 0.4 * Math.abs(waveL));
    next.right.pitchRad = (plan.clashStyle === 'push' ? -0.08 : 0.07) * (0.6 + 0.4 * Math.abs(waveR));
    next.left.rollRad = Math.sin(t * 14) * 0.025 * next.left.slip01;
    next.right.rollRad = Math.cos(t * 13) * 0.025 * next.right.slip01;

    if (netForce > 14) next.left.damage01 = Math.min(0.85, next.left.damage01 + dt * 0.12);
    if (netForce < -14) next.right.damage01 = Math.min(0.85, next.right.damage01 + dt * 0.12);
    next.cameraShake = Math.min(0.45, Math.abs(netForce) / 140);

    if (t > 1.8 && Math.abs(next.markerZ) >= plan.winThresholdM) {
      const winnerSide: 'left' | 'right' = next.markerZ < 0 ? 'left' : 'right';
      const winnerIdx = winnerSide === 'left' ? next.left.contenderIdx : next.right.contenderIdx;
      const loser = winnerSide === 'left' ? next.right : next.left;
      loser.damage01 = 1;
      next.lastWinnerSide = winnerSide;
      next.phase = 'ko_slowmo';
      next.phaseElapsedSec = 0;
      next.timeScale = plan.clashStyle === 'push' ? 0.46 : 0.35;
      next.cameraShake = 0.9;
      const label = plan.contenders[winnerIdx].label.toUpperCase();
      next.calloutText = plan.clashStyle === 'push'
        ? (plan.lang === 'id' ? `${label} DORONG KE JURANG!` : `${label} PUSHED OFF!`)
        : (plan.lang === 'id' ? `${label} MENANG!` : `${label} WINS!`);
      next.calloutColor = plan.contenders[winnerIdx].colorHex;
      advanceBracket(next.matches, next.matchCursor, winnerIdx);
      events.push({ type: 'match_ko', winnerSide, winnerIdx });
    }
    return { state: next, events };
  }

  if (next.phase === 'ko_slowmo') {
    const sDt = dt * next.timeScale;
    const isPush = plan.clashStyle === 'push';
    const dir = next.lastWinnerSide === 'left' ? -1 : 1;

    if (isPush) {
      const maxWinnerMarker = plan.winThresholdM + 0.6;
      next.markerZ = Math.max(-maxWinnerMarker, Math.min(maxWinnerMarker, next.markerZ + dir * sDt * 1.4));
      const winner = next.lastWinnerSide === 'left' ? next.left : next.right;
      winner.z = next.markerZ + (next.lastWinnerSide === 'left' ? -3.2 : 3.2);
      winner.pitchRad *= Math.exp(-4 * dt);
      advancePushLoser(next, plan.clashStyle, plan.bridgeLength, sDt * 1.65, (type, side) => events.push({ type, side }));
    } else {
      const loser = next.lastWinnerSide === 'left' ? next.right : next.left;
      next.markerZ += dir * sDt * 2.2;
      syncCarPositions(next, plan.clashStyle);
      loser.pitchRad += dir * sDt * 0.9;
    }

    next.timeScale = Math.min(1, next.timeScale + dt * (isPush ? 0.32 : 0.48));
    if (next.phaseElapsedSec >= (isPush ? 2.15 : 1.35)) {
      next.timeScale = 1;
      const hasMore = next.matchCursor + 1 < next.matches.length;
      if (hasMore) {
        next.phase = 'match_over';
        next.phaseElapsedSec = 0;
      } else {
        const champ = next.matches[next.matchCursor].winnerIdx ?? next.left.contenderIdx;
        next.championIdx = champ;
        next.phase = 'champion';
        next.phaseElapsedSec = 0;
        next.calloutText = `${plan.lang === 'id' ? 'JUARA:' : 'CHAMPION:'} ${plan.contenders[champ].label.toUpperCase()}!`;
        next.calloutColor = '#facc15';
        events.push({ type: 'champion_crowned', championIdx: champ });
      }
    }
    return { state: next, events };
  }

  if (next.phase === 'match_over') {
    advancePushLoser(next, plan.clashStyle, plan.bridgeLength, dt, (type, side) => events.push({ type, side }));
    const holdSec = plan.clashStyle === 'push' ? MATCH_OVER_HOLD_SEC_PUSH : MATCH_OVER_HOLD_SEC_TUG;
    if (next.phaseElapsedSec >= holdSec) {
      const nextIdx = next.matchCursor + 1;
      const nextMatch = next.matches[nextIdx];
      next.matchCursor = nextIdx;
      next.phase = 'intro_guess';
      next.phaseElapsedSec = 0;
      next.countdownTick = 4;
      next.markerZ = 0;
      next.markerVz = 0;
      next.left = makeInitialSide(nextMatch.leftIdx, 'left', plan.clashStyle);
      next.right = makeInitialSide(nextMatch.rightIdx, 'right', plan.clashStyle);
      next.lastWinnerSide = null;
      next.calloutText = '';
      next.calloutColor = '#facc15';
      events.push({ type: 'next_match', matchIndex: nextIdx, stage: nextMatch.stage });
    }
    return { state: next, events };
  }

  if (next.phase === 'champion') {
    advancePushLoser(next, plan.clashStyle, plan.bridgeLength, dt, (type, side) => events.push({ type, side }));
  }
  return { state: next, events };
}
