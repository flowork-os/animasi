import type { MapLanesFile } from '../../maps/types.ts';
import type { SceneObject, TerrainState } from '../types.ts';
import type { VClipAction } from './types.ts';
import { classifyVClipMapObject } from './worldCatalog.ts';
import {
  classifySpotZone,
  hashMapSpotKey,
  isDryAt,
  isNearWater,
  isVClipCarAction,
  pickSpotShuffleIndex,
  sampleSlopeAt,
  VCLIP_COMPASS_LABELS,
  VCLIP_SPOT_FILTER_OPTIONS,
  yawIndexFromRad,
  type VClipResolvedSpot,
  type VClipSpotAnchor,
  type VClipSpotFilter,
  type VClipSpotZone,
} from './mapSpotsMath.ts';

export {
  hashMapSpotKey,
  isVClipCarAction,
  VCLIP_COMPASS_LABELS,
  VCLIP_SPOT_FILTER_OPTIONS,
  type VClipResolvedSpot,
  type VClipSpotAnchor,
  type VClipSpotFilter,
  type VClipSpotZone,
};

/**
 * Generates dozens–hundreds of safe multi-zone spot anchors across any real map.
 * Scans terrain bounds, water shoreline, slope safety, scenic props, and lanes.
 */
export function generateMapSpotAnchors(
  terrain: TerrainState,
  objects: readonly SceneObject[] = [],
  lanesFile?: MapLanesFile | null,
  mapId?: string,
): VClipSpotAnchor[] {
  const anchors: VClipSpotAnchor[] = [];
  const half = Math.max(24, terrain.size * 0.5);
  const safeHalf = Math.max(16, half * 0.72);
  const maxSlope = 0.48;
  const pushed = new Set<string>();

  const pushAnchor = (zone: VClipSpotZone, x: number, z: number, headingRotY: number, laneWidthM?: number, slopeVal?: number) => {
    const cx = Math.max(-safeHalf, Math.min(safeHalf, Math.round(x * 10) / 10));
    const cz = Math.max(-safeHalf, Math.min(safeHalf, Math.round(z * 10) / 10));
    const key = `${zone}:${Math.round(cx / 4)}:${Math.round(cz / 4)}`;
    if (pushed.has(key)) return;
    const slope = slopeVal ?? sampleSlopeAt(terrain, cx, cz);
    if (zone !== 'lane' && (slope > maxSlope || !isDryAt(terrain, cx, cz))) return;
    pushed.add(key);
    anchors.push({ id: `${zone}_${anchors.length + 1}`, zone, x: cx, z: cz, yawIndex: yawIndexFromRad(headingRotY), baseHeadingRotY: headingRotY, laneWidthM, slope });
  };

  for (const lane of lanesFile?.lanes ?? []) {
    const pts = lane.points ?? [];
    for (let i = 0; i < pts.length; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % pts.length] ?? p0;
      const dx = p1.x - p0.x, dz = p1.z - p0.z;
      const len = Math.hypot(dx, dz);
      const hasDir = len > 0.05;
      const heading = hasDir ? Math.atan2(dx, dz) : 0;
      const nx = hasDir ? -dz / len : 0, nz = hasDir ? dx / len : 0;
      const laneOff = Math.min(2.4, (lane.widthM ?? 8) * 0.22);
      for (const t of hasDir ? [0.05, 0.22, 0.4, 0.58, 0.76, 0.95] : [0]) {
        const side = (Math.round(t * 10) % 2 === 0 ? 1 : -1) * laneOff * 0.5;
        pushAnchor('lane', p0.x + dx * t + nx * side, p0.z + dz * t + nz * side, heading, lane.widthM ?? 8, 0);
      }
    }
  }

  const steps = 9;
  for (let iz = 0; iz < steps; iz++) {
    const z = (-1 + (2 * iz) / (steps - 1)) * safeHalf * 0.94;
    for (let ix = 0; ix < steps; ix++) {
      const x = (-1 + (2 * ix) / (steps - 1)) * safeHalf * 0.94;
      pushAnchor(classifySpotZone(x, z, safeHalf, isNearWater(terrain, x, z)), x, z, Math.atan2(-x, -z));
    }
  }

  let propCount = 0;
  const scenicDists = [6, 12, 22, 36];
  for (const obj of objects) {
    if (propCount >= 40) break;
    if (classifyVClipMapObject(obj, mapId) !== 'scenic') continue;
    const angle = Math.atan2(-obj.position.x, -obj.position.z);
    const d = scenicDists[propCount % scenicDists.length];
    const ox = obj.position.x + Math.sin(angle) * d;
    const oz = obj.position.z + Math.cos(angle) * d;
    if (Math.abs(ox) <= safeHalf && Math.abs(oz) <= safeHalf) {
      pushAnchor('scenic_prop', ox, oz, angle + Math.PI);
      propCount++;
    }
  }

  if (anchors.length === 0) {
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      anchors.push({
        id: `center_fb_${k + 1}`, zone: k % 2 === 0 ? 'center' : 'corner',
        x: Math.cos(a) * 12, z: Math.sin(a) * 12, yawIndex: yawIndexFromRad(a), baseHeadingRotY: a, slope: 0,
      });
    }
  }
  return anchors;
}

