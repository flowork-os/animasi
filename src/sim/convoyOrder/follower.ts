import type { TrailSample } from './catalog.ts';
import { WAGON_FIRST_OFFSET_M, WAGON_SPACING_M } from './defs.ts';

export interface FollowerPose {
  x: number;
  z: number;
  rotY: number;
}

function wrapAngleDiff(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

/**
 * Samples the exact arc-length position & tangent rotation behind the leader
 * along the recorded/planned path so coupled wagons curve naturally without kinking.
 */
export function sampleTrailAtDistance(path: readonly TrailSample[], targetDist: number): FollowerPose {
  if (path.length === 0) return { x: 0, z: 0, rotY: 0 };
  const first = path[0];
  if (targetDist <= first.dist) {
    // Extrapolate smoothly straight behind the start tangent so coupled wagons
    // never pile up on top of each other right at spawn or after trail trimming.
    const backX = Math.sin(first.rotY);
    const backZ = Math.cos(first.rotY);
    const extra = first.dist - targetDist;
    return {
      x: first.x + backX * extra,
      z: first.z + backZ * extra,
      rotY: first.rotY,
    };
  }
  const last = path[path.length - 1];
  if (targetDist >= last.dist) {
    return { x: last.x, z: last.z, rotY: last.rotY };
  }

  let lo = 0;
  let hi = path.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (path[mid].dist <= targetDist) lo = mid;
    else hi = mid;
  }
  const a = path[lo];
  const b = path[hi];
  const span = b.dist - a.dist;
  const t = span > 1e-5 ? (targetDist - a.dist) / span : 0;
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    rotY: a.rotY + wrapAngleDiff(a.rotY, b.rotY) * t,
  };
}

/**
 * Computes hitch-aligned world poses for every attached wagon trailing behind `leaderDist`.
 */
export function computeWagonChainPoses(
  path: readonly TrailSample[],
  leaderDist: number,
  attachedCount: number,
): FollowerPose[] {
  const poses: FollowerPose[] = [];
  for (let i = 0; i < attachedCount; i++) {
    const wagonDist = leaderDist - (WAGON_FIRST_OFFSET_M + i * WAGON_SPACING_M);
    poses.push(sampleTrailAtDistance(path, wagonDist));
  }
  return poses;
}
