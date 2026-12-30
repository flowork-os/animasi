import {
  SHORTS_ROAD_DECAL_D_M,
  SHORTS_ROAD_DECAL_W_M,
  isAdCampaignActive,
  type AdEffectiveVideoFormat,
} from '../adPlatform.ts';
import type { MapAdMode, MapAdSlotSpec } from '../../maps/types.ts';
import { MAX_TOTAL_AD_BILLBOARDS } from './constants.ts';
import {
  appendShortsGateAndDecal,
  buildWashStationCandidate,
  computeShortsGateMetrics,
} from './placementHelpers.ts';
import {
  buildAdPoolOrDefault,
  computePsychMinBillboardSpacing,
  isInsideBrandingZone,
} from './pool.ts';
import type {
  AdBillboardItem,
  AdBillboardPlacement,
  AdBillboardsConfig,
  EduBrandingZone,
  EduStrategicContext,
  WashStationTarget,
} from './types.ts';

/**
 * Places reklame billboards right beside wash station objects (`color_tunnel` & `foam_car_wash`).
 * - Strictly 1 billboard per wash station (never stacks multiple billboards on the same booth).
 * - Enforces `computePsychMinBillboardSpacing(terrainSize, false)` so closely clustered booths never spam.
 */
export function computeWashStationPlacements(
  config: AdBillboardsConfig,
  washStations: ReadonlyArray<WashStationTarget>,
  terrainSize: number,
  sampleY: (x: number, z: number) => number,
  brandingZones?: ReadonlyArray<EduBrandingZone>,
  videoFormat: AdEffectiveVideoFormat = '16:9',
): AdBillboardPlacement[] {
  if (!config.enabled || washStations.length === 0) return [];
  const safeHalf = Math.max(48, terrainSize * 0.46);
  const minSpacing = computePsychMinBillboardSpacing(terrainSize, false);
  const { uniqueItems, pool } = buildAdPoolOrDefault(config);
  if (pool.length === 0) return [];

  const placed: AdBillboardPlacement[] = [];
  const primaryCoords: Array<{ x: number; z: number }> = [];

  for (let i = 0; i < washStations.length && primaryCoords.length < MAX_TOTAL_AD_BILLBOARDS; i++) {
    const station = washStations[i];
    const item =
      primaryCoords.length < uniqueItems.length
        ? uniqueItems[primaryCoords.length]
        : pool[primaryCoords.length % pool.length].item;

    if (videoFormat === '9:16') {
      const bScale = Math.max(0.5, Math.min(2.5, station.scale || 1));
      const beforeLen = placed.length;
      const gx = station.x + Math.sin(station.rotationY || 0) * (9.2 * bScale);
      const gz = station.z + Math.cos(station.rotationY || 0) * (9.2 * bScale);
      if (primaryCoords.some((p) => Math.hypot(gx - p.x, gz - p.z) < minSpacing)) continue;
      const added = appendShortsGateAndDecal(placed, {
        idPrefix: `wash_${station.id}_0`,
        item,
        anchorX: station.x,
        anchorZ: station.z,
        headingRotY: station.rotationY || 0,
        gateForwardOffset: 9.2 * bScale,
        decalForwardOffset: 16.0 * bScale,
        safeHalf,
        sampleY,
        brandingZones,
      });
      if (added && placed.length > beforeLen) {
        primaryCoords.push({ x: placed[beforeLen].x, z: placed[beforeLen].z });
      }
      continue;
    }

    const cand = buildWashStationCandidate(station, item, safeHalf, brandingZones);
    if (!cand) continue;
    if (primaryCoords.some((p) => Math.hypot(cand.x - p.x, cand.z - p.z) < minSpacing)) continue;

    placed.push({
      instanceId: `wash_${station.id}_0__${item.id}`,
      item,
      x: Number(cand.x.toFixed(2)),
      y: sampleY(cand.x, cand.z),
      z: Number(cand.z.toFixed(2)),
      rotationY: cand.rotY,
      placementKind: 'side',
    });
    primaryCoords.push({ x: cand.x, z: cand.z });
  }

  return placed;
}

/**
 * Renders calibrated precision slots from `src/maps/<id>/adSlots.json` for `16:9` side
 * billboards and `9:16` Shorts overhead gates (+ paired flat road decal).
 */
