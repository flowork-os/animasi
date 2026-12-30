import type { AdPlacementKind } from './adPlatform.ts';

export type AdZoomSurfaceMode = 'battle' | 'track' | 'free' | 'manual';

export interface AdZoomVec3 {
  x: number;
  y: number;
  z: number;
}

export interface AdZoomCandidate {
  instanceId: string;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  boardCenterY: number;
  boardW: number;
  boardH: number;
  visible: boolean;
  smashed: boolean;
  doubleSided: boolean;
  placementKind?: AdPlacementKind;
}

export interface AdZoomDirectorState {
  phase: 'idle' | 'zooming';
  targetInstanceId: string | null;
  lastInstanceId: string | null;
  nextTriggerAt: number;
  phaseStartedAt: number;
  blend: number;
  initialized: boolean;
}

export interface AdZoomStepInput {
  nowSec: number;
  eligible: boolean;
  blocked: boolean;
  candidates: ReadonlyArray<AdZoomCandidate>;
  focusPos: AdZoomVec3 | null;
  seed?: number;
}

export interface AdZoomCameraPose {
  camPos: AdZoomVec3;
  lookAt: AdZoomVec3;
  targetFov: number;
}

/** First ad zoom waits so the opening hook and action establish first. */
export const INITIAL_AD_ZOOM_DELAY_SEC = 10;
/** Random-feeling interval bounds between occasional sponsor billboard zooms. */
export const MIN_AD_ZOOM_INTERVAL_SEC = 18;
export const MAX_AD_ZOOM_INTERVAL_SEC = 28;
/** Smooth ease-in / ease-out glide duration (each way). */
export const AD_ZOOM_TRANSITION_SEC = 0.65;
/** Crisp readable hold (exceeds 1.0s IAB/MRC viewable impression threshold). */
export const AD_ZOOM_HOLD_SEC = 2.0;
export const AD_ZOOM_TOTAL_SEC = AD_ZOOM_TRANSITION_SEC * 2 + AD_ZOOM_HOLD_SEC;
export const AD_ZOOM_MAX_SEARCH_DIST_M = 175;

export function isAdZoomSurfaceModeEligible(
  surfaceMode: string | null | undefined,
): surfaceMode is AdZoomSurfaceMode {
  return (
    surfaceMode === 'battle' ||
    surfaceMode === 'track' ||
    surfaceMode === 'free' ||
    surfaceMode === 'manual'
  );
}

export function createAdZoomState(): AdZoomDirectorState {
  return {
    phase: 'idle',
    targetInstanceId: null,
    lastInstanceId: null,
    nextTriggerAt: 0,
    phaseStartedAt: 0,
    blend: 0,
    initialized: false,
  };
}

function deterministicIntervalSec(seed: number): number {
  const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  const frac = s - Math.floor(s);
  return MIN_AD_ZOOM_INTERVAL_SEC + frac * (MAX_AD_ZOOM_INTERVAL_SEC - MIN_AD_ZOOM_INTERVAL_SEC);
}

function smoothstep01(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * (3 - 2 * x);
}

export function selectBestAdZoomTarget(
  candidates: ReadonlyArray<AdZoomCandidate>,
  focusPos: AdZoomVec3,
  lastInstanceId: string | null,
  maxDist = AD_ZOOM_MAX_SEARCH_DIST_M,
): AdZoomCandidate | null {
  const usable = candidates.filter(
    (c) =>
      c.visible &&
      !c.smashed &&
      c.placementKind !== 'road_decal' &&
      c.boardW > 0.5 &&
      c.boardH > 0.5,
  );
  if (usable.length === 0) return null;

  const pool =
    usable.length > 1 && lastInstanceId
      ? usable.filter((c) => c.instanceId !== lastInstanceId)
      : usable;
  const scored = pool.map((c) => {
    const dist = Math.hypot(c.x - focusPos.x, c.z - focusPos.z);
    // Prefer upright billboards within comfortable viewing distance (10..maxDist)
    const inRange = dist >= 10 && dist <= maxDist;
    const isGateBonus = c.placementKind === 'shorts_gate' ? -6 : 0;
    return { c, dist, score: (inRange ? 0 : 1000) + dist + isGateBonus };
  });
  scored.sort((a, b) => a.score - b.score);
  return scored[0]?.c ?? null;
}

