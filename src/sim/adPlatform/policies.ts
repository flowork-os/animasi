export type AdModeKey = 'colors' | 'spell' | 'az' | 'shapes' | 'quiz' | 'manual' | 'vclip';

export type AdAnchorKind = 'wash_station' | 'edu_target' | 'checkpoint' | 'roadside' | 'perimeter';
export type AdSlotFormat = 'landscape_2_2' | 'landscape_2_1' | 'portrait_2_3';
export type AdVideoFormat = 'auto' | '16:9' | '9:16';
export type AdEffectiveVideoFormat = '16:9' | '9:16';
export type AdPlacementKind = 'side' | 'shorts_gate' | 'road_decal' | 'backdrop';

export const SHORTS_GATE_CLEARANCE_Y_M = 4.9;
export const SHORTS_GATE_DRIVE_HALF_SPAN_M = 4.45;
export const SHORTS_GATE_MAX_BOARD_W_M = 9.2;
export const SHORTS_GATE_MAX_BOARD_H_M = 5.2;
export const SHORTS_ROAD_DECAL_W_M = 6.6;
export const SHORTS_ROAD_DECAL_D_M = 4.6;

export const MRC_MIN_SCREEN_COVERAGE = 0.5;
export const MRC_MIN_VIEWABLE_SEC = 1.0;

export const STANDARD_INWARD_TILT_RAD = 0.28;
export const STANDARD_LOCAL_Z_OFFSET = -1.4;
export const STANDARD_EDU_OBJECT_HALF_W = 4.2;
export const STANDARD_SIDE_GAP_M = 1.9;
export const STANDARD_BOARD_HALF_W_FACTOR = 0.9;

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
  everyN: number;
  cycleOffset: number;
  alternateSides: boolean;
  minTargetSpacingM: number;
  minBillboardSpacingM: number;
  maxBillboards: number;
  respectPsychSpacing: boolean;
  protectByDefault: boolean;
  inwardTiltRad: number;
}

export const AD_MODE_POLICY_TABLE: Record<AdModeKey, AdModePolicy> = {
  colors: {
    mode: 'colors', label: 'Mode Warna',
    description: '1 billboard di samping setiap terowongan cuci/cat',
    primaryAnchorKinds: ['wash_station'], everyN: 1, cycleOffset: 0, alternateSides: false,
    minTargetSpacingM: 0, minBillboardSpacingM: 0, maxBillboards: 26,
    respectPsychSpacing: false, protectByDefault: true, inwardTiltRad: STANDARD_INWARD_TILT_RAD,
  },
  spell: {
    mode: 'spell', label: 'Eja Kata',
    description: '1 billboard tiap huruf, kanan → kiri bergantian',
    primaryAnchorKinds: ['edu_target'], everyN: 1, cycleOffset: 0, alternateSides: true,
    minTargetSpacingM: 0, minBillboardSpacingM: 0, maxBillboards: 26,
    respectPsychSpacing: false, protectByDefault: true, inwardTiltRad: STANDARD_INWARD_TILT_RAD,
  },
  az: {
    mode: 'az', label: 'A → Z',
    description: 'Lewati 4 huruf, setiap huruf ke-5 di samping billboard',
    primaryAnchorKinds: ['edu_target'], everyN: 5, cycleOffset: 4, alternateSides: true,
    minTargetSpacingM: 0, minBillboardSpacingM: 0, maxBillboards: 26,
    respectPsychSpacing: false, protectByDefault: true, inwardTiltRad: STANDARD_INWARD_TILT_RAD,
  },
  shapes: {
    mode: 'shapes', label: 'Shape',
    description: 'Lewati 4 objek, setiap objek ke-5 di samping billboard',
    primaryAnchorKinds: ['edu_target'], everyN: 5, cycleOffset: 4, alternateSides: true,
    minTargetSpacingM: 0, minBillboardSpacingM: 0, maxBillboards: 26,
    respectPsychSpacing: false, protectByDefault: true, inwardTiltRad: STANDARD_INWARD_TILT_RAD,
  },
  quiz: {
    mode: 'quiz', label: 'Find It!',
    description: 'Pola 1 ya, 2–3 tidak (loop), jarak aman target 36m / billboard 78m',
    primaryAnchorKinds: ['edu_target'], everyN: 3, cycleOffset: 0, alternateSides: true,
    minTargetSpacingM: 36, minBillboardSpacingM: 78, maxBillboards: 12,
    respectPsychSpacing: false, protectByDefault: true, inwardTiltRad: STANDARD_INWARD_TILT_RAD,
  },
  manual: {
    mode: 'manual', label: 'Manual / Bebas',
    description: 'Prioritas alat cuci → pinggir jalur → keliling dengan jarak anti-spam psikologis',
    primaryAnchorKinds: ['wash_station', 'roadside', 'perimeter'], everyN: 1, cycleOffset: 0, alternateSides: true,
    minTargetSpacingM: 0, minBillboardSpacingM: 90, maxBillboards: 24,
    respectPsychSpacing: true, protectByDefault: false, inwardTiltRad: STANDARD_INWARD_TILT_RAD,
  },
  vclip: {
    mode: 'vclip', label: 'VClip Studio',
    description: 'Iklan diegetik MV (lightbox halte, fasad LED, decal mobil, layar kafe) dengan auto-tint mood',
    primaryAnchorKinds: ['roadside', 'perimeter'], everyN: 1, cycleOffset: 0, alternateSides: true,
    minTargetSpacingM: 0, minBillboardSpacingM: 0, maxBillboards: 4,
    respectPsychSpacing: false, protectByDefault: true, inwardTiltRad: STANDARD_INWARD_TILT_RAD,
  },
};

export const AD_MODE_ORDER: ReadonlyArray<AdModeKey> = ['colors', 'spell', 'az', 'shapes', 'quiz', 'manual', 'vclip'];

export function resolveEffectiveAdVideoFormat(
  pref: AdVideoFormat | undefined,
  viewportAspect: '16:9' | '9:16' = '16:9',
): AdEffectiveVideoFormat {
  if (pref === '9:16') return '9:16';
  if (pref === '16:9') return '16:9';
  return viewportAspect === '9:16' ? '9:16' : '16:9';
}

export function normalizeAdModeKey(modeTag?: string | null): AdModeKey {
  switch (modeTag) {
    case 'colors':
    case 'spell':
    case 'az':
    case 'shapes':
    case 'quiz':
    case 'vclip':
      return modeTag;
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
