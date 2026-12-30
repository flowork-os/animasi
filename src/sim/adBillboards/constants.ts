import type { AdBillboardItem, AdBillboardsConfig, AdFrameStyle } from './types.ts';

export const AD_BILLBOARDS_STORAGE_KEY = 'flow_animation_reklame_v1';
export const MAX_TOTAL_AD_BILLBOARDS = 24;
/** Separate cap for exact rule-based edu modes (enough for full alphabet/long spelling words without lag). */
export const MAX_EDU_RULE_BILLBOARDS = 26;
export const MAX_COPIES_PER_AD = 12;

/**
 * Find It! (`quiz`) spatial rules:
 * - Minimum spacing between consecutive target candidates (`36m`) prevents cramped clusters.
 * - Minimum center-to-center spacing between any two ad billboards (`78m`, floor `62m` on small maps).
 * - Mandatory cycle (`3` → 1st under billboard, 2nd & 3rd clear, 4th under billboard, looping).
 * - Hard cap (`12`) keeps large maps (e.g. 127 objects) visually clean and smooth.
 */
export const QUIZ_MIN_TARGET_SPACING_M = 36;
export const QUIZ_MIN_BILLBOARD_SPACING_M = 78;
export const QUIZ_MIN_BILLBOARD_FLOOR_M = 62;
export const QUIZ_TARGETS_PER_BILLBOARD = 3;
export const QUIZ_MAX_BILLBOARDS = 12;

export const AD_STYLE_DIMS: Record<
  AdFrameStyle,
  {
    boardW: number;
    boardH: number;
    elevationY: number;
    depth: number;
    label: string;
    ratioLabel: string;
    recommendedPx: string;
    altPx: string;
    orientationLabel: string;
    fitHint: string;
  }
> = {
  billboard: {
    boardW: 12.0,
    boardH: 5.4,
    elevationY: 4.1,
    depth: 0.72,
    label: 'Billboard Tinggi',
    ratioLabel: '2.2:1 (Landscape Lebar)',
    recommendedPx: '1280 × 576 px',
    altPx: '1920 × 864 px',
    orientationLabel: 'Mendatar Lebar',
    fitHint: 'Gambar/video 16:9 juga aman dengan mode Utuh (Pas)',
  },
  videotron: {
    boardW: 13.6,
    boardH: 6.8,
    elevationY: 2.2,
    depth: 0.9,
    label: 'Videotron LED',
    ratioLabel: '2:1 (Landscape LED)',
    recommendedPx: '1280 × 640 px',
    altPx: '1920 × 960 px',
    orientationLabel: 'Mendatar',
    fitHint: 'Paling pas untuk video 16:9 (1280×720 / 1920×1080)',
  },
  totem: {
    boardW: 4.6,
    boardH: 6.8,
    elevationY: 0.9,
    depth: 0.78,
    label: 'Totem / Plang',
    ratioLabel: '2:3 (Vertikal / Portrait)',
    recommendedPx: '720 × 1080 px',
    altPx: '1080 × 1620 px',
    orientationLabel: 'Berdiri (Portrait)',
    fitHint: 'Cocok untuk konten Shorts/Reels 9:16 (1080×1920)',
  },
};

export const AD_MEDIA_FORMAT_TIP =
  'Gambar: PNG / JPG / WebP (maks ±5 MB ideal). Video: MP4 (H.264) / WebM, loop otomatis tanpa suara (maks ±25 MB ideal agar ringan).';

export const DEFAULT_EMPTY_WASH_AD_EMAIL = 'ads@floworkos.com';

/**
 * Hardcoded visual-perception / anti-banner-blindness minimum spacing formula.
 * At reference cruising speed `v = 12 m/s`:
 *   - Reading & comprehension fixation window: 3.0s (~36m)
 *   - Visual recovery rest (anti-ad-fatigue):   4.5s (~54m)
 * Base minimum center-to-center distance = 12 × (3.0 + 4.5) = 90 m.
 * Education modes apply a ×1.12 breathing multiplier so learning blocks stay the star.
 */
export const PSYCH_REF_SPEED_MS = 12;
export const PSYCH_READ_TIME_SEC = 3.0;
export const PSYCH_RECOVERY_TIME_SEC = 4.5;
export const PSYCH_BASE_MIN_SPACING_M =
  PSYCH_REF_SPEED_MS * (PSYCH_READ_TIME_SEC + PSYCH_RECOVERY_TIME_SEC); // 90m
export const PSYCH_EDU_BREATHING_MULT = 1.12;
export const PSYCH_HARD_FLOOR_SPACING_M = 68;
/** Exclusion radius around the special branding neon signs (`floworkos.com` & `FLOW KIDS TV`). */
export const DEFAULT_BRANDING_EXCLUSION_RADIUS_M = 46;

export const DEFAULT_EMPTY_WASH_AD_ITEM: AdBillboardItem = {
  id: 'flowork_default_ad_slot',
  kind: 'text',
  text: 'ADVERTISE HERE',
  subtext: `To place an advertisement, contact ${DEFAULT_EMPTY_WASH_AD_EMAIL}`,
  textColor: '#ffffff',
  bgColor: '#0f172a',
  style: 'billboard',
  frameColor: '#fbbf24',
  scale: 0.78,
  copies: 1,
  fitMode: 'cover',
};

export const DEFAULT_AD_BILLBOARDS_CONFIG: AdBillboardsConfig = {
  enabled: true,
  pattern: 'wash_only',
  autoEduStrategic: true,
  doubleSided: true,
  respawnOnHit: false,
  respawnDelaySec: 10,
  protectInEdu: true,
  videoFormat: 'auto',
  showShortsSafeZone: true,
  seed: 2026,
  modeVersion: 2,
  items: [],
};
