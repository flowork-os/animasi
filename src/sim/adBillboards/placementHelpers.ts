import {
  SHORTS_GATE_CLEARANCE_Y_M,
  SHORTS_GATE_DRIVE_HALF_SPAN_M,
  SHORTS_GATE_MAX_BOARD_H_M,
  SHORTS_GATE_MAX_BOARD_W_M,
  SHORTS_ROAD_DECAL_D_M,
  SHORTS_ROAD_DECAL_W_M,
  resolveSideAnchorPlacement,
} from '../adPlatform.ts';
import { AD_STYLE_DIMS } from './constants.ts';
import { isInsideBrandingZone } from './pool.ts';
import type {
  AdBillboardItem,
  AdBillboardPlacement,
  EduBrandingZone,
  EduOrderedTarget,
  EduStrategicPoint,
  WashStationTarget,
} from './types.ts';

export function distanceToPolyline(
  x: number,
  z: number,
  pts: ReadonlyArray<EduStrategicPoint>,
): number {
  if (pts.length === 0) return Infinity;
  if (pts.length === 1) return Math.hypot(x - pts[0].x, z - pts[0].z);
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const abx = b.x - a.x;
    const abz = b.z - a.z;
    const lenSq = abx * abx + abz * abz;
    const t = lenSq > 1e-4 ? Math.max(0, Math.min(1, ((x - a.x) * abx + (z - a.z) * abz) / lenSq)) : 0;
    const d = Math.hypot(x - (a.x + abx * t), z - (a.z + abz * t));
    if (d < best) best = d;
  }
  return best;
}

/**
 * Shared placement helper copied directly from Mode Warna (`color_tunnel`):
 * places a normal grounded billboard cleanly BESIDE the object (never straddling it overhead),
 * angled gently inward toward the approaching driver/camera (`ry - side * 0.28`).
 * Automatically flips to the opposite side if the preferred side enters a branding exclusion
 * zone or exceeds the safe map boundary; returns `null` only when BOTH sides are blocked.
 */
export function buildSideBillboardCandidate(
  targetX: number,
  targetZ: number,
  targetRotY: number,
  objectHalfW: number,
  localZOffset: number,
  preferredSide: 1 | -1,
  item: AdBillboardItem,
  safeHalf: number,
  brandingZones?: ReadonlyArray<EduBrandingZone>,
): { x: number; z: number; rotY: number; side: 1 | -1 } | null {
  const adScale = Math.max(0.65, Math.min(1.65, item.scale || 1));
  const dims = AD_STYLE_DIMS[item.style] ?? AD_STYLE_DIMS.billboard;
  return resolveSideAnchorPlacement({
    targetX,
    targetZ,
    targetRotY,
    objectHalfW,
    localZOffset,
    preferredSide,
    boardWWorld: dims.boardW * adScale,
    safeHalf,
    brandingZones,
  });
}

export function buildWashStationCandidate(
  station: WashStationTarget,
  item: AdBillboardItem,
  safeHalf: number,
  brandingZones?: ReadonlyArray<EduBrandingZone>,
): { x: number; z: number; rotY: number } | null {
  const bScale = Math.max(0.5, Math.min(2.5, station.scale || 1));
  const boothHalfW = (station.assetId === 'foam_car_wash' ? 4.85 : 5.15) * bScale;
  const localZ = -1.4 * bScale;
  return buildSideBillboardCandidate(
    station.x,
    station.z,
    station.rotationY || 0,
    boothHalfW,
    localZ,
    1,
    item,
    safeHalf,
    brandingZones,
  );
}

export function computeOverheadArchMetrics(item: AdBillboardItem): {
  scale: number;
  elevLocal: number;
  poleLocalX: number;
  poleHalfSpanWorld: number;
} {
  const scale = Math.max(0.65, Math.min(1.65, item.scale || 1));
  const d = AD_STYLE_DIMS[item.style] ?? AD_STYLE_DIMS.billboard;
  // Guarantee >= 4.6m headroom above ground and >= 8.0m drive-through gap in world space
  const elevLocal = Math.max(d.elevationY, 4.6 / scale);
  const poleLocalX = Math.max(d.boardW * 0.44, 4.0 / scale);
  return {
    scale,
    elevLocal,
    poleLocalX,
    poleHalfSpanWorld: poleLocalX * scale,
  };
}

/**
 * Compact, uncroppable pass-through gate dimensions tailored for 9:16 vertical video (YouTube Shorts).
 * Keeps the banner tight along the center axis (`<= 9.2m × 5.2m`) while guaranteeing >= 4.9m headroom
 * and >= 8.9m drive-through width so vehicles & characters pass straight underneath cleanly.
 */
