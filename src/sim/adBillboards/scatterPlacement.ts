import { isAdCampaignActive, normalizeAdModeKey, type AdEffectiveVideoFormat } from '../adPlatform.ts';
import { computeEduStrategicPlacements } from './eduFallbackRoutes.ts';
import { createSeededRng } from './normalize.ts';
import { computeShortsGateMetrics } from './placementHelpers.ts';
import {
  buildAdPoolOrDefault,
  computePsychMinBillboardSpacing,
  isInsideBrandingZone,
} from './pool.ts';
import type {
  AdBillboardPlacement,
  AdBillboardsConfig,
  EduStrategicContext,
} from './types.ts';
import { computeWashStationPlacements, resolveSurfaceSlotPlacements } from './washAndSlots.ts';

/**
 * Generates non-overlapping deterministic placements across ANY map size & mode.
 * - Hardcoded psychology spacing (`computePsychMinBillboardSpacing`) ALWAYS prevents ad spam!
 * - In ALL 5 Education modes, lines active paths / seek corridors with strategic billboards.
 * - In Tempur (`battle`), Jalur (`track`), and Bebas (`free`/`manual`), mounts calibrated precision
 *   map slots (`src/maps/<id>/adSlots.json`) so reklame is ALWAYS visible!
 * - When `videoFormat === '9:16'`, switches to centered pass-through `shorts_gate` + flat `road_decal`.
 */
export function computeAdBillboardPlacements(
  config: AdBillboardsConfig,
  terrainSize: number,
  sampleY: (x: number, z: number) => number,
  avoidPoints: ReadonlyArray<{ x: number; z: number; radius: number }> = [],
  eduContext?: EduStrategicContext | null,
  videoFormat: AdEffectiveVideoFormat = '16:9',
): AdBillboardPlacement[] {
  if (!config.enabled) return [];

  const brandingZones = eduContext?.brandingZones ?? [];
  const surfMode = eduContext?.surfaceMode;
  const isEduActive =
    Boolean(eduContext?.active) &&
    ((eduContext?.routeWaypoints.length ?? 0) >= 2 ||
      (eduContext?.focalTargets.length ?? 0) > 0 ||
      (eduContext?.orderedTargets?.length ?? 0) > 0 ||
      (eduContext?.washStations?.length ?? 0) > 0);

  const activeModeKey = normalizeAdModeKey(eduContext?.active ? eduContext.modeTag : 'manual');

  if (isEduActive && eduContext && (config.autoEduStrategic || config.pattern === 'wash_only')) {
    const { uniquePool } = buildAdPoolOrDefault(config, activeModeKey);
    const strategic = computeEduStrategicPlacements(
      uniquePool,
      eduContext,
      terrainSize,
      sampleY,
      avoidPoints,
      config.seed,
      videoFormat,
    );
    if (strategic.length > 0) return strategic;
    if (surfMode) {
      return resolveSurfaceSlotPlacements(config, terrainSize, sampleY, brandingZones, videoFormat, surfMode, eduContext);
    }
    return strategic;
  }

  if (config.pattern === 'wash_only') {
    if (surfMode) {
      return resolveSurfaceSlotPlacements(config, terrainSize, sampleY, brandingZones, videoFormat, surfMode, eduContext);
    }
    const stations = eduContext?.washStations ?? [];
    const activeCfg: AdBillboardsConfig = {
      ...config,
      items: config.items.filter((it) => isAdCampaignActive(it, Date.now(), 'manual')),
    };
    return computeWashStationPlacements(activeCfg, stations, terrainSize, sampleY, brandingZones, videoFormat);
  }

  // Non-wash patterns (`random_all`, `center_cluster`, `ring`)
  const { pool: instances } = buildAdPoolOrDefault(config, 'manual');
  if (instances.length === 0) return [];

  const safeHalf = Math.max(48, terrainSize * 0.41);
  const minSpacing = computePsychMinBillboardSpacing(terrainSize, false);
  const rng = createSeededRng(config.seed);

  const isTooCloseToAvoid = (x: number, z: number, pad = 0) => {
    if (isInsideBrandingZone(x, z, brandingZones)) return true;
    for (const a of avoidPoints) {
      if (Math.hypot(x - a.x, z - a.z) < a.radius + pad) return true;
    }
    return false;
  };

  const isShortsScatter = videoFormat === '9:16';

  if (config.pattern === 'ring') {
    const ringR = Math.max(28, safeHalf * 0.72);
    const maxOnRing = Math.max(1, Math.min(instances.length, Math.floor((2 * Math.PI * ringR) / minSpacing)));
    const phase = rng() * Math.PI * 2;
    const placedRing: AdBillboardPlacement[] = [];
    for (let i = 0; i < maxOnRing; i++) {
      const inst = instances[i];
      const ang = phase + (i / maxOnRing) * Math.PI * 2;
      const jitterR = (rng() - 0.5) * Math.min(18, safeHalf * 0.08);
      const x = Math.max(-safeHalf * 0.9, Math.min(safeHalf * 0.9, Math.cos(ang) * (ringR + jitterR)));
      const z = Math.max(-safeHalf * 0.9, Math.min(safeHalf * 0.9, Math.sin(ang) * (ringR + jitterR)));
      if (isInsideBrandingZone(x, z, brandingZones)) continue;
      if (placedRing.some((p) => Math.hypot(x - p.x, z - p.z) < minSpacing)) continue;
      const gm = isShortsScatter ? computeShortsGateMetrics(inst.item) : null;
      placedRing.push({
        instanceId: inst.instanceId,
        item: inst.item,
        x: Number(x.toFixed(2)),
        y: sampleY(x, z),
        z: Number(z.toFixed(2)),
        rotationY: Math.atan2(-x, -z),
        placementKind: isShortsScatter ? 'shorts_gate' : 'side',
        ...(gm ? { overhead: true, poleHalfSpan: gm.poleHalfSpan } : {}),
      });
    }
    return placedRing;
  }

  const limit = config.pattern === 'center_cluster' ? Math.min(safeHalf * 0.58, 130) : safeHalf * 0.9;
  const placed: AdBillboardPlacement[] = [];
  for (let i = 0; i < instances.length; i++) {
    const inst = instances[i];
    let bestX = 0;
    let bestZ = 0;
    let accepted = false;

    for (let attempt = 0; attempt < 64; attempt++) {
      const cx = (rng() * 2 - 1) * limit;
      const cz = (rng() * 2 - 1) * limit;
      if (isInsideBrandingZone(cx, cz, brandingZones)) continue;
      if (attempt < 48 && isTooCloseToAvoid(cx, cz, 12)) continue;
      if (placed.every((p) => Math.hypot(cx - p.x, cz - p.z) >= minSpacing)) {
        bestX = cx;
        bestZ = cz;
        accepted = true;
        break;
      }
    }

    if (!accepted) continue;
    const faceToCenter = Math.atan2(-bestX, -bestZ);
    const gm = isShortsScatter ? computeShortsGateMetrics(inst.item) : null;
    placed.push({
      instanceId: inst.instanceId,
      item: inst.item,
      x: Number(bestX.toFixed(2)),
      y: sampleY(bestX, bestZ),
      z: Number(bestZ.toFixed(2)),
      rotationY: faceToCenter + (rng() - 0.5) * 1.15,
      placementKind: isShortsScatter ? 'shorts_gate' : 'side',
      ...(gm ? { overhead: true, poleHalfSpan: gm.poleHalfSpan } : {}),
    });
  }

  return placed;
}
