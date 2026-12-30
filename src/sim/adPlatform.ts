/**
 * Single Source of Truth (SSOT) for FLOW-ANIMATION's Commercial In-Game Ad Platform.
 *
 * Pure TypeScript module (zero Three.js / DOM dependencies) so rules, policies,
 * anchor extraction, campaign scheduling, validation, and JSON export/import are
 * deterministic, unit-testable, and portable to future platforms (e.g. Unity/Cloud).
 *
 * Core separation:
 *   Inventory (AdAnchor)  ≠  Campaign (AdBillboardItem)  ≠  Policy (AD_MODE_POLICY_TABLE)
 */

export type AdModeKey = 'colors' | 'spell' | 'az' | 'shapes' | 'quiz' | 'manual';

export type AdAnchorKind =
  | 'wash_station'
  | 'edu_target'
  | 'checkpoint'
  | 'roadside'
  | 'perimeter';

export type AdSlotFormat = 'landscape_2_2' | 'landscape_2_1' | 'portrait_2_3';

/** Video production format selector for automatic 16:9 Long vs 9:16 Shorts ad layout switching. */
export type AdVideoFormat = 'auto' | '16:9' | '9:16';
export type AdEffectiveVideoFormat = '16:9' | '9:16';

/** Physical 3D mount style resolved by the SSOT engine. */
export type AdPlacementKind = 'side' | 'shorts_gate' | 'road_decal' | 'backdrop';

export const SHORTS_GATE_CLEARANCE_Y_M = 4.9;
export const SHORTS_GATE_DRIVE_HALF_SPAN_M = 4.45;
export const SHORTS_GATE_MAX_BOARD_W_M = 9.2;
export const SHORTS_GATE_MAX_BOARD_H_M = 5.2;
export const SHORTS_ROAD_DECAL_W_M = 6.6;
export const SHORTS_ROAD_DECAL_D_M = 4.6;

export function resolveEffectiveAdVideoFormat(
  pref: AdVideoFormat | undefined,
  viewportAspect: '16:9' | '9:16' = '16:9',
): AdEffectiveVideoFormat {
  if (pref === '9:16') return '9:16';
  if (pref === '16:9') return '16:9';
  return viewportAspect === '9:16' ? '9:16' : '16:9';
}

export interface AdBrandingZone {
  x: number;
  z: number;
  radius: number;
}

export interface AdAnchor {
  anchorId: string;
  kind: AdAnchorKind;
  x: number;
  z: number;
  /** Travel/approach heading in Three.js rotationY where local -Z is forward. */
  headingRotY: number;
  objectHalfW: number;
  localZOffset: number;
  preferredSide: 1 | -1;
  priority: number;
  allowedFormats: ReadonlyArray<AdSlotFormat>;
  label?: string;
}

export interface AdModePolicy {
  mode: AdModeKey;
  label: string;
  description: string;
  primaryAnchorKinds: ReadonlyArray<AdAnchorKind>;
  /** Place a billboard every `everyN` candidates (`1` = every object, `5` = every 5th, `3` = 1 yes / 2 no). */
  everyN: number;
  /** Zero-based offset inside each `everyN` cycle where placement triggers (`0` for quiz/spell/colors, `4` for az/shapes). */
  cycleOffset: number;
  alternateSides: boolean;
  /** Minimum distance between candidate targets (meters, 0 = disabled). */
  minTargetSpacingM: number;
  /** Minimum distance between placed billboards (meters, 0 = disabled). */
  minBillboardSpacingM: number;
  /** Hard cap on billboards placed in this mode. */
  maxBillboards: number;
  respectPsychSpacing: boolean;
  /** Default sponsor protection (upright wobble instead of smash-flat) when active in this mode. */
  protectByDefault: boolean;
  /** Standard inward tilt (radians) copied from Mode Warna for optimal driver/camera readability. */
  inwardTiltRad: number;
}

/**
 * Standard IAB / MRC viewable impression thresholds for 3D billboards:
 * >= 50% of billboard screen bounds visible continuously for >= 1.0 second.
 */
export const MRC_MIN_SCREEN_COVERAGE = 0.5;
export const MRC_MIN_VIEWABLE_SEC = 1.0;

/**
 * Mode Warna's proven side-anchor constants — reused across EVERY mode and future map.
 */
export const STANDARD_INWARD_TILT_RAD = 0.28;
export const STANDARD_LOCAL_Z_OFFSET = -1.4;
export const STANDARD_EDU_OBJECT_HALF_W = 4.2;
export const STANDARD_SIDE_GAP_M = 1.9;
export const STANDARD_BOARD_HALF_W_FACTOR = 0.9;

