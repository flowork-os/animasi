import {
  QUIZ_MAX_BILLBOARDS,
  QUIZ_MIN_TARGET_SPACING_M,
  QUIZ_TARGETS_PER_BILLBOARD,
} from './constants.ts';
import { computeQuizMinBillboardSpacing, isInsideBrandingZone } from './pool.ts';
import type { EduBrandingZone, EduOrderedTarget, QuizBillboardSelection } from './types.ts';

/**
 * Orders Find It! (`quiz`) candidates along a deterministic nearest-neighbor sweep
 * starting closest to the map origin so consecutive targets flow naturally.
 */
export function sortQuizTargetsSpatially(
  targets: ReadonlyArray<EduOrderedTarget>,
): EduOrderedTarget[] {
  if (targets.length <= 2) return targets.slice();
  const remaining = targets.slice().sort((a, b) => {
    const da = Math.hypot(a.x, a.z);
    const db = Math.hypot(b.x, b.z);
    if (Math.abs(da - db) > 1e-3) return da - db;
    return (a.id ?? '').localeCompare(b.id ?? '');
  });
  const ordered: EduOrderedTarget[] = [remaining.shift()!];
  while (remaining.length > 0) {
    const last = ordered[ordered.length - 1];
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const d = Math.hypot(remaining[i].x - last.x, remaining[i].z - last.z);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    ordered.push(remaining.splice(bestIdx, 1)[0]);
  }
  return ordered;
}

/**
 * Shared single source of truth for Find It! (`quiz`) spacing & ad rhythm:
 * - Enforces minimum `QUIZ_MIN_TARGET_SPACING_M` (36m) between counted targets.
 * - Enforces minimum `computeQuizMinBillboardSpacing(terrainSize)` (78m, 62m floor) between billboards.
 * - Applies repeating `1 yes, 2 no` cycle (`QUIZ_TARGETS_PER_BILLBOARD = 3`).
 * - Excludes special branding zones (`floworkos.com` & `FLOW KIDS TV`).
 * - Caps total billboards at `QUIZ_MAX_BILLBOARDS` (12) so large maps stay clean & fast.
 */
export function selectQuizBillboardTargets(
  rawTargets: ReadonlyArray<EduOrderedTarget>,
  terrainSize: number,
  brandingZones?: ReadonlyArray<EduBrandingZone>,
): QuizBillboardSelection {
  const safeHalf = Math.max(48, terrainSize * 0.44);
  const clampIn = (v: number) => Math.max(-safeHalf * 0.94, Math.min(safeHalf * 0.94, v));
  const minBbSpacing = computeQuizMinBillboardSpacing(terrainSize);

  const spacedTargets: EduOrderedTarget[] = [];
  for (const cand of rawTargets) {
    if (isInsideBrandingZone(cand.x, cand.z, brandingZones)) continue;
    let tooCloseToTarget = false;
    for (const prev of spacedTargets) {
      if (Math.hypot(cand.x - prev.x, cand.z - prev.z) < QUIZ_MIN_TARGET_SPACING_M) {
        tooCloseToTarget = true;
        break;
      }
    }
    if (!tooCloseToTarget) spacedTargets.push(cand);
  }

  const billboardTargets: EduOrderedTarget[] = [];
  const billboardTargetIds = new Set<string>();
  const placedCoords: Array<{ x: number; z: number }> = [];
  let targetsSinceBillboard = QUIZ_TARGETS_PER_BILLBOARD - 1;

  for (let i = 0; i < spacedTargets.length && billboardTargets.length < QUIZ_MAX_BILLBOARDS; i++) {
    const target = spacedTargets[i];
    const wantsBillboard = targetsSinceBillboard >= QUIZ_TARGETS_PER_BILLBOARD - 1;
    if (!wantsBillboard) {
      targetsSinceBillboard += 1;
      continue;
    }

    const cx = clampIn(target.x);
    const cz = clampIn(target.z);
    if (isInsideBrandingZone(cx, cz, brandingZones)) continue;

    let tooCloseToBillboard = false;
    for (const p of placedCoords) {
      if (Math.hypot(cx - p.x, cz - p.z) < minBbSpacing) {
        tooCloseToBillboard = true;
        break;
      }
    }
    if (tooCloseToBillboard) continue;

    billboardTargets.push(target);
    if (target.id) billboardTargetIds.add(target.id);
    placedCoords.push({ x: cx, z: cz });
    targetsSinceBillboard = 0;
  }

  return { spacedTargets, billboardTargets, billboardTargetIds };
}
