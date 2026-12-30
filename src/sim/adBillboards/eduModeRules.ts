import {
  AD_MODE_POLICY_TABLE,
  STANDARD_EDU_OBJECT_HALF_W,
  STANDARD_LOCAL_Z_OFFSET,
  normalizeAdModeKey,
} from '../adPlatform.ts';
import {
  appendShortsGateAndDecal,
  buildSideBillboardCandidate,
  buildWashStationCandidate,
  resolveApproachVector,
} from './placementHelpers.ts';
import { selectQuizBillboardTargets } from './quizSelection.ts';
import type {
  AdBillboardInstance,
  AdBillboardPlacement,
  EduBrandingZone,
  EduOrderedTarget,
  EduStrategicContext,
} from './types.ts';

function placeOrderedEduTargets(
  instances: ReadonlyArray<AdBillboardInstance>,
  targets: ReadonlyArray<EduOrderedTarget>,
  opts: {
    idPrefix: string;
    maxBillboards: number;
    everyN: number;
    cycleOffset: number;
    alternateSides: boolean;
    useIndexForSide: boolean;
    includeSideSuffix: boolean;
    radialFallback: boolean;
    decalForwardOffset: number;
    labelIndexOf?: (target: EduOrderedTarget, i: number) => number;
    clampSafeHalf: number;
    sampleY: (x: number, z: number) => number;
    brandingZones: ReadonlyArray<EduBrandingZone>;
    isShorts: boolean;
  },
): AdBillboardPlacement[] {
  const placed: AdBillboardPlacement[] = [];
  let primaryCount = 0;
  for (let i = 0; i < targets.length && primaryCount < opts.maxBillboards; i++) {
    if (i % opts.everyN !== opts.cycleOffset) continue;
    const target = targets[i];
    const inst = instances[primaryCount % instances.length];
    const { fx, fz } = resolveApproachVector(target, i, targets, opts.radialFallback);
    const headingRotY = Math.atan2(-fx, -fz);
    const labelIdx = opts.labelIndexOf ? opts.labelIndexOf(target, i) : i;
    if (opts.isShorts) {
      const added = appendShortsGateAndDecal(placed, {
        idPrefix: `${opts.idPrefix}_${labelIdx}`,
        item: inst.item,
        anchorX: target.x,
        anchorZ: target.z,
        headingRotY,
        gateForwardOffset: 0.4,
        decalForwardOffset: opts.decalForwardOffset,
        safeHalf: opts.clampSafeHalf,
        sampleY: opts.sampleY,
        brandingZones: opts.brandingZones,
      });
      if (added) primaryCount += 1;
      continue;
    }
    const sideSeed = opts.useIndexForSide ? i : primaryCount;
    const preferredSide: 1 | -1 = !opts.alternateSides || sideSeed % 2 === 0 ? 1 : -1;
    const cand = buildSideBillboardCandidate(
      target.x,
      target.z,
      headingRotY,
      STANDARD_EDU_OBJECT_HALF_W,
      STANDARD_LOCAL_Z_OFFSET,
      preferredSide,
      inst.item,
      opts.clampSafeHalf,
      opts.brandingZones,
    );
    if (!cand) continue;
    const sideSuffix = opts.includeSideSuffix ? `_${cand.side > 0 ? 'R' : 'L'}` : '';
    placed.push({
      instanceId: `${opts.idPrefix}_${labelIdx}${sideSuffix}__${inst.item.id}`,
      item: inst.item,
      x: Number(cand.x.toFixed(2)),
      y: opts.sampleY(cand.x, cand.z),
      z: Number(cand.z.toFixed(2)),
      rotationY: cand.rotY,
      placementKind: 'side',
    });
    primaryCount += 1;
  }
  return placed;
}

/**
 * Exact SSOT placement rules for the 5 Education modes (`spell`, `az`, `shapes`, `colors`, `quiz`).
 * Returns `null` when `context.modeTag` uses fallback psychology-spaced route/corridor placement.
 */
