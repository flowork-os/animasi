import type { TrailSample } from './catalog.ts';

export const CONVOY_PICKUP_RADIUS_M = 3.6;
export const CONVOY_GATE_RADIUS_M = 4.2;
export const TRAIL_SAMPLE_MIN_STEP_M = 0.55;
export const MAX_FREE_ROAM_TURN_RAD_PER_SEC = 2.65;

function wrapAngleDiff(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

/**
 * Steers the leader vehicle organically over open terrain toward `(targetX, targetZ)`
 * with a gentle roaming weave while far away, converging smoothly straight onto the target.
 */
export function stepFreeRoamLeader(opts: {
  x: number;
  z: number;
  rotY: number;
  targetX: number;
  targetZ: number;
  speedMps: number;
  dt: number;
  elapsed: number;
  seed: number;
  weaveScale?: number;
}): { x: number; z: number; rotY: number; stepDist: number; distToTarget: number } {
  const dx = opts.targetX - opts.x;
  const dz = opts.targetZ - opts.z;
  const distToTarget = Math.hypot(dx, dz);

  // Vehicle local -Z is forward => rotY = atan2(-(dx), -(dz))
  const directRotY = distToTarget > 0.01 ? Math.atan2(-dx, -dz) : opts.rotY;
  const weaveFactor =
    (opts.weaveScale ?? 1) *
    (distToTarget > 12 ? Math.min(1, (distToTarget - 12) / 18) : 0);
  const phase = (opts.seed % 97) * 0.13;
  const weaveAngle =
    Math.sin(opts.elapsed * 1.15 + phase) * 0.34 +
    Math.sin(opts.elapsed * 0.53 + phase * 1.7) * 0.2;
  const desiredRotY = directRotY + weaveAngle * weaveFactor;

  const maxTurn = (distToTarget < 10 ? 3.8 : MAX_FREE_ROAM_TURN_RAD_PER_SEC) * opts.dt;
  const deltaRot = wrapAngleDiff(opts.rotY, desiredRotY);
  const rotY = opts.rotY + Math.max(-maxTurn, Math.min(maxTurn, deltaRot));

  const stepDist = Math.min(opts.speedMps * opts.dt, Math.max(0.05, distToTarget + 0.2));
  const fx = -Math.sin(rotY);
  const fz = -Math.cos(rotY);

  return {
    x: opts.x + fx * stepDist,
    z: opts.z + fz * stepDist,
    rotY,
    stepDist,
    distToTarget: Math.hypot(opts.targetX - (opts.x + fx * stepDist), opts.targetZ - (opts.z + fz * stepDist)),
  };
}

/**
 * Records a breadcrumb only when the vehicle has advanced enough, and trims old
 * points behind the longest wagon chain so memory stays bounded.
 */
export function appendTrailBreadcrumb(
  trail: TrailSample[],
  sample: TrailSample,
  keepBehindDist: number,
): TrailSample[] {
  const next = trail.slice();
  const prev = next[next.length - 1];
  if (!prev || sample.dist - prev.dist >= TRAIL_SAMPLE_MIN_STEP_M) {
    next.push(sample);
  }
  const minDist = sample.dist - keepBehindDist;
  let cut = 0;
  while (cut < next.length - 2 && next[cut + 1].dist < minDist) {
    cut += 1;
  }
  return cut > 0 ? next.slice(cut) : next;
}
