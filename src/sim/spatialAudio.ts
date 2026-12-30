export type SpatialAudioPreset =
  | 'explosion'
  | 'weapon'
  | 'crash'
  | 'siren'
  | 'engine'
  | 'vocal'
  | 'foley';

export interface SpatialAudioRadiusSpec {
  /** Distance (world units) within which audio stays at full volume (1.0). */
  inner: number;
  /** Distance (world units) at or beyond which audio attenuates cleanly to 0.0. */
  outer: number;
  /** Rolloff curve exponent (>1 drops off more naturally with distance). */
  exponent: number;
}

export interface Point3Like {
  x: number;
  y: number;
  z: number;
}

export const SPATIAL_AUDIO_RADII: Readonly<Record<SpatialAudioPreset, SpatialAudioRadiusSpec>> = {
  explosion: { inner: 18, outer: 110, exponent: 1.55 },
  weapon: { inner: 14, outer: 85, exponent: 1.5 },
  crash: { inner: 12, outer: 72, exponent: 1.55 },
  siren: { inner: 14, outer: 95, exponent: 1.45 },
  engine: { inner: 10, outer: 70, exponent: 1.5 },
  vocal: { inner: 10, outer: 58, exponent: 1.6 },
  foley: { inner: 8, outer: 52, exponent: 1.65 },
};

/**
 * Pure Euclidean distance between two 3D points (safe for missing/non-finite coords).
 */
export function computeDistanceBetween(a: Point3Like, b: Point3Like): number {
  const dx = (Number.isFinite(a.x) ? a.x : 0) - (Number.isFinite(b.x) ? b.x : 0);
  const dy = (Number.isFinite(a.y) ? a.y : 0) - (Number.isFinite(b.y) ? b.y : 0);
  const dz = (Number.isFinite(a.z) ? a.z : 0) - (Number.isFinite(b.z) ? b.z : 0);
  return Math.hypot(dx, dy, dz);
}

/**
 * Radius-based distance attenuation (1.0 inside inner, smooth fade to 0.0 at/beyond outer).
 */
export function computeDistanceAttenuation(
  distance: number,
  preset: SpatialAudioPreset,
): number {
  if (!Number.isFinite(distance)) return 0;
  const spec = SPATIAL_AUDIO_RADII[preset];
  const d = Math.max(0, distance);
  if (d <= spec.inner) return 1;
  if (d >= spec.outer) return 0;
  const span = Math.max(0.001, spec.outer - spec.inner);
  const t = (d - spec.inner) / span;
  return Math.max(0, Math.min(1, Math.pow(1 - t, spec.exponent)));
}

/**
 * Convenience helper combining 3D distance + radius attenuation preset.
 */
export function computeSpatialGain(
  listenerPos: Point3Like,
  sourcePos: Point3Like,
  preset: SpatialAudioPreset,
): number {
  return computeDistanceAttenuation(computeDistanceBetween(listenerPos, sourcePos), preset);
}
