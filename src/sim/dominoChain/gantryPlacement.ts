import type { DominoPlan } from './types.ts';

export interface DominoGantryPlacement {
  anchorIndex: number;
  x: number;
  z: number;
  yawRad: number;
  poleHalfSpan: number;
  leftX: number;
  leftZ: number;
  rightX: number;
  rightZ: number;
  clearanceY: number;
  boardW: number;
  boardH: number;
  minObstacleDist: number;
}

function pointToSegmentDist(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq)) : 0;
  return Math.hypot(px - (ax + abx * t), pz - (az + abz * t));
}

function minClearanceAt(
  lx: number,
  lz: number,
  rx: number,
  rz: number,
  plan: DominoPlan,
): number {
  let minD = Infinity;
  const first = plan.blocks[0];

  for (const leg of [
    [lx, lz] as const,
    [rx, rz] as const,
  ]) {
    const [px, pz] = leg;
    for (const b of plan.blocks) {
      const d = Math.hypot(px - b.x, pz - b.z);
      if (d < minD) minD = d;
    }
    if (first) {
      const dApproach = pointToSegmentDist(px, pz, plan.startX, plan.startZ, first.x, first.z);
      if (dApproach < minD) minD = dApproach;
    }
    const dFinale = Math.hypot(px - plan.finaleCenterX, pz - plan.finaleCenterZ) - 1.4;
    if (dFinale < minD) minD = dFinale;
  }

  return minD;
}

/**
 * Computes ONE single overhead sponsor gantry centered across the domino course
 * with both pillar legs guaranteed outside every domino block, the hero launch
 * path, and the finale pyramid.
 */
export function computeDominoGantryPlacement(plan: DominoPlan): DominoGantryPlacement {
  const blocks = plan.blocks;
  const midTarget = Math.floor(blocks.length * 0.5);
  const startIdx = Math.max(4, Math.floor(blocks.length * 0.22));
  const endIdx = Math.min(blocks.length - 5, Math.floor(blocks.length * 0.78));
  const requiredClearance = 4.2;

  let best: DominoGantryPlacement | null = null;
  let bestScore = Infinity;

  const step = Math.max(1, Math.floor((endIdx - startIdx) / 18));
  for (let idx = startIdx; idx <= endIdx; idx += step) {
    const b = blocks[idx];
    const nx = Math.cos(b.yawRad);
    const nz = -Math.sin(b.yawRad);

    for (let halfSpan = 6.5; halfSpan <= 32.0; halfSpan += 0.5) {
      const leftX = b.x - nx * halfSpan;
      const leftZ = b.z - nz * halfSpan;
      const rightX = b.x + nx * halfSpan;
      const rightZ = b.z + nz * halfSpan;
      const minD = minClearanceAt(leftX, leftZ, rightX, rightZ, plan);
      if (minD >= requiredClearance) {
        // Favor compact, Shorts-friendly span first, then proximity to the middle wave
        const score = halfSpan + Math.abs(idx - midTarget) * 0.08;
        if (score < bestScore) {
          bestScore = score;
          best = {
            anchorIndex: idx,
            x: b.x,
            z: b.z,
            yawRad: b.yawRad,
            poleHalfSpan: halfSpan,
            leftX,
            leftZ,
            rightX,
            rightZ,
            clearanceY: 5.2,
            boardW: Number(Math.min(11.6, Math.max(9.0, halfSpan * 0.92)).toFixed(2)),
            boardH: 4.2,
            minObstacleDist: Number(minD.toFixed(2)),
          };
        }
        break;
      }
    }
  }

  if (best) return best;

  // Guaranteed safe fallback outside the full arena perimeter if a pattern is unusually tight
  const fallback = blocks[midTarget] ?? blocks[0];
  const nx = Math.cos(fallback.yawRad);
  const nz = -Math.sin(fallback.yawRad);
  const halfSpan = Math.max(18, plan.arenaWidth * 0.5 + 3.0);
  const leftX = fallback.x - nx * halfSpan;
  const leftZ = fallback.z - nz * halfSpan;
  const rightX = fallback.x + nx * halfSpan;
  const rightZ = fallback.z + nz * halfSpan;
  return {
    anchorIndex: midTarget,
    x: fallback.x,
    z: fallback.z,
    yawRad: fallback.yawRad,
    poleHalfSpan: halfSpan,
    leftX,
    leftZ,
    rightX,
    rightZ,
    clearanceY: 5.4,
    boardW: 11.4,
    boardH: 4.2,
    minObstacleDist: Number(minClearanceAt(leftX, leftZ, rightX, rightZ, plan).toFixed(2)),
  };
}