/**
 * THE Single Source of Truth Mode Policy Table.
 * Adding a new mode later means adding one entry here — zero scattered if/else logic.
 */
export const AD_MODE_POLICY_TABLE: Record<AdModeKey, AdModePolicy> = {
  colors: {
    mode: 'colors',
    label: 'Mode Warna',
    description: '1 billboard di samping setiap terowongan cuci/cat',
    primaryAnchorKinds: ['wash_station'],
    everyN: 1,
    cycleOffset: 0,
    alternateSides: false,
    minTargetSpacingM: 0,
    minBillboardSpacingM: 0,
    maxBillboards: 26,
    respectPsychSpacing: false,
    protectByDefault: true,
    inwardTiltRad: STANDARD_INWARD_TILT_RAD,
  },
  spell: {
    mode: 'spell',
    label: 'Eja Kata',
    description: '1 billboard tiap huruf, kanan → kiri bergantian',
    primaryAnchorKinds: ['edu_target'],
    everyN: 1,
    cycleOffset: 0,
    alternateSides: true,
    minTargetSpacingM: 0,
    minBillboardSpacingM: 0,
    maxBillboards: 26,
    respectPsychSpacing: false,
    protectByDefault: true,
    inwardTiltRad: STANDARD_INWARD_TILT_RAD,
  },
  az: {
    mode: 'az',
    label: 'A → Z',
    description: 'Lewati 4 huruf, setiap huruf ke-5 di samping billboard',
    primaryAnchorKinds: ['edu_target'],
    everyN: 5,
    cycleOffset: 4,
    alternateSides: true,
    minTargetSpacingM: 0,
    minBillboardSpacingM: 0,
    maxBillboards: 26,
    respectPsychSpacing: false,
    protectByDefault: true,
    inwardTiltRad: STANDARD_INWARD_TILT_RAD,
  },
  shapes: {
    mode: 'shapes',
    label: 'Shape',
    description: 'Lewati 4 objek, setiap objek ke-5 di samping billboard',
    primaryAnchorKinds: ['edu_target'],
    everyN: 5,
    cycleOffset: 4,
    alternateSides: true,
    minTargetSpacingM: 0,
    minBillboardSpacingM: 0,
    maxBillboards: 26,
    respectPsychSpacing: false,
    protectByDefault: true,
    inwardTiltRad: STANDARD_INWARD_TILT_RAD,
  },
  quiz: {
    mode: 'quiz',
    label: 'Find It!',
    description: 'Pola 1 ya, 2–3 tidak (loop), jarak aman target 36m / billboard 78m',
    primaryAnchorKinds: ['edu_target'],
    everyN: 3,
    cycleOffset: 0,
    alternateSides: true,
    minTargetSpacingM: 36,
    minBillboardSpacingM: 78,
    maxBillboards: 12,
    respectPsychSpacing: false,
    protectByDefault: true,
    inwardTiltRad: STANDARD_INWARD_TILT_RAD,
  },
  manual: {
    mode: 'manual',
    label: 'Manual / Bebas',
    description: 'Prioritas alat cuci → pinggir jalur → keliling dengan jarak anti-spam psikologis',
    primaryAnchorKinds: ['wash_station', 'roadside', 'perimeter'],
    everyN: 1,
    cycleOffset: 0,
    alternateSides: true,
    minTargetSpacingM: 0,
    minBillboardSpacingM: 90,
    maxBillboards: 24,
    respectPsychSpacing: true,
    protectByDefault: false,
    inwardTiltRad: STANDARD_INWARD_TILT_RAD,
  },
};

export const AD_MODE_ORDER: ReadonlyArray<AdModeKey> = [
  'colors',
  'spell',
  'az',
  'shapes',
  'quiz',
  'manual',
];

export function normalizeAdModeKey(modeTag?: string | null): AdModeKey {
  switch (modeTag) {
    case 'colors':
      return 'colors';
    case 'spell':
      return 'spell';
    case 'az':
      return 'az';
    case 'shapes':
      return 'shapes';
    case 'quiz':
      return 'quiz';
    default:
      return 'manual';
  }
}

export function isEduAdMode(modeKey: AdModeKey): boolean {
  return modeKey !== 'manual';
}

export function getAdModePolicy(modeTag?: string | null): AdModePolicy {
  return AD_MODE_POLICY_TABLE[normalizeAdModeKey(modeTag)];
}

