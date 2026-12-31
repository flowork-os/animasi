import type { TugBracketMatch, TugClashStyle, TugSideState, TugState } from './types.ts';

export const BASE_SIDE_OFFSET = 5.4;
export const PUSH_SIDE_OFFSET = 3.2;
export const CLIFF_FALL_GRAVITY = 22;
export const CLIFF_SPLASH_Y = -18;
export const CLIFF_FLOOR_Y = -36;

export function getSideOffset(clashStyle: TugClashStyle): number {
  return clashStyle === 'push' ? PUSH_SIDE_OFFSET : BASE_SIDE_OFFSET;
}

export function makeInitialSide(
  contenderIdx: number,
  side: 'left' | 'right',
  clashStyle: TugClashStyle,
): TugSideState {
  const dist = getSideOffset(clashStyle);
  return {
    contenderIdx,
    z: side === 'left' ? -dist : dist,
    y: 0,
    vy: 0,
    falling: false,
    fallSpinX: 0,
    fallSpinZ: 0,
    force: 0,
    slip01: 0,
    wheelSpin: 0,
    pitchRad: 0,
    rollRad: 0,
    damage01: 0,
    surgeTimer: 0,
  };
}

export function advanceBracket(
  matches: TugBracketMatch[],
  finishedIdx: number,
  winnerContenderIdx: number,
): void {
  matches[finishedIdx].winnerIdx = winnerContenderIdx;
  if (matches.length !== 7) return;
  if (finishedIdx === 0) matches[4].leftIdx = winnerContenderIdx;
  else if (finishedIdx === 1) matches[4].rightIdx = winnerContenderIdx;
  else if (finishedIdx === 2) matches[5].leftIdx = winnerContenderIdx;
  else if (finishedIdx === 3) matches[5].rightIdx = winnerContenderIdx;
  else if (finishedIdx === 4) matches[6].leftIdx = winnerContenderIdx;
  else if (finishedIdx === 5) matches[6].rightIdx = winnerContenderIdx;
}

export function syncCarPositions(state: TugState, clashStyle: TugClashStyle): void {
  const dist = getSideOffset(clashStyle);
  state.left.z = state.markerZ - dist;
  state.right.z = state.markerZ + dist;
}

export function startPushCliffFall(
  loser: TugSideState,
  winnerSide: 'left' | 'right',
  seed: number,
): void {
  const dir = winnerSide === 'left' ? -1 : 1;
  loser.falling = true;
  loser.vy = 2.6;
  loser.fallSpinX = dir * 2.2;
  loser.fallSpinZ = ((seed % 2 === 0 ? 1 : -1) * 1.45);
}

/**
 * Advances loser sliding off the open cliff lip and tumbling into the deep abyss.
 * Returns true once when crossing the splash depth (`CLIFF_SPLASH_Y`).
 */
export function stepCliffFall(
  loser: TugSideState,
  winnerSide: 'left' | 'right',
  bridgeHalfL: number,
  sDt: number,
): { droppedNow: boolean; splashedNow: boolean } {
  const dir = winnerSide === 'left' ? -1 : 1;
  const prevY = loser.y;
  const wasFalling = loser.falling;

  // Slide swiftly outward past the bridge edge so the fall reads dramatically on screen
  const speedOut = loser.falling ? 4.2 : 8.4;
  loser.z += dir * speedOut * sDt;

  const pastLip = Math.abs(loser.z) >= bridgeHalfL - 0.6;
  if (!loser.falling && pastLip) {
    startPushCliffFall(loser, winnerSide, Math.round(Math.abs(loser.z) * 17));
  }

  if (loser.falling) {
    loser.vy -= CLIFF_FALL_GRAVITY * sDt;
    loser.y += loser.vy * sDt;
    loser.pitchRad += loser.fallSpinX * sDt;
    loser.rollRad += loser.fallSpinZ * sDt;
    if (loser.y < CLIFF_FLOOR_Y) {
      loser.y = CLIFF_FLOOR_Y;
      loser.vy = 0;
      loser.fallSpinX *= 0.8;
      loser.fallSpinZ *= 0.8;
    }
  } else {
    loser.pitchRad += dir * sDt * 0.45;
  }

  const droppedNow = !wasFalling && loser.falling;
  const splashedNow = prevY > CLIFF_SPLASH_Y && loser.y <= CLIFF_SPLASH_Y;
  return { droppedNow, splashedNow };
}

export function basePullPower(c: { torqueKn: number; weightTons: number; grip: number }): number {
  return c.torqueKn * 0.65 + c.weightTons * 0.85 * c.grip;
}

export function advancePushLoser(
  next: TugState,
  clashStyle: TugClashStyle,
  bridgeLength: number,
  dt: number,
  onEvent: (type: 'cliff_drop' | 'cliff_splash', side: 'left' | 'right') => void,
): void {
  if (clashStyle !== 'push' || !next.lastWinnerSide) return;
  const loserSide: 'left' | 'right' = next.lastWinnerSide === 'left' ? 'right' : 'left';
  const loser = loserSide === 'left' ? next.left : next.right;
  const { droppedNow, splashedNow } = stepCliffFall(loser, next.lastWinnerSide, bridgeLength * 0.5, dt);
  if (droppedNow) onEvent('cliff_drop', loserSide);
  if (splashedNow) onEvent('cliff_splash', loserSide);
}
