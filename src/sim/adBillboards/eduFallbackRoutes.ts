import type { AdEffectiveVideoFormat } from '../adPlatform.ts';
import { AD_STYLE_DIMS, MAX_TOTAL_AD_BILLBOARDS } from './constants.ts';
import { computeExactEduModePlacements } from './eduModeRules.ts';
import { createSeededRng } from './normalize.ts';
import { buildWashStationCandidate, distanceToPolyline } from './placementHelpers.ts';
import { computePsychMinBillboardSpacing, isInsideBrandingZone } from './pool.ts';
import type {
  AdBillboardInstance,
  AdBillboardPlacement,
  EduStrategicContext,
  EduStrategicPoint,
} from './types.ts';

/**
 * Places reklame billboards across ALL 5 Education modes using Mode Warna's exact
 * grounded side-by-side layout, falling back to psychology-spaced roadside/corridor
 * placement for custom/other edu modes.
 */
export function computeEduStrategicPlacements(
  instances: ReadonlyArray<AdBillboardInstance>,
  context: EduStrategicContext,
  terrainSize: number,
  sampleY: (x: number, z: number) => number,
  avoidPoints: ReadonlyArray<{ x: number; z: number; radius: number }> = [],
  seed = 2026,
  videoFormat: AdEffectiveVideoFormat = '16:9',
): AdBillboardPlacement[] {
  if (instances.length === 0) return [];
  const exact = computeExactEduModePlacements(
    instances,
    context,
    terrainSize,
    sampleY,
    videoFormat === '9:16',
  );
  if (exact !== null) return exact;

  const safeHalf = Math.max(48, terrainSize * 0.44);
  const clampSafeHalf = safeHalf * 0.94;
  const clampIn = (v: number) => Math.max(-clampSafeHalf, Math.min(clampSafeHalf, v));
  const brandingZones = context.brandingZones ?? [];
  const placed: AdBillboardPlacement[] = [];
  const minSpacing = computePsychMinBillboardSpacing(terrainSize, true);
  const rng = createSeededRng(seed);

  const isFarEnoughFromBillboards = (x: number, z: number) =>
    placed.every((p) => Math.hypot(x - p.x, z - p.z) >= minSpacing);

  const isClear = (
    x: number,
    z: number,
    routePts: ReadonlyArray<EduStrategicPoint>,
    minRouteClear = 10.5,
  ) => {
    if (Math.abs(x) > clampSafeHalf || Math.abs(z) > clampSafeHalf) return false;
    if (isInsideBrandingZone(x, z, brandingZones)) return false;
    for (const a of avoidPoints) {
      if (Math.hypot(x - a.x, z - a.z) < a.radius + 3.5) return false;
    }
    if (routePts.length >= 2 && distanceToPolyline(x, z, routePts) < minRouteClear) return false;
    return isFarEnoughFromBillboards(x, z);
  };

  // Fallback edu modes: anchor wash stations first respecting minSpacing & brandingZones
  const stations = context.washStations ?? [];
  for (let sIdx = 0; sIdx < stations.length && placed.length < MAX_TOTAL_AD_BILLBOARDS; sIdx++) {
    const station = stations[sIdx];
    const inst = instances[placed.length % instances.length];
    const cand = buildWashStationCandidate(station, inst.item, safeHalf, brandingZones);
    if (!cand || !isFarEnoughFromBillboards(cand.x, cand.z)) continue;
    placed.push({
      instanceId: `edu_wash_${station.id}__${inst.item.id}`,
      item: inst.item,
      x: Number(cand.x.toFixed(2)),
      y: sampleY(cand.x, cand.z),
      z: Number(cand.z.toFixed(2)),
      rotationY: cand.rotY,
    });
  }

  // Step 1: Evenly spaced roadside billboards along active education route
  const route = context.routeWaypoints;
  if (route.length >= 2) {
    const cumLen: number[] = [0];
    for (let i = 1; i < route.length; i++) {
      cumLen.push(cumLen[i - 1] + Math.hypot(route[i].x - route[i - 1].x, route[i].z - route[i - 1].z));
    }
    const totalLen = cumLen[cumLen.length - 1];
    if (totalLen > 12) {
      const sampleAt = (dist: number) => {
        const clamped = ((dist % totalLen) + totalLen) % totalLen;
        let idx = 0;
        while (idx < cumLen.length - 2 && cumLen[idx + 1] < clamped) idx++;
        const segLen = Math.max(1e-4, cumLen[idx + 1] - cumLen[idx]);
        const t = (clamped - cumLen[idx]) / segLen;
        const a = route[idx];
        const b = route[idx + 1];
        return {
          x: a.x + (b.x - a.x) * t,
          z: a.z + (b.z - a.z) * t,
          fx: (b.x - a.x) / segLen,
          fz: (b.z - a.z) / segLen,
        };
      };

      const maxSlotsForRoute = Math.max(1, Math.min(MAX_TOTAL_AD_BILLBOARDS, Math.floor(totalLen / minSpacing)));
      const slotSpacing = totalLen / maxSlotsForRoute;
      const startPhase = (rng() * 0.35 + 0.1) * slotSpacing;

      for (let i = 0; i < maxSlotsForRoute && placed.length < MAX_TOTAL_AD_BILLBOARDS; i++) {
        const inst = instances[placed.length % instances.length];
        const baseDist = startPhase + i * slotSpacing;
        const prefSide = i % 2 === 0 ? 1 : -1;
        const halfBoard = AD_STYLE_DIMS[inst.item.style].boardW * inst.item.scale * 0.5;
        let chosen: { x: number; z: number; rotY: number } | null = null;

        for (let attempt = 0; attempt < 20 && !chosen; attempt++) {
          const shift = attempt === 0 ? 0 : (attempt % 2 === 0 ? 1 : -1) * Math.ceil(attempt / 2) * 10;
          const s = sampleAt(baseDist + shift);
          const side = attempt % 4 < 2 ? prefSide : -prefSide;
          const rx = -s.fz * side;
          const rz = s.fx * side;
          const off = 11.5 + halfBoard * 0.65 + (attempt > 8 ? 5.0 : 0);
          const cx = clampIn(s.x + rx * off);
          const cz = clampIn(s.z + rz * off);
          if (isClear(cx, cz, route, Math.max(9.5, halfBoard * 0.55 + 6.5))) {
            chosen = {
              x: cx,
              z: cz,
              rotY: Math.atan2(-s.fx * 0.72 - rx * 0.68, -s.fz * 0.72 - rz * 0.68),
            };
          }
        }
        if (!chosen) continue;
        placed.push({
          instanceId: `edu_route_${i}__${inst.item.id}`,
          item: inst.item,
          x: Number(chosen.x.toFixed(2)),
          y: sampleY(chosen.x, chosen.z),
          z: Number(chosen.z.toFixed(2)),
          rotationY: chosen.rotY,
        });
      }
      return placed;
    }
  }

  // Step 2: Non-route edu modes — place along seek corridors from map center toward targets
  const targets = context.focalTargets;
  if (targets.length > 0) {
    const startIdx = Math.floor(rng() * targets.length);
    const maxSeekSlots = Math.min(MAX_TOTAL_AD_BILLBOARDS, Math.max(2, Math.floor((safeHalf * 6.2) / minSpacing)));
    for (let i = 0; i < targets.length && placed.length < maxSeekSlots; i++) {
      const target = targets[(startIdx + i) % targets.length];
      const inst = instances[placed.length % instances.length];
      const distFromOrigin = Math.hypot(target.x, target.z);
      if (distFromOrigin < 28) continue;

      const dirX = target.x / distFromOrigin;
      const dirZ = target.z / distFromOrigin;
      const perpX = -dirZ;
      const perpZ = dirX;
      const side = i % 2 === 0 ? 1 : -1;

      let chosen: { x: number; z: number; rotY: number } | null = null;
      for (const frac of [0.52, 0.72, 0.36]) {
        const cx = clampIn(target.x * frac + perpX * side * 14);
        const cz = clampIn(target.z * frac + perpZ * side * 14);
        if (isClear(cx, cz, route, 9.5)) {
          chosen = {
            x: cx,
            z: cz,
            rotY: Math.atan2(-dirX * 0.72 - perpX * side * 0.68, -dirZ * 0.72 - perpZ * side * 0.68),
          };
          break;
        }
      }
      if (!chosen) continue;
      placed.push({
        instanceId: `edu_seek_${i}__${inst.item.id}`,
        item: inst.item,
        x: Number(chosen.x.toFixed(2)),
        y: sampleY(chosen.x, chosen.z),
        z: Number(chosen.z.toFixed(2)),
        rotationY: chosen.rotY,
      });
    }
  }

  return placed;
}
