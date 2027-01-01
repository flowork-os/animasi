/**
 * Single source of truth for Fase 16 curved asphalt roads.
 * Both the 3D ribbon mesh, hero movement, gantry billboard, and shoulder
 * scatter validator query this exact pure curve function so nothing ever
 * drifts onto or blocks the asphalt lane.
 */

export type RoadCurveKind =
  | 'straight'
  | 'sweep_left'
  | 'sweep_right'
  | 's_curve'
  | 'winding'
  | 'gentle_bend_pair';

export interface RoadCurveSpec {
  kind: RoadCurveKind;
  halfWidthM: number;
  amplitudeM: number;
  wavelengthM: number;
  phaseRad: number;
  /** Slight base offset so the hero lane sits naturally in frame. */
  baseCenterX: number;
}

export const ALL_ROAD_CURVE_KINDS: readonly RoadCurveKind[] = [
  'straight',
  'sweep_left',
  'sweep_right',
  's_curve',
  'winding',
  'gentle_bend_pair',
];

function hashCurve(seed: number, slot: number, salt: number): number {
  let h = (seed ^ Math.imul(slot + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Picks a varied road curve for each slot, guaranteeing no two consecutive
 * slots share the same curve kind (unless explicitly forced straight for a shot).
 */
export function buildRoadCurveForSlot(
  seed: number,
  slotIndex: number,
  opts?: { forceStraight?: boolean; halfWidthM?: number; baseCenterX?: number },
): RoadCurveSpec {
  const halfWidthM = Math.max(2.2, Math.min(4.6, opts?.halfWidthM ?? 2.85));
  const baseCenterX = opts?.baseCenterX ?? 0;
  if (opts?.forceStraight) {
    return { kind: 'straight', halfWidthM, amplitudeM: 0, wavelengthM: 48, phaseRad: 0, baseCenterX };
  }

  const n = ALL_ROAD_CURVE_KINDS.length;
  const s = seed >>> 0;
  let idx = hashCurve(s, 0, 907) % n;
  const targetSlot = Math.max(0, slotIndex);
  for (let i = 1; i <= targetSlot; i++) {
    const raw = hashCurve(s, i, 907) % n;
    idx = raw === idx ? (raw + 1 + (hashCurve(s, i, 911) % (n - 1))) % n : raw;
  }

  const kind = ALL_ROAD_CURVE_KINDS[idx];
  const r1 = (hashCurve(seed >>> 0, slotIndex, 919) % 1000) / 1000;
  const r2 = (hashCurve(seed >>> 0, slotIndex, 929) % 1000) / 1000;

  switch (kind) {
    case 'straight':
      return { kind, halfWidthM, amplitudeM: 0, wavelengthM: 52, phaseRad: 0, baseCenterX };
    case 'sweep_left':
      return { kind, halfWidthM, amplitudeM: 5.5 + r1 * 4.5, wavelengthM: 76 + r2 * 18, phaseRad: 0, baseCenterX };
    case 'sweep_right':
      return { kind, halfWidthM, amplitudeM: 5.5 + r1 * 4.5, wavelengthM: 76 + r2 * 18, phaseRad: 0, baseCenterX };
    case 's_curve':
      return { kind, halfWidthM, amplitudeM: 4.8 + r1 * 3.6, wavelengthM: 44 + r2 * 14, phaseRad: r1 * Math.PI * 0.4, baseCenterX };
    case 'winding':
      return { kind, halfWidthM, amplitudeM: 3.6 + r1 * 2.8, wavelengthM: 28 + r2 * 10, phaseRad: r2 * Math.PI, baseCenterX };
    case 'gentle_bend_pair':
      return { kind, halfWidthM, amplitudeM: 4.2 + r1 * 3.2, wavelengthM: 58 + r2 * 16, phaseRad: r1 * 0.8, baseCenterX };
  }
}

/**
 * Evaluates road centerline X at world/local depth `z`.
 * Note: At `z = 0` (hero anchor), curves are eased smoothly toward `baseCenterX`
 * on sweep bends so the hero car/character always stands cleanly near center.
 */
export function getRoadCenterX(spec: RoadCurveSpec, z: number): number {
  const { kind, amplitudeM, wavelengthM, phaseRad, baseCenterX } = spec;
  if (kind === 'straight' || amplitudeM <= 0.001) return baseCenterX;

  if (kind === 'sweep_left' || kind === 'sweep_right') {
    const sign = kind === 'sweep_left' ? -1 : 1;
    // Quadratic curve fanning smoothly away in both -Z (horizon) and +Z (behind camera).
    const u = z / wavelengthM;
    return baseCenterX + sign * amplitudeM * (u * u * 2.6 + Math.abs(u) * 0.45);
  }

  if (kind === 's_curve') {
    // Anchored at z = 0 (sin(0) = 0) so hero starts dead center on asphalt.
    return baseCenterX + Math.sin((z / wavelengthM) * Math.PI * 2 + phaseRad) * amplitudeM - Math.sin(phaseRad) * amplitudeM;
  }

  if (kind === 'winding') {
    const k1 = (z / wavelengthM) * Math.PI * 2;
    const raw = Math.sin(k1 + phaseRad) * amplitudeM + Math.sin(k1 * 1.9 + phaseRad * 0.5) * amplitudeM * 0.28;
    const zero = Math.sin(phaseRad) * amplitudeM + Math.sin(phaseRad * 0.5) * amplitudeM * 0.28;
    return baseCenterX + (raw - zero);
  }

  // gentle_bend_pair: straight corridor near hero, bends symmetrically ahead/behind.
  const dz = Math.max(0, Math.abs(z) - 7.5);
  const sign = z < 0 ? -1 : 1;
  const bend = Math.sin(Math.min(Math.PI * 0.5, (dz / wavelengthM) * Math.PI * 1.5)) * amplitudeM;
  return baseCenterX + sign * bend * (Math.cos(phaseRad) >= 0 ? 1 : -1);
}

/** Half-width of the asphalt surface at depth `z`. */
export function getRoadHalfWidth(spec: RoadCurveSpec, z: number): number {
  void z;
  return spec.halfWidthM;
}

/**
 * Tangent heading angle (radians, rotation around Y axis so forward axis aligns
 * with the road direction toward `-Z`) via central finite difference.
 */
export function getRoadTangentAngle(spec: RoadCurveSpec, z: number): number {
  const eps = 0.25;
  const dx = getRoadCenterX(spec, z - eps) - getRoadCenterX(spec, z + eps);
  const dz = -2 * eps;
  return Math.atan2(dx, dz);
}

/**
 * Signed yaw angle relative to straight-ahead `-Z` (0 = straight ahead,
 * negative = curving left, positive = curving right).
 */
export function getRoadRelativeYaw(spec: RoadCurveSpec, z: number): number {
  const eps = 0.25;
  const dx = getRoadCenterX(spec, z - eps) - getRoadCenterX(spec, z + eps);
  return Math.atan2(dx, 2 * eps);
}

/**
 * Returns true if world coordinate `(x, z)` intrudes onto the asphalt road
 * (expanded by `safetyMarginM`). Enforces Rule #2 mathematically.
 */
export function isInsideAsphalt(
  x: number,
  z: number,
  spec: RoadCurveSpec,
  safetyMarginM = 0.6,
): boolean {
  const cx = getRoadCenterX(spec, z);
  const hw = getRoadHalfWidth(spec, z) + Math.max(0, safetyMarginM);
  return Math.abs(x - cx) < hw;
}