export function computeCalibratedSlotPlacements(
  config: AdBillboardsConfig,
  mapAdSlots: ReadonlyArray<MapAdSlotSpec>,
  sampleY: (x: number, z: number) => number,
  brandingZones?: ReadonlyArray<EduBrandingZone>,
  videoFormat: AdEffectiveVideoFormat = '16:9',
  surfaceMode?: MapAdMode | null,
  safeHalf?: number,
): AdBillboardPlacement[] {
  if (!config.enabled || mapAdSlots.length === 0) return [];
  const matching = mapAdSlots.filter((s) => {
    if (s.format !== videoFormat) return false;
    if (surfaceMode && !s.modes.includes(surfaceMode)) return false;
    if (isInsideBrandingZone(s.x, s.z, brandingZones)) return false;
    return true;
  });
  if (matching.length === 0) return [];

  const { pool } = buildAdPoolOrDefault(config, 'manual');
  if (pool.length === 0) return [];

  const placed: AdBillboardPlacement[] = [];
  const clampHalf = safeHalf ?? 200;

  for (let i = 0; i < matching.length && placed.length < MAX_TOTAL_AD_BILLBOARDS; i++) {
    const slot = matching[i];
    const baseItem = pool[i % pool.length].item;
    const item: AdBillboardItem = {
      ...baseItem,
      style: slot.style ?? baseItem.style,
      scale: Math.min(baseItem.scale || 1, slot.maxScale || 1),
      protectedSlot: slot.protected || baseItem.protectedSlot,
    };

    if (videoFormat === '9:16' && slot.kind === 'shorts_gate') {
      const gm = computeShortsGateMetrics(item);
      placed.push({
        instanceId: `map_slot_${slot.id}__${item.id}`,
        item,
        x: slot.x,
        y: sampleY(slot.x, slot.z) + (slot.groundOffsetY || 0),
        z: slot.z,
        rotationY: slot.headingRotY,
        overhead: true,
        poleHalfSpan: slot.driveHalfSpanM ?? gm.poleHalfSpan,
        placementKind: 'shorts_gate',
      });
      const decalOff = slot.decalOffsetForwardM ?? 8.6;
      const dx = Math.max(-clampHalf, Math.min(clampHalf, slot.x + Math.sin(slot.headingRotY) * decalOff));
      const dz = Math.max(-clampHalf, Math.min(clampHalf, slot.z + Math.cos(slot.headingRotY) * decalOff));
      if (!isInsideBrandingZone(dx, dz, brandingZones)) {
        placed.push({
          instanceId: `map_slot_${slot.id}_decal__${item.id}`,
          item,
          x: Number(dx.toFixed(2)),
          y: sampleY(dx, dz),
          z: Number(dz.toFixed(2)),
          rotationY: slot.headingRotY,
          placementKind: 'road_decal',
          decalW: SHORTS_ROAD_DECAL_W_M,
          decalD: SHORTS_ROAD_DECAL_D_M,
        });
      }
    } else {
      placed.push({
        instanceId: `map_slot_${slot.id}__${item.id}`,
        item,
        x: slot.x,
        y: sampleY(slot.x, slot.z) + (slot.groundOffsetY || 0),
        z: slot.z,
        rotationY: slot.headingRotY,
        placementKind: 'side',
      });
    }
  }
  return placed;
}

export function resolveSurfaceSlotPlacements(
  config: AdBillboardsConfig,
  terrainSize: number,
  sampleY: (x: number, z: number) => number,
  brandingZones: ReadonlyArray<EduBrandingZone>,
  videoFormat: AdEffectiveVideoFormat,
  surfMode: MapAdMode,
  eduContext?: EduStrategicContext | null,
): AdBillboardPlacement[] {
  const mapSlots = eduContext?.mapAdSlots ?? [];
  if (mapSlots.length > 0) {
    const safeHalfSlot = Math.max(48, terrainSize * 0.44);
    const calibrated = computeCalibratedSlotPlacements(
      config,
      mapSlots,
      sampleY,
      brandingZones,
      videoFormat,
      surfMode,
      safeHalfSlot,
    );
    if (calibrated.length > 0) return calibrated;
  }

  const stations = eduContext?.washStations ?? [];
  if (stations.length > 0) {
    const activeCfg: AdBillboardsConfig = {
      ...config,
      items: config.items.filter((it) => isAdCampaignActive(it, Date.now(), 'manual')),
    };
    const washPlaced = computeWashStationPlacements(activeCfg, stations, terrainSize, sampleY, brandingZones, videoFormat);
    if (washPlaced.length > 0) return washPlaced;
  }

  // Fallback for custom maps without adSlots.json: spawn 4 clean ring slots using default pool
  const fallbackPool = buildAdPoolOrDefault(config, 'manual').pool;
  if (fallbackPool.length > 0) {
    const safeHalfFb = Math.max(48, terrainSize * 0.41);
    const ringR = Math.max(38, safeHalfFb * 0.62);
    const fallbackPlaced: AdBillboardPlacement[] = [];
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const fx = Math.cos(ang) * ringR;
      const fz = Math.sin(ang) * ringR;
      if (isInsideBrandingZone(fx, fz, brandingZones)) continue;
      const inst = fallbackPool[i % fallbackPool.length];
      const gm = videoFormat === '9:16' ? computeShortsGateMetrics(inst.item) : null;
      fallbackPlaced.push({
        instanceId: `surface_fb_${surfMode}_${i}__${inst.item.id}`,
        item: inst.item,
        x: Number(fx.toFixed(2)),
        y: sampleY(fx, fz),
        z: Number(fz.toFixed(2)),
        rotationY: Math.atan2(-fx, -fz),
        placementKind: videoFormat === '9:16' ? 'shorts_gate' : 'side',
        ...(gm ? { overhead: true, poleHalfSpan: gm.poleHalfSpan } : {}),
      });
    }
    return fallbackPlaced;
  }
  return [];
}
