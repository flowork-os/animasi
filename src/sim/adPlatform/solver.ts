import {
  AD_MODE_POLICY_TABLE,
  isInsideBrandingZones,
  normalizeAdModeKey,
  STANDARD_BOARD_HALF_W_FACTOR,
  STANDARD_EDU_OBJECT_HALF_W,
  STANDARD_INWARD_TILT_RAD,
  STANDARD_LOCAL_Z_OFFSET,
  STANDARD_SIDE_GAP_M,
  type AdAnchor,
  type AdBrandingZone,
  type AdEffectiveVideoFormat,
  type AdModeKey,
  type AdPlacementKind,
  type AdSlotFormat,
} from './policies.ts';

export interface SideAnchorResolution {
  x: number;
  z: number;
  rotY: number;
  side: 1 | -1;
  flipped: boolean;
}

export function resolveSideAnchorPlacement(params: {
  targetX: number;
  targetZ: number;
  targetRotY: number;
  objectHalfW: number;
  localZOffset: number;
  preferredSide: 1 | -1;
  boardWWorld: number;
  safeHalf: number;
  inwardTiltRad?: number;
  brandingZones?: ReadonlyArray<AdBrandingZone>;
}): SideAnchorResolution | null {
  const {
    targetX, targetZ, targetRotY, objectHalfW, localZOffset,
    preferredSide, boardWWorld, safeHalf,
    inwardTiltRad = STANDARD_INWARD_TILT_RAD, brandingZones,
  } = params;

  const sideOffset = objectHalfW + boardWWorld * 0.5 * STANDARD_BOARD_HALF_W_FACTOR + STANDARD_SIDE_GAP_M;
  const ry = targetRotY || 0;
  const cosR = Math.cos(ry), sinR = Math.sin(ry);

  const computeWorld = (side: 1 | -1) => {
    const lx = side * sideOffset;
    const rawX = targetX + cosR * lx + sinR * localZOffset;
    const rawZ = targetZ - sinR * lx + cosR * localZOffset;
    return {
      x: Math.max(-safeHalf, Math.min(safeHalf, rawX)),
      z: Math.max(-safeHalf, Math.min(safeHalf, rawZ)),
      side,
      clamped: Math.abs(rawX) > safeHalf || Math.abs(rawZ) > safeHalf,
    };
  };

  const primary = computeWorld(preferredSide);
  const secondary = computeWorld(preferredSide === 1 ? -1 : 1);
  const primaryBlocked = isInsideBrandingZones(primary.x, primary.z, brandingZones);
  const secondaryBlocked = isInsideBrandingZones(secondary.x, secondary.z, brandingZones);

  let chosen = primary;
  if (primaryBlocked && !secondaryBlocked) chosen = secondary;
  else if (primaryBlocked && secondaryBlocked) return null;
  else if (!secondaryBlocked && primary.clamped && Math.hypot(secondary.x, secondary.z) < Math.hypot(primary.x, primary.z)) {
    chosen = secondary;
  }

  return { x: chosen.x, z: chosen.z, rotY: ry - chosen.side * inwardTiltRad, side: chosen.side, flipped: chosen.side !== preferredSide };
}

export interface CampaignScheduleLike {
  paused?: boolean;
  startAt?: string;
  endAt?: string;
  targetModes?: ReadonlyArray<AdModeKey>;
}

