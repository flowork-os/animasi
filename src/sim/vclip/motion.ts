/**
 * Pure deterministic forward motion & wrapping helpers for Fase 14.
 * Guarantees scrub-preview === MP4 export with zero foot-sliding or empty map edges.
 */

export const CAR_FORWARD_SPEED_MPS = 14.5;
export const PROP_WRAP_HALF_Z_M = 48;
export const LANE_DASH_REPEAT_M = 6;
export const ROADSIDE_POST_REPEAT_M = 12;

/** Wraps a coordinate deterministically into `[-halfSpan, +halfSpan)`. */
export function wrapCoord(value: number, halfSpan: number): number {
  const span = Math.max(0.5, halfSpan * 2);
  return ((((value + halfSpan) % span) + span) % span) - halfSpan;
}

/**
 * Computes deterministic forward distance (meters) along the active shot.
 * Driving uses smooth highway speed; walking/running matches stride speed.
 */
export function computeForwardScrollZ(
  timeSec: number,
  isCar: boolean,
  isMoving: boolean,
  moveSpeedMps = 1.55,
): number {
  const t = Math.max(0, timeSec);
  if (isCar) return t * CAR_FORWARD_SPEED_MPS;
  if (isMoving) return t * Math.max(0.4, Math.min(6.0, moveSpeedMps));
  return 0;
}

/** Computes wrapped Z position for a roadside/midground prop streaming past `-Z` as subject moves toward `+Z`. */
export function computeScrollingPropZ(
  baseZ: number,
  scrollZ: number,
  halfSpan = PROP_WRAP_HALF_Z_M,
): number {
  return wrapCoord(baseZ - scrollZ, halfSpan);
}

/** Computes seamless offset in `(-repeatMeters, 0]` so repeating lane dashes/posts stream past `-Z`. */
export function computeRepeatScrollOffset(scrollZ: number, repeatMeters: number): number {
  const r = Math.max(0.5, repeatMeters);
  const mod = ((scrollZ % r) + r) % r;
  return mod === 0 ? 0 : -mod;
}

/**
 * Computes deterministic UV V-offset for ground/road/sidewalk textures whose
 * `+V` points toward `-Z`, so surface grain & tiles stream backward seamlessly.
 */
export function computeUvScrollOffset(scrollZ: number, tileLengthM: number): number {
  const len = Math.max(0.5, tileLengthM);
  const mod = (((scrollZ / len) % 1) + 1) % 1;
  return mod === 0 ? 0 : -mod;
}