export function computeAdBillboardZoomCamera(
  candidate: AdZoomCandidate,
  focusPos: AdZoomVec3,
  fovDeg: number,
  isShortFrame: boolean,
): AdZoomCameraPose {
  const centerX = candidate.x;
  const centerY = candidate.y + candidate.boardCenterY;
  const centerZ = candidate.z;

  // In adBillboards3d.ts, local +Z is the primary front face.
  let normalX = Math.sin(candidate.rotationY);
  let normalZ = Math.cos(candidate.rotationY);

  if (candidate.doubleSided) {
    const toFocusX = focusPos.x - centerX;
    const toFocusZ = focusPos.z - centerZ;
    if (toFocusX * normalX + toFocusZ * normalZ < 0) {
      normalX = -normalX;
      normalZ = -normalZ;
    }
  }

  const rightX = -normalZ;
  const rightZ = normalX;

  const safeFov = Math.max(30, Math.min(75, fovDeg || 52));
  const aspect = isShortFrame ? 9 / 16 : 16 / 9;
  const tanV = Math.tan((safeFov * Math.PI) / 360);
  const tanH = tanV * aspect;

  // Frame the entire board comfortably inside both 16:9 and 9:16 viewports
  const distV = (candidate.boardH * 0.5) / (tanV * 0.56);
  const distH = (candidate.boardW * 0.5) / (tanH * 0.7);
  const rawDist = Math.max(distV, distH) + 1.8;
  const dist = Math.max(6.8, Math.min(36, rawDist));

  const sideOffset = isShortFrame ? 0 : Math.min(1.6, candidate.boardW * 0.14);
  const heightOffset = Math.max(0.25, candidate.boardH * 0.06);

  return {
    camPos: {
      x: centerX + normalX * dist + rightX * sideOffset,
      y: centerY + heightOffset,
      z: centerZ + normalZ * dist + rightZ * sideOffset,
    },
    lookAt: {
      x: centerX,
      y: centerY,
      z: centerZ,
    },
    targetFov: isShortFrame ? 46 : 48,
  };
}

export function stepAdZoomDirector(
  state: AdZoomDirectorState,
  input: AdZoomStepInput,
): AdZoomDirectorState {
  const { nowSec, eligible, blocked, candidates, focusPos } = input;
  const seed = input.seed ?? nowSec * 1.13;

  if (!eligible || !focusPos) {
    return createAdZoomState();
  }

  if (!state.initialized) {
    return {
      ...state,
      phase: 'idle',
      targetInstanceId: null,
      blend: 0,
      nextTriggerAt: nowSec + INITIAL_AD_ZOOM_DELAY_SEC,
      initialized: true,
    };
  }

  if (blocked) {
    const nextRetry = Math.max(state.nextTriggerAt, nowSec + 6);
    return {
      ...state,
      phase: 'idle',
      targetInstanceId: null,
      blend: 0,
      nextTriggerAt: nextRetry,
    };
  }

  if (state.phase === 'zooming') {
    const targetStillValid = candidates.some(
      (c) =>
        c.instanceId === state.targetInstanceId &&
        c.visible &&
        !c.smashed &&
        c.placementKind !== 'road_decal',
    );
    const elapsed = nowSec - state.phaseStartedAt;
    if (!targetStillValid || elapsed >= AD_ZOOM_TOTAL_SEC) {
      return {
        ...state,
        phase: 'idle',
        lastInstanceId: state.targetInstanceId ?? state.lastInstanceId,
        targetInstanceId: null,
        blend: 0,
        nextTriggerAt: nowSec + deterministicIntervalSec(seed),
      };
    }

    let blend = 1;
    if (elapsed < AD_ZOOM_TRANSITION_SEC) {
      blend = smoothstep01(elapsed / AD_ZOOM_TRANSITION_SEC);
    } else if (elapsed > AD_ZOOM_TRANSITION_SEC + AD_ZOOM_HOLD_SEC) {
      const outElapsed = elapsed - (AD_ZOOM_TRANSITION_SEC + AD_ZOOM_HOLD_SEC);
      blend = 1 - smoothstep01(outElapsed / AD_ZOOM_TRANSITION_SEC);
    }

    return {
      ...state,
      blend,
    };
  }

  // Idle: wait until next scheduled zoom window
  if (nowSec < state.nextTriggerAt) {
    return { ...state, blend: 0 };
  }

  const picked = selectBestAdZoomTarget(candidates, focusPos, state.lastInstanceId);
  if (!picked) {
    return {
      ...state,
      blend: 0,
      nextTriggerAt: nowSec + 5,
    };
  }

  return {
    ...state,
    phase: 'zooming',
    targetInstanceId: picked.instanceId,
    phaseStartedAt: nowSec,
    blend: 0.001,
  };
}