export function formatIsoDateLocal(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function isAdCampaignActive(item: CampaignScheduleLike, nowMs = Date.now(), activeMode?: AdModeKey | null): boolean {
  if (item.paused) return false;
  if (activeMode && item.targetModes && item.targetModes.length > 0 && !item.targetModes.includes(activeMode)) return false;
  const todayStr = formatIsoDateLocal(nowMs);
  if (item.startAt && /^\d{4}-\d{2}-\d{2}$/.test(item.startAt) && todayStr < item.startAt) return false;
  if (item.endAt && /^\d{4}-\d{2}-\d{2}$/.test(item.endAt) && todayStr > item.endAt) return false;
  return true;
}

export interface MapObjectLike {
  id: string;
  assetId: string;
  name?: string;
  decalText?: string;
  visible?: boolean;
  interaction?: string;
  position: { x: number; y: number; z: number };
  rotationY?: number;
  scale?: number;
}

const ALL_FORMATS: ReadonlyArray<AdSlotFormat> = ['landscape_2_2', 'landscape_2_1', 'portrait_2_3'];

export function extractMapAdAnchors(
  objects: ReadonlyArray<MapObjectLike>,
  routeWaypoints: ReadonlyArray<{ x: number; z: number }> = [],
): AdAnchor[] {
  const anchors: AdAnchor[] = [];
  for (const o of objects) {
    if (o.visible === false) continue;
    const sc = Math.max(0.5, Math.min(2.5, o.scale ?? 1));
    if (o.assetId === 'color_tunnel' || o.assetId === 'foam_car_wash') {
      anchors.push({
        anchorId: `anchor_wash_${o.id}`, kind: 'wash_station',
        x: o.position.x, z: o.position.z, headingRotY: o.rotationY ?? 0,
        objectHalfW: (o.assetId === 'foam_car_wash' ? 4.85 : 5.15) * sc,
        localZOffset: STANDARD_LOCAL_Z_OFFSET * sc, preferredSide: 1, priority: 100,
        allowedFormats: ALL_FORMATS, label: o.name ?? o.assetId,
      });
    } else if (o.assetId === 'letter_block' || o.assetId === 'shape_block' || o.assetId === 'number_block' || o.interaction === 'animal') {
      anchors.push({
        anchorId: `anchor_edu_${o.id}`, kind: 'edu_target',
        x: o.position.x, z: o.position.z, headingRotY: o.rotationY ?? 0,
        objectHalfW: STANDARD_EDU_OBJECT_HALF_W, localZOffset: STANDARD_LOCAL_Z_OFFSET,
        preferredSide: anchors.length % 2 === 0 ? 1 : -1, priority: 80,
        allowedFormats: ALL_FORMATS, label: o.decalText ?? o.name ?? o.assetId,
      });
    } else if (o.assetId === 'ring_gate') {
      anchors.push({
        anchorId: `anchor_cp_${o.id}`, kind: 'checkpoint',
        x: o.position.x, z: o.position.z, headingRotY: o.rotationY ?? 0,
        objectHalfW: 5.5 * sc, localZOffset: STANDARD_LOCAL_Z_OFFSET,
        preferredSide: 1, priority: 70, allowedFormats: ALL_FORMATS, label: o.name ?? 'Checkpoint',
      });
    }
  }

  if (routeWaypoints.length >= 2) {
    const step = Math.max(1, Math.floor(routeWaypoints.length / 8));
    for (let i = 0; i < routeWaypoints.length - 1; i += step) {
      const a = routeWaypoints[i], b = routeWaypoints[i + 1];
      const dx = b.x - a.x, dz = b.z - a.z;
      if (Math.hypot(dx, dz) < 1e-3) continue;
      anchors.push({
        anchorId: `anchor_road_${i}`, kind: 'roadside',
        x: a.x, z: a.z, headingRotY: Math.atan2(-dx, -dz),
        objectHalfW: 4.8, localZOffset: 0, preferredSide: (i / step) % 2 === 0 ? 1 : -1,
        priority: 50, allowedFormats: ALL_FORMATS,
      });
    }
  }
  return anchors;
}

export type AdValidationIssueCode = 'inside_branding' | 'out_of_bounds' | 'too_close' | 'over_cap';
export interface AdValidationIssue { code: AdValidationIssueCode; instanceId: string; message: string; }
export interface AdValidationReport {
  ok: boolean;
  mode: AdModeKey;
  placedCount: number;
  maxAllowed: number;
  minObservedSpacingM: number | null;
  issues: AdValidationIssue[];
}

export function validateAdPlacements(
  placements: ReadonlyArray<{ instanceId: string; x: number; z: number; placementKind?: AdPlacementKind }>,
  terrainSize: number,
  brandingZones: ReadonlyArray<AdBrandingZone> = [],
  modeTag?: string | null,
  _videoFormat: AdEffectiveVideoFormat = '16:9',
): AdValidationReport {
  const mode = normalizeAdModeKey(modeTag);
  const policy = AD_MODE_POLICY_TABLE[mode];
  const safeHalf = Math.max(48, terrainSize * 0.46) + 0.5;
  const issues: AdValidationIssue[] = [];
  const primaryPlacements = placements.filter((p) => p.placementKind !== 'road_decal');
  if (primaryPlacements.length > policy.maxBillboards) {
    issues.push({
      code: 'over_cap',
      instanceId: primaryPlacements[policy.maxBillboards]?.instanceId ?? 'cap',
      message: `Jumlah plang (${primaryPlacements.length}) melebihi batas mode ${policy.label} (${policy.maxBillboards}).`,
    });
  }

  let minObserved: number | null = null;
  for (let i = 0; i < placements.length; i++) {
    const p = placements[i];
    if (isInsideBrandingZones(p.x, p.z, brandingZones)) {
      issues.push({ code: 'inside_branding', instanceId: p.instanceId, message: `Slot ${p.instanceId} berada di dalam zona terlarang branding.` });
    }
    if (Math.abs(p.x) > safeHalf || Math.abs(p.z) > safeHalf) {
      issues.push({ code: 'out_of_bounds', instanceId: p.instanceId, message: `Slot ${p.instanceId} berada di luar batas aman peta.` });
    }
    if (p.placementKind === 'road_decal') continue;
    for (let j = i + 1; j < placements.length; j++) {
      const q = placements[j];
      if (q.placementKind === 'road_decal') continue;
      const d = Math.hypot(p.x - q.x, p.z - q.z);
      if (minObserved === null || d < minObserved) minObserved = d;
      if (policy.minBillboardSpacingM > 0 && !policy.respectPsychSpacing) {
        const floor = mode === 'quiz' ? Math.min(62, policy.minBillboardSpacingM) : policy.minBillboardSpacingM;
        if (d + 0.5 < floor) {
          issues.push({ code: 'too_close', instanceId: q.instanceId, message: `Jarak ${d.toFixed(1)}m kurang dari batas aman ${floor}m.` });
        }
      }
    }
  }

  return {
    ok: issues.length === 0,
    mode,
    placedCount: primaryPlacements.length,
    maxAllowed: policy.maxBillboards,
    minObservedSpacingM: minObserved !== null ? Number(minObserved.toFixed(1)) : null,
    issues,
  };
}