export function isInsideBrandingZones(
  x: number,
  z: number,
  zones?: ReadonlyArray<AdBrandingZone>,
): boolean {
  if (!zones || zones.length === 0) return false;
  for (const zone of zones) {
    if (Math.hypot(x - zone.x, z - zone.z) < zone.radius) return true;
  }
  return false;
}

export interface SideAnchorResolution {
  x: number;
  z: number;
  rotY: number;
  side: 1 | -1;
  flipped: boolean;
}

/**
 * Shared side-anchor solver copied directly from Mode Warna (`color_tunnel`).
 * Guarantees clean lateral clearance, gentle inward facing toward approaching drivers/cameras,
 * and automatic opposite-side flip around branding exclusion zones or map edges.
 */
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
    targetX,
    targetZ,
    targetRotY,
    objectHalfW,
    localZOffset,
    preferredSide,
    boardWWorld,
    safeHalf,
    inwardTiltRad = STANDARD_INWARD_TILT_RAD,
    brandingZones,
  } = params;

  const boardHalfW = boardWWorld * 0.5;
  const sideOffset = objectHalfW + boardHalfW * STANDARD_BOARD_HALF_W_FACTOR + STANDARD_SIDE_GAP_M;
  const ry = targetRotY || 0;
  const cosR = Math.cos(ry);
  const sinR = Math.sin(ry);

  const computeWorld = (side: 1 | -1) => {
    const lx = side * sideOffset;
    const rawX = targetX + cosR * lx + sinR * localZOffset;
    const rawZ = targetZ - sinR * lx + cosR * localZOffset;
    const wx = Math.max(-safeHalf, Math.min(safeHalf, rawX));
    const wz = Math.max(-safeHalf, Math.min(safeHalf, rawZ));
    const clamped = Math.abs(rawX) > safeHalf || Math.abs(rawZ) > safeHalf;
    return { x: wx, z: wz, side, clamped };
  };

  const altSide: 1 | -1 = preferredSide === 1 ? -1 : 1;
  const primary = computeWorld(preferredSide);
  const secondary = computeWorld(altSide);
  const primaryBlocked = isInsideBrandingZones(primary.x, primary.z, brandingZones);
  const secondaryBlocked = isInsideBrandingZones(secondary.x, secondary.z, brandingZones);

  let chosen = primary;
  if (primaryBlocked && !secondaryBlocked) {
    chosen = secondary;
  } else if (primaryBlocked && secondaryBlocked) {
    return null;
  } else if (
    !secondaryBlocked &&
    primary.clamped &&
    Math.hypot(secondary.x, secondary.z) < Math.hypot(primary.x, primary.z)
  ) {
    chosen = secondary;
  }

  return {
    x: chosen.x,
    z: chosen.z,
    rotY: ry - chosen.side * inwardTiltRad,
    side: chosen.side,
    flipped: chosen.side !== preferredSide,
  };
}

export interface CampaignScheduleLike {
  paused?: boolean;
  startAt?: string;
  endAt?: string;
  targetModes?: ReadonlyArray<AdModeKey>;
}

/**
 * Checks whether an advertiser campaign item is eligible to display right now
 * in the active mode based on pause toggle, date window (`YYYY-MM-DD`), and mode targeting.
 */
export function isAdCampaignActive(
  item: CampaignScheduleLike,
  nowMs = Date.now(),
  activeMode?: AdModeKey | null,
): boolean {
  if (item.paused) return false;
  if (activeMode && item.targetModes && item.targetModes.length > 0) {
    if (!item.targetModes.includes(activeMode)) return false;
  }
  const todayStr = formatIsoDateLocal(nowMs);
  if (item.startAt && /^\d{4}-\d{2}-\d{2}$/.test(item.startAt) && todayStr < item.startAt) {
    return false;
  }
  if (item.endAt && /^\d{4}-\d{2}-\d{2}$/.test(item.endAt) && todayStr > item.endAt) {
    return false;
  }
  return true;
}

export function formatIsoDateLocal(ms: number): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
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