export function filterMapSpots(
  anchors: readonly VClipSpotAnchor[],
  filter: VClipSpotFilter = 'auto',
  carAction = false,
): VClipSpotAnchor[] {
  if (filter === 'edge') {
    const out = anchors.filter((a) => a.zone === 'edge_n' || a.zone === 'edge_s' || a.zone === 'edge_e' || a.zone === 'edge_w');
    if (out.length > 0) return out;
  } else if (filter !== 'auto') {
    const out = anchors.filter((a) => a.zone === filter);
    if (out.length > 0) return out;
  }
  if (carAction) {
    const lanes = anchors.filter((a) => a.zone === 'lane');
    if (lanes.length > 0) return lanes;
  } else {
    const open = anchors.filter((a) => a.zone !== 'lane');
    if (open.length > 0) return open;
  }
  return [...anchors];
}

export function resolveMapSpotSelection(params: {
  mapId: string;
  anchors: readonly VClipSpotAnchor[];
  seed: number;
  slotIndex: number;
  action?: VClipAction;
  spotFilter?: VClipSpotFilter;
  spotId?: string;
  spotOffset?: number;
}): VClipResolvedSpot {
  const carAction = isVClipCarAction(params.action);
  const filter = params.spotFilter ?? 'auto';
  const effSlot = Math.max(0, (params.slotIndex | 0) + (params.spotOffset ?? 0));
  const pool = filterMapSpots(params.anchors, filter, carAction);
  const pinned = params.spotId ? params.anchors.find((a) => a.id === params.spotId) : undefined;
  const spot = pinned ?? pool[pickSpotShuffleIndex(pool.length, params.seed, effSlot, params.mapId, 307)];

  // Continuous 0–360° azimuth guaranteeing >= 35° delta vs previous slot
  let deg = hashMapSpotKey(params.seed, effSlot, params.mapId, 311) % 360;
  if (effSlot > 0) {
    const prevDeg = hashMapSpotKey(params.seed, effSlot - 1, params.mapId, 311) % 360;
    const diff = Math.abs((((deg - prevDeg) % 360) + 540) % 360 - 180);
    if (diff < 35) deg = (prevDeg + 45 + (hashMapSpotKey(params.seed, effSlot, params.mapId, 323) % 180)) % 360;
  }
  const headingRotY = spot.zone === 'lane' && carAction ? spot.baseHeadingRotY : (deg * Math.PI) / 180;
  const yawIndex = yawIndexFromRad(headingRotY);

  const spread = carAction ? 0 : 4.2;
  const offXHash = (hashMapSpotKey(params.seed, effSlot, params.mapId, 313) % 1000) / 1000;
  const offZHash = (hashMapSpotKey(params.seed, effSlot, params.mapId, 317) % 1000) / 1000;

  return {
    spot,
    spotId: spot.id,
    yawIndex,
    compassLabel: VCLIP_COMPASS_LABELS[yawIndex] ?? 'U',
    headingRotY,
    localOffsetX: Math.round((offXHash * 2 - 1) * spread * 100) / 100,
    localOffsetZ: Math.round((offZHash * 2 - 1) * spread * 100) / 100,
    showRoadStrip: carAction || (filter === 'lane' && spot.zone === 'lane'),
  };
}