export function computeShortsGateMetrics(item: AdBillboardItem): {
  boardW: number;
  boardH: number;
  elevY: number;
  poleHalfSpan: number;
} {
  const sc = Math.max(0.7, Math.min(1.25, item.scale || 1));
  const isPortrait = item.style === 'totem';
  const boardW = Number(
    Math.min(SHORTS_GATE_MAX_BOARD_W_M, (isPortrait ? 5.6 : 8.6) * sc).toFixed(2),
  );
  const boardH = Number(
    Math.min(SHORTS_GATE_MAX_BOARD_H_M, (isPortrait ? 5.2 : 4.6) * sc).toFixed(2),
  );
  const elevY = SHORTS_GATE_CLEARANCE_Y_M;
  const poleHalfSpan = Number(Math.max(SHORTS_GATE_DRIVE_HALF_SPAN_M, boardW * 0.5 + 0.35).toFixed(2));
  return { boardW, boardH, elevY, poleHalfSpan };
}

export function appendShortsGateAndDecal(
  out: AdBillboardPlacement[],
  opts: {
    idPrefix: string;
    item: AdBillboardItem;
    anchorX: number;
    anchorZ: number;
    headingRotY: number;
    gateForwardOffset: number;
    decalForwardOffset: number;
    safeHalf: number;
    sampleY: (x: number, z: number) => number;
    brandingZones?: ReadonlyArray<EduBrandingZone>;
    includeDecal?: boolean;
  },
): boolean {
  const ry = opts.headingRotY || 0;
  // Travel forward along Three.js heading (-sin, -cos); positive offset pushes IN FRONT of the target along approach (-fx, -fz)
  const backX = Math.sin(ry);
  const backZ = Math.cos(ry);
  const clamp = (v: number) => Math.max(-opts.safeHalf, Math.min(opts.safeHalf, v));

  const gx = clamp(opts.anchorX + backX * opts.gateForwardOffset);
  const gz = clamp(opts.anchorZ + backZ * opts.gateForwardOffset);
  if (isInsideBrandingZone(gx, gz, opts.brandingZones)) return false;

  const gateMetrics = computeShortsGateMetrics(opts.item);
  out.push({
    instanceId: `${opts.idPrefix}_gate__${opts.item.id}`,
    item: opts.item,
    x: Number(gx.toFixed(2)),
    y: opts.sampleY(gx, gz),
    z: Number(gz.toFixed(2)),
    rotationY: ry,
    overhead: true,
    poleHalfSpan: gateMetrics.poleHalfSpan,
    placementKind: 'shorts_gate',
  });

  if (opts.includeDecal !== false) {
    const dx = clamp(opts.anchorX + backX * opts.decalForwardOffset);
    const dz = clamp(opts.anchorZ + backZ * opts.decalForwardOffset);
    if (!isInsideBrandingZone(dx, dz, opts.brandingZones)) {
      out.push({
        instanceId: `${opts.idPrefix}_decal__${opts.item.id}`,
        item: opts.item,
        x: Number(dx.toFixed(2)),
        y: opts.sampleY(dx, dz),
        z: Number(dz.toFixed(2)),
        rotationY: ry,
        placementKind: 'road_decal',
        decalW: SHORTS_ROAD_DECAL_W_M,
        decalD: SHORTS_ROAD_DECAL_D_M,
      });
    }
  }
  return true;
}

export function resolveApproachVector(
  target: EduOrderedTarget,
  idx: number,
  list: ReadonlyArray<EduOrderedTarget>,
  radialFallback = false,
): { fx: number; fz: number } {
  if (target.headingRotY !== undefined && Number.isFinite(target.headingRotY)) {
    return { fx: -Math.sin(target.headingRotY), fz: -Math.cos(target.headingRotY) };
  }
  if (radialFallback) {
    const d = Math.hypot(target.x, target.z);
    if (d > 1e-3) return { fx: target.x / d, fz: target.z / d };
    return { fx: 0, fz: -1 };
  }
  if (idx > 0) {
    const prev = list[idx - 1];
    const dx = target.x - prev.x;
    const dz = target.z - prev.z;
    const len = Math.hypot(dx, dz);
    if (len > 1e-3) return { fx: dx / len, fz: dz / len };
  }
  if (idx < list.length - 1) {
    const next = list[idx + 1];
    const dx = next.x - target.x;
    const dz = next.z - target.z;
    const len = Math.hypot(dx, dz);
    if (len > 1e-3) return { fx: dx / len, fz: dz / len };
  }
  const d = Math.hypot(target.x, target.z);
  if (d > 1e-3) return { fx: target.x / d, fz: target.z / d };
  return { fx: 0, fz: -1 };
}