export function computeExactEduModePlacements(
  instances: ReadonlyArray<AdBillboardInstance>,
  context: EduStrategicContext,
  terrainSize: number,
  sampleY: (x: number, z: number) => number,
  isShorts: boolean,
): AdBillboardPlacement[] | null {
  const safeHalf = Math.max(48, terrainSize * 0.44);
  const clampSafeHalf = safeHalf * 0.94;
  const brandingZones = context.brandingZones ?? [];
  const policy = AD_MODE_POLICY_TABLE[normalizeAdModeKey(context.modeTag)];

  if (context.modeTag === 'spell') {
    const targets = context.orderedTargets?.length ? context.orderedTargets : context.focalTargets;
    return placeOrderedEduTargets(instances, targets, {
      idPrefix: 'edu_spell',
      maxBillboards: policy.maxBillboards,
      everyN: policy.everyN,
      cycleOffset: policy.cycleOffset,
      alternateSides: policy.alternateSides,
      useIndexForSide: true,
      includeSideSuffix: true,
      radialFallback: false,
      decalForwardOffset: 8.6,
      clampSafeHalf,
      sampleY,
      brandingZones,
      isShorts,
    });
  }

  if (context.modeTag === 'az' || context.modeTag === 'shapes') {
    const targets = context.orderedTargets?.length ? context.orderedTargets : context.focalTargets;
    return placeOrderedEduTargets(instances, targets, {
      idPrefix: `edu_${context.modeTag}`,
      maxBillboards: policy.maxBillboards,
      everyN: policy.everyN,
      cycleOffset: policy.cycleOffset,
      alternateSides: policy.alternateSides,
      useIndexForSide: false,
      includeSideSuffix: false,
      radialFallback: false,
      decalForwardOffset: 8.8,
      clampSafeHalf,
      sampleY,
      brandingZones,
      isShorts,
    });
  }

  if (context.modeTag === 'colors') {
    const stations = context.washStations ?? [];
    const placed: AdBillboardPlacement[] = [];
    let primaryCount = 0;
    for (let i = 0; i < stations.length && primaryCount < policy.maxBillboards; i++) {
      const station = stations[i];
      const inst = instances[primaryCount % instances.length];
      if (isShorts) {
        const bScale = Math.max(0.5, Math.min(2.5, station.scale || 1));
        const added = appendShortsGateAndDecal(placed, {
          idPrefix: `edu_color_${station.id}`,
          item: inst.item,
          anchorX: station.x,
          anchorZ: station.z,
          headingRotY: station.rotationY || 0,
          // Place cleanly ahead of tunnel arches & overhead paint tank (height ~8.25m) so zero clipping
          gateForwardOffset: 9.2 * bScale,
          decalForwardOffset: 16.0 * bScale,
          safeHalf: clampSafeHalf,
          sampleY,
          brandingZones,
        });
        if (added) primaryCount += 1;
        continue;
      }
      const cand = buildWashStationCandidate(station, inst.item, safeHalf, brandingZones);
      if (!cand) continue;
      placed.push({
        instanceId: `edu_color_${station.id}__${inst.item.id}`,
        item: inst.item,
        x: Number(cand.x.toFixed(2)),
        y: sampleY(cand.x, cand.z),
        z: Number(cand.z.toFixed(2)),
        rotationY: cand.rotY,
        placementKind: 'side',
      });
      primaryCount += 1;
    }
    return placed;
  }

  if (context.modeTag === 'quiz') {
    const rawTargets = context.orderedTargets?.length ? context.orderedTargets : context.focalTargets;
    const { billboardTargets } = selectQuizBillboardTargets(rawTargets, terrainSize, brandingZones);
    return placeOrderedEduTargets(instances, billboardTargets, {
      idPrefix: 'edu_quiz',
      maxBillboards: policy.maxBillboards,
      everyN: 1,
      cycleOffset: 0,
      alternateSides: policy.alternateSides,
      useIndexForSide: false,
      includeSideSuffix: false,
      radialFallback: true,
      decalForwardOffset: 8.6,
      labelIndexOf: (target, i) => {
        const rawIdx = rawTargets.indexOf(target);
        return rawIdx >= 0 ? rawIdx : i;
      },
      clampSafeHalf,
      sampleY,
      brandingZones,
      isShorts,
    });
  }

  return null;
}
