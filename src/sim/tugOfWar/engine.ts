import { SHOW_INTRO_GUESS_SEC } from '../showEngagement.ts';
import { TUG_COUNTDOWN_SEC } from './hud.ts';
import type {
  TugBracketMatch,
  TugContenderSpec,
  TugEvent,
  TugPlan,
  TugSideState,
  TugState,
} from './types.ts';

const COUNTDOWN_SEC = TUG_COUNTDOWN_SEC;
const MATCH_OVER_HOLD_SEC = 2.6;
const BASE_SIDE_OFFSET = 5.4;

function makeSide(contenderIdx: number, side: 'left' | 'right', clashStyle: 'tug' | 'push'): TugSideState {
  const dist = clashStyle === 'push' ? 3.2 : BASE_SIDE_OFFSET;
  return {
    contenderIdx,
    z: side === 'left' ? -dist : dist,
    force: 0,
    slip01: 0,
    wheelSpin: 0,
    pitchRad: 0,
    rollRad: 0,
    damage01: 0,
    surgeTimer: 0,
  };
}

function basePullPower(c: TugContenderSpec): number {
  return c.torqueKn * 0.65 + c.weightTons * 0.85 * c.grip;
}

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
    left: makeSide(first.leftIdx, 'left', plan.clashStyle),
    right: makeSide(first.rightIdx, 'right', plan.clashStyle),
    lastWinnerSide: null,
    championIdx: null,
    calloutText: '',
    calloutColor: '#facc15',
    round,
  };
}

function advanceBracket(matches: TugBracketMatch[], finishedIdx: number, winnerContenderIdx: number): void {
  matches[finishedIdx].winnerIdx = winnerContenderIdx;
  if (matches.length !== 7) return;
  if (finishedIdx === 0) matches[4].leftIdx = winnerContenderIdx;
  else if (finishedIdx === 1) matches[4].rightIdx = winnerContenderIdx;
  else if (finishedIdx === 2) matches[5].leftIdx = winnerContenderIdx;
  else if (finishedIdx === 3) matches[5].rightIdx = winnerContenderIdx;
  else if (finishedIdx === 4) matches[6].leftIdx = winnerContenderIdx;
  else if (finishedIdx === 5) matches[6].rightIdx = winnerContenderIdx;
}

function syncCarPositions(state: TugState, clashStyle: 'tug' | 'push'): void {
  const dist = clashStyle === 'push' ? 3.2 : BASE_SIDE_OFFSET;
  state.left.z = state.markerZ - dist;
  state.right.z = state.markerZ + dist;
}

export function stepTugState(prev: TugState, plan: TugPlan, rawDt: number): { state: TugState; events: TugEvent[] } {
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

    // Dramatic pacing: ensure matches resolve excitingly within ~6–11s even if weights are close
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
      next.timeScale = 0.35;
      next.cameraShake = 0.9;
      next.calloutText = `${plan.contenders[winnerIdx].label.toUpperCase()} ${plan.lang === 'id' ? 'MENANG!' : 'WINS!'}`;
      next.calloutColor = plan.contenders[winnerIdx].colorHex;
      advanceBracket(next.matches, next.matchCursor, winnerIdx);
      events.push({ type: 'match_ko', winnerSide, winnerIdx });
    }
    return { state: next, events };
  }

  if (next.phase === 'ko_slowmo') {
    const sDt = dt * next.timeScale;
    const loser = next.lastWinnerSide === 'left' ? next.right : next.left;
    const dir = next.lastWinnerSide === 'left' ? -1 : 1;
    next.markerZ += dir * sDt * 2.2;
    syncCarPositions(next, plan.clashStyle);
    loser.pitchRad += dir * sDt * 0.9;
    next.timeScale = Math.min(1, next.timeScale + dt * 0.48);
    if (next.phaseElapsedSec >= 1.35) {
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
    if (next.phaseElapsedSec >= MATCH_OVER_HOLD_SEC) {
      const nextIdx = next.matchCursor + 1;
      const nextMatch = next.matches[nextIdx];
      next.matchCursor = nextIdx;
      next.phase = 'intro_guess';
      next.phaseElapsedSec = 0;
      next.countdownTick = 4;
      next.markerZ = 0;
      next.markerVz = 0;
      next.left = makeSide(nextMatch.leftIdx, 'left', plan.clashStyle);
      next.right = makeSide(nextMatch.rightIdx, 'right', plan.clashStyle);
      next.lastWinnerSide = null;
      next.calloutText = '';
      next.calloutColor = '#facc15';
      events.push({ type: 'next_match', matchIndex: nextIdx, stage: nextMatch.stage });
    }
    return { state: next, events };
  }

  return { state: next, events };
}

