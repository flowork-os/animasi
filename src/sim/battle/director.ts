import {
  BATTLE_DISCOVER_MAX_SEC,
  BATTLE_DISCOVER_MIN_SEC,
  BATTLE_FOCUS_MAX_SEC,
  BATTLE_FOCUS_MIN_SEC,
} from './constants.ts';
import type {
  BattleDirectorAngle,
  BattleDirectorPhase,
  BattleDirectorState,
} from './types.ts';

export function seededUnit(seed: number): number {
  const v = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return v - Math.floor(v);
}

/**
 * Pick a randomized duration for Auto-Director phases:
 * - 'focus': random 5–12 seconds (min 5s on hero / sniper / closeup action)
 * - 'discover': random 2–4 seconds (snappy sweeping arena reveal)
 */
export function pickDirectorPhaseDuration(phase: BattleDirectorPhase, seed: number): number {
  const r = seededUnit(seed);
  if (phase === 'focus') {
    return BATTLE_FOCUS_MIN_SEC + r * (BATTLE_FOCUS_MAX_SEC - BATTLE_FOCUS_MIN_SEC);
  }
  return BATTLE_DISCOVER_MIN_SEC + r * (BATTLE_DISCOVER_MAX_SEC - BATTLE_DISCOVER_MIN_SEC);
}

/**
 * Advance the dynamic randomized Auto-Director state machine:
 * - Alternates between Focus (5–12s) and Auto Discover (2–4s)
 * - Cuts briefly to dramatic closeup right after a hero KO
 */
export function stepAutoDirectorState(
  prev: BattleDirectorState | null,
  nowSec: number,
  lastKoAgoSec = 999,
  hasTarget = true,
  seed = nowSec,
): BattleDirectorState {
  if (!prev) {
    const startDur = pickDirectorPhaseDuration('focus', seed + 1.7);
    const startAngle: BattleDirectorAngle =
      hasTarget && seededUnit(seed + 4.3) > 0.45 ? 'sniper' : 'follow';
    return {
      phase: 'focus',
      angle: startAngle,
      phaseEndsAt: nowSec + startDur,
      lastCutAt: nowSec,
      durationSec: startDur,
      orbitDir: seededUnit(seed + 9.1) > 0.5 ? 1 : -1,
    };
  }

  if (lastKoAgoSec >= 0 && lastKoAgoSec < 1.35) {
    return { ...prev, angle: 'closeup' };
  }

  if (nowSec < prev.phaseEndsAt) {
    if (prev.angle === 'closeup') {
      const restored: BattleDirectorAngle =
        prev.phase === 'discover'
          ? 'wide'
          : hasTarget && seededUnit(seed + 2.9) > 0.5
            ? 'sniper'
            : 'follow';
      return { ...prev, angle: restored };
    }
    return prev;
  }

  const nextPhase: BattleDirectorPhase = prev.phase === 'focus' ? 'discover' : 'focus';
  const nextDur = pickDirectorPhaseDuration(nextPhase, seed + 13.7);
  const nextAngle: BattleDirectorAngle =
    nextPhase === 'discover'
      ? 'wide'
      : hasTarget && seededUnit(seed + 21.3) > 0.48
        ? 'sniper'
        : 'follow';
  return {
    phase: nextPhase,
    angle: nextAngle,
    phaseEndsAt: nowSec + nextDur,
    lastCutAt: nowSec,
    durationSec: nextDur,
    orbitDir: seededUnit(seed + 31.7) > 0.5 ? 1 : -1,
  };
}

/** Convenience wrapper returning the active angle for a given timestamp */
export function pickAutoDirectorPreset(
  elapsedSec: number,
  _cycleSec = 4.2,
  lastKoAgoSec = 999,
  hasTarget = true,
): BattleDirectorAngle {
  if (lastKoAgoSec >= 0 && lastKoAgoSec < 1.35) {
    return 'closeup';
  }
  let t = 0;
  let stepIdx = 0;
  let state: BattleDirectorState | null = null;
  while (stepIdx < 64) {
    state = stepAutoDirectorState(state, t, 999, hasTarget, stepIdx * 7.31 + 1.9);
    if (elapsedSec < state.phaseEndsAt) return state.angle;
    t = state.phaseEndsAt;
    stepIdx += 1;
  }
  return state?.angle ?? 'follow';
}