/**
 * Auto-Inventory Extractor: derives standardized `AdAnchor[]` from ANY map's objects & route
 * so future new maps automatically inherit commercial ad placement without manual wiring.
 */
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
        anchorId: `anchor_wash_${o.id}`,
        kind: 'wash_station',
        x: o.position.x,
        z: o.position.z,
        headingRotY: o.rotationY ?? 0,
        objectHalfW: (o.assetId === 'foam_car_wash' ? 4.85 : 5.15) * sc,
        localZOffset: STANDARD_LOCAL_Z_OFFSET * sc,
        preferredSide: 1,
        priority: 100,
        allowedFormats: ALL_FORMATS,
        label: o.name ?? o.assetId,
      });
    } else if (
      o.assetId === 'letter_block' ||
      o.assetId === 'shape_block' ||
      o.assetId === 'number_block' ||
      o.interaction === 'animal'
    ) {
      anchors.push({
        anchorId: `anchor_edu_${o.id}`,
        kind: 'edu_target',
        x: o.position.x,
        z: o.position.z,
        headingRotY: o.rotationY ?? 0,
        objectHalfW: STANDARD_EDU_OBJECT_HALF_W,
        localZOffset: STANDARD_LOCAL_Z_OFFSET,
        preferredSide: anchors.length % 2 === 0 ? 1 : -1,
        priority: 80,
        allowedFormats: ALL_FORMATS,
        label: o.decalText ?? o.name ?? o.assetId,
      });
    } else if (o.assetId === 'ring_gate') {
      anchors.push({
        anchorId: `anchor_cp_${o.id}`,
        kind: 'checkpoint',
        x: o.position.x,
        z: o.position.z,
        headingRotY: o.rotationY ?? 0,
        objectHalfW: 5.5 * sc,
        localZOffset: STANDARD_LOCAL_Z_OFFSET,
        preferredSide: 1,
        priority: 70,
        allowedFormats: ALL_FORMATS,
        label: o.name ?? 'Checkpoint',
      });
    }
  }

  // Add roadside anchors evenly along the primary route when available
  if (routeWaypoints.length >= 2) {
    const step = Math.max(1, Math.floor(routeWaypoints.length / 8));
    for (let i = 0; i < routeWaypoints.length - 1; i += step) {
      const a = routeWaypoints[i];
      const b = routeWaypoints[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      if (Math.hypot(dx, dz) < 1e-3) continue;
      anchors.push({
        anchorId: `anchor_road_${i}`,
        kind: 'roadside',
        x: a.x,
        z: a.z,
        headingRotY: Math.atan2(-dx, -dz),
        objectHalfW: 4.8,
        localZOffset: 0,
        preferredSide: (i / step) % 2 === 0 ? 1 : -1,
        priority: 50,
        allowedFormats: ALL_FORMATS,
      });
    }
  }

  return anchors;
}

export type AdValidationIssueCode =
  | 'inside_branding'
  | 'out_of_bounds'
  | 'too_close'
  | 'over_cap';

export interface AdValidationIssue {
  code: AdValidationIssueCode;
  instanceId: string;
  message: string;
}

export interface AdValidationReport {
  ok: boolean;
  mode: AdModeKey;
  placedCount: number;
  maxAllowed: number;
  minObservedSpacingM: number | null;
  issues: AdValidationIssue[];
}

/**
 * Automated Map Ad Validator: verifies any map's resolved billboard placements against
 * branding exclusion zones, safe map bounds, spacing rules, and mode caps.
 */
export function validateAdPlacements(
  placements: ReadonlyArray<{ instanceId: string; x: number; z: number; placementKind?: AdPlacementKind }>,
  terrainSize: number,
  brandingZones: ReadonlyArray<AdBrandingZone> = [],
  modeTag?: string | null,
  videoFormat: AdEffectiveVideoFormat = '16:9',
): AdValidationReport {
  const mode = normalizeAdModeKey(modeTag);
  const policy = AD_MODE_POLICY_TABLE[mode];
  const safeHalf = Math.max(48, terrainSize * 0.46) + 0.5;
  const issues: AdValidationIssue[] = [];

  // Road decals pair directly with overhead gates/targets so they don't count against primary slot caps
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
      issues.push({
        code: 'inside_branding',
        instanceId: p.instanceId,
        message: `Slot ${p.instanceId} berada di dalam zona terlarang branding.`,
      });
    }
    if (Math.abs(p.x) > safeHalf || Math.abs(p.z) > safeHalf) {
      issues.push({
        code: 'out_of_bounds',
        instanceId: p.instanceId,
        message: `Slot ${p.instanceId} berada di luar batas aman peta.`,
      });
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
          issues.push({
            code: 'too_close',
            instanceId: q.instanceId,
            message: `Jarak ${d.toFixed(1)}m kurang dari batas aman ${floor}m.`,
          });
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
