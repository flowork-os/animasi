export type AdMediaKind = 'text' | 'image' | 'video';
export type AdMediaFit = 'cover' | 'contain';
export type AdFrameStyle = 'billboard' | 'videotron' | 'totem';
export type AdSpreadPattern = 'wash_only' | 'random_all' | 'center_cluster' | 'ring';

export interface AdBillboardItem {
  id: string;
  kind: AdMediaKind;
  /** Primary headline for text ads (or short label for image/video ads). */
  text: string;
  /** Optional subtitle for text ads. */
  subtext: string;
  textColor: string;
  bgColor: string;
  /** Key stored in IndexedDB (`flow_reklame_media_v1`) for image/video uploads. */
  mediaId?: string;
  mediaName?: string;
  mediaMime?: string;
  /** Original pixel dimensions detected on upload for smart fit hints. */
  mediaWidth?: number;
  mediaHeight?: number;
  /** How image/video fits the billboard frame (`cover` fills & crops, `contain` shows full frame). */
  fitMode?: AdMediaFit;
  style: AdFrameStyle;
  frameColor: string;
  scale: number;
  /** Number of physical copies of THIS single fixed ad scattered across the map. */
  copies: number;
}

export interface AdBillboardsConfig {
  enabled: boolean;
  pattern: AdSpreadPattern;
  /** When true (default), automatically places billboards strategically alongside active education routes & targets. */
  autoEduStrategic: boolean;
  doubleSided: boolean;
  /** When false (default), smashed billboards stay fallen flat on the ground until reset/reload. */
  respawnOnHit: boolean;
  respawnDelaySec: number;
  seed: number;
  /** Schema version so older saved configs migrate smoothly to wash_only default once. */
  modeVersion?: number;
  items: AdBillboardItem[];
}

export interface WashStationTarget {
  id: string;
  assetId: 'color_tunnel' | 'foam_car_wash';
  x: number;
  y: number;
  z: number;
  rotationY: number;
  scale: number;
}

export interface EduStrategicPoint {
  x: number;
  z: number;
}

export interface EduOrderedTarget {
  id?: string;
  x: number;
  z: number;
  label?: string;
  /** Optional travel heading (Three.js rotationY where local -Z is forward) at this target. */
  headingRotY?: number;
}

export interface EduBrandingZone {
  x: number;
  z: number;
  radius: number;
}

export interface EduStrategicContext {
  active: boolean;
  modeTag: string;
  /** Active vehicle/tour route waypoints (e.g., paint wash loop, A→Z tour, Shape tour, Spelling path). */
  routeWaypoints: EduStrategicPoint[];
  /** Key learning focal objects (letter/shape/number blocks, color wash booths, garages). */
  focalTargets: EduStrategicPoint[];
  /** Ordered targets used by exact per-mode rules (`spell`, `az`, `shapes`, `quiz`). */
  orderedTargets?: EduOrderedTarget[];
  /** Strict branding exclusion zones (`floworkos.com` & `FLOW KIDS TV`) where no ad billboard may appear. */
  brandingZones?: EduBrandingZone[];
  /** All wash station objects (`color_tunnel` & `foam_car_wash`) present on the map. */
  washStations?: WashStationTarget[];
}

export interface AdBillboardInstance {
  /** Stable unique runtime key per physical billboard (`${item.id}__${copyIndex}`). */
  instanceId: string;
  copyIndex: number;
  item: AdBillboardItem;
}

export interface AdBillboardPlacement {
  instanceId: string;
  item: AdBillboardItem;
  x: number;
  y: number;
  z: number;
  rotationY: number;
}

export interface AdBillboardCollider {
  halfW: number;
  halfD: number;
  boardCenterY: number;
  boardW: number;
  boardH: number;
  maxY: number;
  thickness: number;
}

export interface AdBillboardSmashState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Local pitch tilt in radians (0 = upright, ±π/2 = fallen flat). */
  tiltRad: number;
  tiltDir: 1 | -1;
  tiltVel: number;
  rollRad: number;
  rollVel: number;
  bounces: number;
  settled: boolean;
  respawnAt: number | null;
  homeX: number;
  homeY: number;
  homeZ: number;
  homeRotY: number;
  thickness: number;
}

export const AD_BILLBOARDS_STORAGE_KEY = 'flow_animation_reklame_v1';
export const MAX_TOTAL_AD_BILLBOARDS = 24;
export const MAX_COPIES_PER_AD = 12;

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

export function isInsideBrandingZone(
  x: number,
  z: number,
  zones?: ReadonlyArray<EduBrandingZone>,
): boolean {
  if (!zones || zones.length === 0) return false;
  for (const zone of zones) {
    if (Math.hypot(x - zone.x, z - zone.z) < zone.radius) return true;
  }
  return false;
}

export function computePsychMinBillboardSpacing(terrainSize: number, isEduMode = false): number {
  const scaled =
    terrainSize < 300
      ? Math.max(PSYCH_HARD_FLOOR_SPACING_M, terrainSize * 0.24)
      : Math.max(PSYCH_BASE_MIN_SPACING_M, Math.min(138, terrainSize * 0.165));
  return Math.round(scaled * (isEduMode ? PSYCH_EDU_BREATHING_MULT : 1));
}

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
  seed: 2026,
  modeVersion: 2,
  items: [],
};

export function createSeededRng(seed: number): () => number {
  let s = (Math.floor(seed) >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizeHex(raw: string | undefined, fallback: string): string {
  const cleaned = String(raw ?? '').trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(cleaned)) return cleaned;
  if (/^#[0-9a-f]{3}$/.test(cleaned)) {
    return `#${cleaned[1]}${cleaned[1]}${cleaned[2]}${cleaned[2]}${cleaned[3]}${cleaned[3]}`;
  }
  return fallback;
}

export function createDefaultAdItem(
  kind: AdMediaKind = 'text',
  overrides: Partial<AdBillboardItem> = {},
): AdBillboardItem {
  const id = overrides.id ?? `ad_${Date.now().toString(36)}_${Math.floor(Math.random() * 1e5).toString(36)}`;
  const defaultsByKind: Record<AdMediaKind, Pick<AdBillboardItem, 'text' | 'subtext' | 'style' | 'frameColor' | 'bgColor' | 'textColor'>> = {
    text: {
      text: 'PROMO BISNIS ANDA',
      subtext: 'Hubungi Kami Sekarang',
      style: 'billboard',
      frameColor: '#f59e0b',
      bgColor: '#0f172a',
      textColor: '#f8fafc',
    },
    image: {
      text: 'Banner Gambar',
      subtext: '',
      style: 'billboard',
      frameColor: '#38bdf8',
      bgColor: '#0b1120',
      textColor: '#f8fafc',
    },
    video: {
      text: 'Video Iklan',
      subtext: '',
      style: 'videotron',
      frameColor: '#a855f7',
      bgColor: '#090d16',
      textColor: '#f8fafc',
    },
  };
  const base = defaultsByKind[kind];
  return normalizeAdItem({
    id,
    kind,
    ...base,
    scale: 1,
    copies: 1,
    ...overrides,
  });
}

export function normalizeAdItem(raw: Partial<AdBillboardItem> & { id: string }): AdBillboardItem {
  const kind: AdMediaKind = raw.kind === 'image' || raw.kind === 'video' ? raw.kind : 'text';
  const style: AdFrameStyle =
    raw.style === 'videotron' || raw.style === 'totem' ? raw.style : 'billboard';
  const copies = Math.max(1, Math.min(MAX_COPIES_PER_AD, Math.round(Number(raw.copies) || 1)));
  const scale = Number(Math.max(0.65, Math.min(1.65, Number(raw.scale) || 1)).toFixed(2));
  return {
    id: String(raw.id).trim() || `ad_${Math.floor(Math.random() * 1e6)}`,
    kind,
    text: String(raw.text ?? '').slice(0, 80),
    subtext: String(raw.subtext ?? '').slice(0, 100),
    textColor: normalizeHex(raw.textColor, '#f8fafc'),
    bgColor: normalizeHex(raw.bgColor, '#0f172a'),
    mediaId: raw.mediaId ? String(raw.mediaId) : undefined,
    mediaName: raw.mediaName ? String(raw.mediaName).slice(0, 120) : undefined,
    mediaMime: raw.mediaMime ? String(raw.mediaMime).slice(0, 60) : undefined,
    mediaWidth: Number.isFinite(Number(raw.mediaWidth)) && Number(raw.mediaWidth) > 0 ? Math.round(Number(raw.mediaWidth)) : undefined,
    mediaHeight: Number.isFinite(Number(raw.mediaHeight)) && Number(raw.mediaHeight) > 0 ? Math.round(Number(raw.mediaHeight)) : undefined,
    fitMode: raw.fitMode === 'contain' ? 'contain' : 'cover',
    style,
    frameColor: normalizeHex(raw.frameColor, '#f59e0b'),
    scale,
    copies,
  };
}

export function normalizeAdBillboardsConfig(raw: unknown): AdBillboardsConfig {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_AD_BILLBOARDS_CONFIG, items: [] };
  const obj = raw as Partial<AdBillboardsConfig>;
  const isLegacyV1 = Number(obj.modeVersion) < 2 || obj.modeVersion === undefined;
  const pattern: AdSpreadPattern = isLegacyV1
    ? 'wash_only'
    : obj.pattern === 'ring' || obj.pattern === 'center_cluster' || obj.pattern === 'random_all'
      ? obj.pattern
      : 'wash_only';
  const items = Array.isArray(obj.items)
    ? (obj.items as unknown[])
        .filter((it): it is Partial<AdBillboardItem> & { id: string } => Boolean(it && typeof it === 'object' && 'id' in it))
        .slice(0, MAX_TOTAL_AD_BILLBOARDS)
        .map((it) => normalizeAdItem(it))
    : [];
  const respawnDelaySec = Math.max(3, Math.min(60, Math.round(Number(obj.respawnDelaySec) || 10)));
  return {
    enabled: obj.enabled !== false,
    pattern,
    autoEduStrategic: obj.autoEduStrategic !== false,
    doubleSided: obj.doubleSided !== false,
    respawnOnHit: Boolean(obj.respawnOnHit),
    respawnDelaySec,
    seed: Number.isFinite(Number(obj.seed)) ? Math.floor(Number(obj.seed)) : 2026,
    modeVersion: 2,
    items,
  };
}

/**
 * Evaluates how well an uploaded image/video's pixel aspect ratio matches the chosen frame style.
 */
export function evaluateMediaFit(
  mediaWidth: number | undefined,
  mediaHeight: number | undefined,
  style: AdFrameStyle,
): {
  status: 'ideal' | 'ok' | 'mismatch';
  suggestedStyle: AdFrameStyle;
  ratioLabel: string;
  message: string;
} {
  if (!mediaWidth || !mediaHeight || mediaWidth <= 0 || mediaHeight <= 0) {
    return {
      status: 'ok',
      suggestedStyle: style,
      ratioLabel: AD_STYLE_DIMS[style].ratioLabel,
      message: `Ideal: ${AD_STYLE_DIMS[style].recommendedPx}`,
    };
  }
  const actual = mediaWidth / mediaHeight;
  const dims = AD_STYLE_DIMS[style];
  const target = dims.boardW / dims.boardH;
  const relDiff = Math.abs(Math.log(actual / target));

  let suggestedStyle: AdFrameStyle = 'videotron';
  if (actual < 0.85) suggestedStyle = 'totem';
  else if (actual >= 2.05) suggestedStyle = 'billboard';
  else suggestedStyle = 'videotron';

  const ratioLabel =
    actual >= 1
      ? `${actual.toFixed(2)}:1`
      : `1:${(1 / actual).toFixed(2)}`;

  if (relDiff <= 0.25) {
    return {
      status: 'ideal',
      suggestedStyle,
      ratioLabel,
      message: `${mediaWidth}×${mediaHeight} px · Pas di ${dims.label}`,
    };
  }
  if (relDiff <= 0.55) {
    return {
      status: 'ok',
      suggestedStyle,
      ratioLabel,
      message: `${mediaWidth}×${mediaHeight} px · Cukup pas (pilih Utuh jika terpotong)`,
    };
  }
  return {
    status: 'mismatch',
    suggestedStyle,
    ratioLabel,
    message: `${mediaWidth}×${mediaHeight} px · Lebih pas di ${AD_STYLE_DIMS[suggestedStyle].label}`,
  };
}

/**
 * Computes inner media plane scale (0..1) so `'contain'` shows the ENTIRE image/video with zero stretch.
 */
export function computeMediaContainScale(
  mediaWidth: number,
  mediaHeight: number,
  panelW: number,
  panelH: number,
): { sx: number; sy: number } {
  if (mediaWidth <= 0 || mediaHeight <= 0 || panelW <= 0 || panelH <= 0) {
    return { sx: 1, sy: 1 };
  }
  const mAspect = mediaWidth / mediaHeight;
  const pAspect = panelW / panelH;
  if (mAspect > pAspect) {
    return { sx: 1, sy: Math.max(0.1, Math.min(1, pAspect / mAspect)) };
  }
  return { sx: Math.max(0.1, Math.min(1, mAspect / pAspect)), sy: 1 };
}

/**
 * Computes centered UV repeat/offset so `'cover'` fills the entire panel with zero distortion.
 */
export function computeMediaCoverUv(
  mediaWidth: number,
  mediaHeight: number,
  panelW: number,
  panelH: number,
): { repeatX: number; repeatY: number; offsetX: number; offsetY: number } {
  if (mediaWidth <= 0 || mediaHeight <= 0 || panelW <= 0 || panelH <= 0) {
    return { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 };
  }
  const mAspect = mediaWidth / mediaHeight;
  const pAspect = panelW / panelH;
  if (mAspect > pAspect) {
    const repeatX = Math.max(0.1, Math.min(1, pAspect / mAspect));
    return { repeatX, repeatY: 1, offsetX: (1 - repeatX) * 0.5, offsetY: 0 };
  }
  const repeatY = Math.max(0.1, Math.min(1, mAspect / pAspect));
  return { repeatX: 1, repeatY, offsetX: 0, offsetY: (1 - repeatY) * 0.5 };
}

/**
 * Expands configured ad items into physical billboard instances.
 * Strictly 1 physical billboard = 1 fixed ad (no rotation/carousel).
 */
export function expandAdInstances(config: AdBillboardsConfig): AdBillboardInstance[] {
  if (!config.enabled || config.items.length === 0) return [];
  const out: AdBillboardInstance[] = [];
  for (const item of config.items) {
    const copies = Math.max(1, Math.min(MAX_COPIES_PER_AD, Math.round(item.copies || 1)));
    for (let c = 0; c < copies; c++) {
      if (out.length >= MAX_TOTAL_AD_BILLBOARDS) return out;
      out.push({
        instanceId: `${item.id}__${c}`,
        copyIndex: c,
        item,
      });
    }
  }
  return out;
}

export function countTotalAdInstances(config: Pick<AdBillboardsConfig, 'items'>): number {
  let total = 0;
  for (const it of config.items) {
    total += Math.max(1, Math.min(MAX_COPIES_PER_AD, Math.round(it.copies || 1)));
  }
  return Math.min(MAX_TOTAL_AD_BILLBOARDS, total);
}

export function getAdBillboardCollider(style: AdFrameStyle, scale = 1): AdBillboardCollider {
  const sc = Math.max(0.65, Math.min(1.65, scale || 1));
  const d = AD_STYLE_DIMS[style] ?? AD_STYLE_DIMS.billboard;
  const boardW = d.boardW * sc;
  const boardH = d.boardH * sc;
  const boardCenterY = (d.elevationY + d.boardH * 0.5) * sc;
  return {
    halfW: (d.boardW * 0.5 + 0.45) * sc,
    halfD: Math.max(0.85, (d.depth * 0.5 + 0.45) * sc),
    boardCenterY,
    boardW,
    boardH,
    maxY: (d.elevationY + d.boardH + 0.55) * sc,
    thickness: Math.max(0.45, d.depth * 0.58 * sc),
  };
}

function distanceToPolyline(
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

function buildWashStationCandidate(
  station: WashStationTarget,
  item: AdBillboardItem,
  safeHalf: number,
  brandingZones?: ReadonlyArray<EduBrandingZone>,
): { x: number; z: number; rotY: number } | null {
  const bScale = Math.max(0.5, Math.min(2.5, station.scale || 1));
  const boothHalfW = (station.assetId === 'foam_car_wash' ? 4.85 : 5.15) * bScale;
  const adScale = Math.max(0.65, Math.min(1.65, item.scale || 1));
  const dims = AD_STYLE_DIMS[item.style] ?? AD_STYLE_DIMS.billboard;
  const boardHalfW = (dims.boardW * adScale) * 0.5;
  const localZ = -1.4 * bScale;
  const sideOffset = boothHalfW + boardHalfW * 0.9 + 1.9;
  const ry = station.rotationY || 0;
  const cosR = Math.cos(ry);
  const sinR = Math.sin(ry);

  const computeWorld = (side: 1 | -1) => {
    const lx = side * sideOffset;
    const wx = Math.max(-safeHalf, Math.min(safeHalf, station.x + cosR * lx + sinR * localZ));
    const wz = Math.max(-safeHalf, Math.min(safeHalf, station.z - sinR * lx + cosR * localZ));
    return { x: wx, z: wz, side };
  };

  const primary = computeWorld(1);
  const secondary = computeWorld(-1);
  const primaryBlocked = isInsideBrandingZone(primary.x, primary.z, brandingZones);
  const secondaryBlocked = isInsideBrandingZone(secondary.x, secondary.z, brandingZones);

  let chosen = primary;
  if (primaryBlocked && !secondaryBlocked) {
    chosen = secondary;
  } else if (primaryBlocked && secondaryBlocked) {
    return null;
  } else if (
    !secondaryBlocked &&
    (Math.abs(station.x + cosR * sideOffset + sinR * localZ) > safeHalf ||
      Math.abs(station.z - sinR * sideOffset + cosR * localZ) > safeHalf) &&
    Math.hypot(secondary.x, secondary.z) < Math.hypot(primary.x, primary.z)
  ) {
    chosen = secondary;
  }

  return {
    x: chosen.x,
    z: chosen.z,
    rotY: ry - chosen.side * 0.28,
  };
}

function buildAdPoolOrDefault(config: AdBillboardsConfig): {
  uniqueItems: AdBillboardItem[];
  pool: AdBillboardInstance[];
} {
  if (config.items.length === 0) {
    return {
      uniqueItems: [DEFAULT_EMPTY_WASH_AD_ITEM],
      pool: [
        {
          instanceId: `${DEFAULT_EMPTY_WASH_AD_ITEM.id}__0`,
          copyIndex: 0,
          item: DEFAULT_EMPTY_WASH_AD_ITEM,
        },
      ],
    };
  }
  return {
    uniqueItems: config.items,
    pool: expandAdInstances(config),
  };
}

function resolveApproachVector(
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

/**
 * Places reklame billboards using exact per-mode rules across ALL 5 Education modes:
 * - Always excludes special branding zones (`floworkos.com` & `FLOW KIDS TV`).
 * - `spell` (Eja Kata): EVERY letter gets a billboard, strictly alternating Right → Left → Right → Left.
 * - `az` (A→Z) & `shapes` (Shape): skip 4 objects, place every 5th (`(i + 1) % 5 === 0`) right behind/above the object.
 * - `colors` (Warna): EVERY wash tunnel (`color_tunnel` & `foam_car_wash`) gets a billboard beside it.
 * - `quiz` (Find It!): repeating 3-step cycle (`i % 3 === 0` → 1st yes, 2nd & 3rd no, 4th yes, ...).
 * - Other edu modes fall back to psychology-spaced roadside/corridor placement.
 */
export function computeEduStrategicPlacements(
  instances: ReadonlyArray<AdBillboardInstance>,
  context: EduStrategicContext,
  terrainSize: number,
  sampleY: (x: number, z: number) => number,
  avoidPoints: ReadonlyArray<{ x: number; z: number; radius: number }> = [],
  seed = 2026,
): AdBillboardPlacement[] {
  if (instances.length === 0) return [];
  const safeHalf = Math.max(48, terrainSize * 0.44);
  const clampIn = (v: number) => Math.max(-safeHalf * 0.94, Math.min(safeHalf * 0.94, v));
  const brandingZones = context.brandingZones ?? [];
  const placed: AdBillboardPlacement[] = [];

  // 1) EJA KATA (`spell`): billboard at EVERY letter, alternating Right (+1), Left (-1), Right, Left...
  if (context.modeTag === 'spell') {
    const targets: ReadonlyArray<EduOrderedTarget> =
      context.orderedTargets && context.orderedTargets.length > 0
        ? context.orderedTargets
        : context.focalTargets;
    for (let i = 0; i < targets.length && placed.length < MAX_TOTAL_AD_BILLBOARDS; i++) {
      const target = targets[i];
      const inst = instances[placed.length % instances.length];
      const { fx, fz } = resolveApproachVector(target, i, targets);
      const rx = -fz;
      const rz = fx;
      const side: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const adScale = Math.max(0.65, Math.min(1.65, inst.item.scale || 1));
      const dims = AD_STYLE_DIMS[inst.item.style] ?? AD_STYLE_DIMS.billboard;
      const boardHalfW = dims.boardW * adScale * 0.5;
      const sideOff = 8.4 + boardHalfW * 0.62;
      const cx = clampIn(target.x + rx * side * sideOff);
      const cz = clampIn(target.z + rz * side * sideOff);
      if (isInsideBrandingZone(cx, cz, brandingZones)) continue;
      const faceX = -fx * 0.86 - rx * side * 0.5;
      const faceZ = -fz * 0.86 - rz * side * 0.5;
      placed.push({
        instanceId: `edu_spell_${i}_${side > 0 ? 'R' : 'L'}__${inst.item.id}`,
        item: inst.item,
        x: Number(cx.toFixed(2)),
        y: sampleY(cx, cz),
        z: Number(cz.toFixed(2)),
        rotationY: Math.atan2(faceX, faceZ),
      });
    }
    return placed;
  }

  // 2) A→Z (`az`) & 3) SHAPE (`shapes`): skip 4, every 5th object sits directly under/in front of a billboard
  if (context.modeTag === 'az' || context.modeTag === 'shapes') {
    const targets: ReadonlyArray<EduOrderedTarget> =
      context.orderedTargets && context.orderedTargets.length > 0
        ? context.orderedTargets
        : context.focalTargets;
    for (let i = 0; i < targets.length && placed.length < MAX_TOTAL_AD_BILLBOARDS; i++) {
      if ((i + 1) % 5 !== 0) continue;
      const target = targets[i];
      const inst = instances[placed.length % instances.length];
      const { fx, fz } = resolveApproachVector(target, i, targets);
      const behindOff = 3.4;
      const cx = clampIn(target.x + fx * behindOff);
      const cz = clampIn(target.z + fz * behindOff);
      if (isInsideBrandingZone(cx, cz, brandingZones)) continue;
      placed.push({
        instanceId: `edu_${context.modeTag}_${i}__${inst.item.id}`,
        item: inst.item,
        x: Number(cx.toFixed(2)),
        y: sampleY(cx, cz),
        z: Number(cz.toFixed(2)),
        rotationY: Math.atan2(-fx, -fz),
      });
    }
    return placed;
  }

  // 4) WARNA (`colors`): EVERY wash tunnel (`color_tunnel` & `foam_car_wash`) gets a billboard beside it
  if (context.modeTag === 'colors') {
    const stations = context.washStations ?? [];
    for (let i = 0; i < stations.length && placed.length < MAX_TOTAL_AD_BILLBOARDS; i++) {
      const station = stations[i];
      const inst = instances[placed.length % instances.length];
      const cand = buildWashStationCandidate(station, inst.item, safeHalf, brandingZones);
      if (!cand) continue;
      placed.push({
        instanceId: `edu_color_${station.id}__${inst.item.id}`,
        item: inst.item,
        x: Number(cand.x.toFixed(2)),
        y: sampleY(cand.x, cand.z),
        z: Number(cand.z.toFixed(2)),
        rotationY: cand.rotY,
      });
    }
    return placed;
  }

  // 5) FIND IT! (`quiz`): 1st under billboard, 2nd & 3rd clear, 4th under billboard, ... (`i % 3 === 0`)
  if (context.modeTag === 'quiz') {
    const targets: ReadonlyArray<EduOrderedTarget> =
      context.orderedTargets && context.orderedTargets.length > 0
        ? context.orderedTargets
        : context.focalTargets;
    for (let i = 0; i < targets.length && placed.length < MAX_TOTAL_AD_BILLBOARDS; i++) {
      if (i % 3 !== 0) continue;
      const target = targets[i];
      const inst = instances[placed.length % instances.length];
      const { fx, fz } = resolveApproachVector(target, i, targets, true);
      const behindOff = 3.4;
      const cx = clampIn(target.x + fx * behindOff);
      const cz = clampIn(target.z + fz * behindOff);
      if (isInsideBrandingZone(cx, cz, brandingZones)) continue;
      placed.push({
        instanceId: `edu_quiz_${i}__${inst.item.id}`,
        item: inst.item,
        x: Number(cx.toFixed(2)),
        y: sampleY(cx, cz),
        z: Number(cz.toFixed(2)),
        rotationY: Math.atan2(-fx, -fz),
      });
    }
    return placed;
  }

  const minSpacing = computePsychMinBillboardSpacing(terrainSize, true);
  const rng = createSeededRng(seed);

  const isFarEnoughFromBillboards = (x: number, z: number) => {
    for (const p of placed) {
      if (Math.hypot(x - p.x, z - p.z) < minSpacing) return false;
    }
    return true;
  };

  const isClear = (
    x: number,
    z: number,
    routePts: ReadonlyArray<EduStrategicPoint>,
    minRouteClear = 10.5,
  ) => {
    if (Math.abs(x) > safeHalf * 0.94 || Math.abs(z) > safeHalf * 0.94) return false;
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
    if (!cand) continue;
    if (!isFarEnoughFromBillboards(cand.x, cand.z)) continue;
    placed.push({
      instanceId: `edu_wash_${station.id}__${inst.item.id}`,
      item: inst.item,
      x: Number(cand.x.toFixed(2)),
      y: sampleY(cand.x, cand.z),
      z: Number(cand.z.toFixed(2)),
      rotationY: cand.rotY,
    });
  }

  // Step 1: Primary strategy — evenly spaced roadside billboards along EVERY active education route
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
        const fx = (b.x - a.x) / segLen;
        const fz = (b.z - a.z) / segLen;
        return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, fx, fz };
      };

      // Hard anti-spam cap derived purely from route length ÷ psychology min spacing
      const maxSlotsForRoute = Math.max(1, Math.min(MAX_TOTAL_AD_BILLBOARDS, Math.floor(totalLen / minSpacing)));
      const slotSpacing = totalLen / maxSlotsForRoute;
      const startPhase = (rng() * 0.35 + 0.1) * slotSpacing;

      for (let i = 0; i < maxSlotsForRoute && placed.length < MAX_TOTAL_AD_BILLBOARDS; i++) {
        const inst = instances[placed.length % instances.length];
        const baseDist = startPhase + i * slotSpacing;
        const prefSide = i % 2 === 0 ? 1 : -1;
        const halfBoard = (AD_STYLE_DIMS[inst.item.style].boardW * inst.item.scale) * 0.5;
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
            const faceX = -s.fx * 0.72 - rx * 0.68;
            const faceZ = -s.fz * 0.72 - rz * 0.68;
            chosen = { x: cx, z: cz, rotY: Math.atan2(faceX, faceZ) };
          }
        }

        // Strict anti-spam: if this segment can't keep minSpacing from existing billboards, skip it!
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

  // Step 2: Non-route edu modes (e.g., Find It! Quiz) — place along seek corridors from map center toward targets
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
        const mx = target.x * frac + perpX * side * 14;
        const mz = target.z * frac + perpZ * side * 14;
        const cx = clampIn(mx);
        const cz = clampIn(mz);
        if (isClear(cx, cz, route, 9.5)) {
          // Angle cleanly toward the center-to-target seek corridor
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
    return placed;
  }

  return placed;
}

/**
 * Places reklame billboards right beside wash station objects (`color_tunnel` & `foam_car_wash`).
 * - Strictly 1 billboard per wash station (never stacks multiple billboards on the same booth).
 * - Enforces `computePsychMinBillboardSpacing(terrainSize, false)` so closely clustered booths never spam.
 * - Uses default `ADVERTISE HERE — To place an advertisement, contact ads@floworkos.com` when no custom ad exists.
 */
export function computeWashStationPlacements(
  config: AdBillboardsConfig,
  washStations: ReadonlyArray<WashStationTarget>,
  terrainSize: number,
  sampleY: (x: number, z: number) => number,
  brandingZones?: ReadonlyArray<EduBrandingZone>,
): AdBillboardPlacement[] {
  if (!config.enabled || washStations.length === 0) return [];
  const safeHalf = Math.max(48, terrainSize * 0.46);
  const minSpacing = computePsychMinBillboardSpacing(terrainSize, false);
  const { uniqueItems, pool } = buildAdPoolOrDefault(config);
  if (pool.length === 0) return [];

  const placed: AdBillboardPlacement[] = [];

  for (let i = 0; i < washStations.length && placed.length < MAX_TOTAL_AD_BILLBOARDS; i++) {
    const station = washStations[i];
    const item =
      placed.length < uniqueItems.length
        ? uniqueItems[placed.length]
        : pool[placed.length % pool.length].item;

    const cand = buildWashStationCandidate(station, item, safeHalf, brandingZones);
    if (!cand) continue;

    // Anti-spam check: skip duplicate billboard if another billboard already stands within minSpacing
    let tooClose = false;
    for (const p of placed) {
      if (Math.hypot(cand.x - p.x, cand.z - p.z) < minSpacing) {
        tooClose = true;
        break;
      }
    }
    if (tooClose) continue;

    placed.push({
      instanceId: `wash_${station.id}_0__${item.id}`,
      item,
      x: Number(cand.x.toFixed(2)),
      y: sampleY(cand.x, cand.z),
      z: Number(cand.z.toFixed(2)),
      rotationY: cand.rotY,
    });
  }

  return placed;
}

/**
 * Generates non-overlapping deterministic placements across ANY map size & mode.
 * - Hardcoded psychology spacing (`computePsychMinBillboardSpacing`) ALWAYS prevents ad spam!
 * - In ALL 5 Education modes (`A→Z`, `Eja Kata`, `Shape`, `Warna`, `Find It!`), ALWAYS lines
 *   every active path / seek corridor with strategic billboards (anchoring wash stations first),
 *   falling back to `ads@floworkos.com` if no custom ads are added yet.
 * - Outside Education modes:
 *   - `'wash_only'` attaches billboards strictly to wash stations (`color_tunnel` & `foam_car_wash`).
 *   - `'random_all' | 'center_cluster' | 'ring'` scatter across the map honoring `minSpacing`.
 */
export function computeAdBillboardPlacements(
  config: AdBillboardsConfig,
  terrainSize: number,
  sampleY: (x: number, z: number) => number,
  avoidPoints: ReadonlyArray<{ x: number; z: number; radius: number }> = [],
  eduContext?: EduStrategicContext | null,
): AdBillboardPlacement[] {
  if (!config.enabled) return [];

  const brandingZones = eduContext?.brandingZones ?? [];
  const isEduActive =
    Boolean(eduContext?.active) &&
    ((eduContext?.routeWaypoints.length ?? 0) >= 2 ||
      (eduContext?.focalTargets.length ?? 0) > 0 ||
      (eduContext?.orderedTargets?.length ?? 0) > 0 ||
      (eduContext?.washStations?.length ?? 0) > 0);

  // ALL 5 Edu modes apply their exact per-mode rules (and strictly avoid branding zones!)
  if (isEduActive && eduContext && (config.autoEduStrategic || config.pattern === 'wash_only')) {
    const { pool } = buildAdPoolOrDefault(config);
    const strategic = computeEduStrategicPlacements(
      pool,
      eduContext,
      terrainSize,
      sampleY,
      avoidPoints,
      config.seed,
    );
    return strategic;
  }

  if (config.pattern === 'wash_only') {
    const stations = eduContext?.washStations ?? [];
    return computeWashStationPlacements(config, stations, terrainSize, sampleY, brandingZones);
  }

  const instances = expandAdInstances(config);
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
      placedRing.push({
        instanceId: inst.instanceId,
        item: inst.item,
        x: Number(x.toFixed(2)),
        y: sampleY(x, z),
        z: Number(z.toFixed(2)),
        rotationY: Math.atan2(-x, -z),
      });
    }
    return placedRing;
  }

  const limit = config.pattern === 'center_cluster' ? Math.min(safeHalf * 0.58, 130) : safeHalf * 0.90;
  const placed: AdBillboardPlacement[] = [];
  for (let i = 0; i < instances.length; i++) {
    const inst = instances[i];
    let bestX = 0;
    let bestZ = 0;
    let accepted = false;

    for (let attempt = 0; attempt < 64; attempt++) {
      const cx = (rng() * 2 - 1) * limit;
      const cz = (rng() * 2 - 1) * limit;
      // Branding exclusion zone is ALWAYS strictly enforced even on late attempts!
      if (isInsideBrandingZone(cx, cz, brandingZones)) continue;
      if (attempt < 48 && isTooCloseToAvoid(cx, cz, 12)) continue;
      let ok = true;
      for (const p of placed) {
        if (Math.hypot(cx - p.x, cz - p.z) < minSpacing) {
          ok = false;
          break;
        }
      }
      if (ok) {
        bestX = cx;
        bestZ = cz;
        accepted = true;
        break;
      }
    }

    // Strict anti-spam: stop adding if no room remains respecting psychology minSpacing
    if (!accepted) continue;

    const faceToCenter = Math.atan2(-bestX, -bestZ);
    const rotY = faceToCenter + (rng() - 0.5) * 1.15;
    placed.push({
      instanceId: inst.instanceId,
      item: inst.item,
      x: Number(bestX.toFixed(2)),
      y: sampleY(bestX, bestZ),
      z: Number(bestZ.toFixed(2)),
      rotationY: rotY,
    });
  }

  return placed;
}

/**
 * Starts a dramatic break-off + topple-and-fall physics state for a hit reklame billboard.
 * Determines whether the billboard falls forward or backward relative to its facing direction
 * using the impact normal `(hitNx, hitNz)`.
 */
export function createAdBillboardSmash(
  homePos: { x: number; y: number; z: number },
  homeRotY: number,
  hitNx: number,
  hitNz: number,
  impactSpd: number,
  nowSec: number,
  thickness = 0.45,
  respawnDelaySec: number | null = null,
): AdBillboardSmashState {
  const len = Math.hypot(hitNx, hitNz) || 1;
  const ux = hitNx / len;
  const uz = hitNz / len;
  // Local +Z axis of the billboard in world XZ
  const boardFwdX = Math.sin(homeRotY);
  const boardFwdZ = Math.cos(homeRotY);
  const dot = ux * boardFwdX + uz * boardFwdZ;
  const tiltDir: 1 | -1 = dot >= 0 ? 1 : -1;

  const spd = Math.max(4, Math.min(26, impactSpd || 10));
  const launchSpd = Math.min(13, 3.2 + spd * 0.45);
  const sideBias = (ux * boardFwdZ - uz * boardFwdX) * 0.4;

  return {
    x: homePos.x,
    y: homePos.y + 0.08,
    z: homePos.z,
    vx: ux * launchSpd,
    vy: 3.4 + Math.min(5.2, spd * 0.24),
    vz: uz * launchSpd,
    tiltRad: 0,
    tiltDir,
    tiltVel: tiltDir * (2.6 + Math.min(3.4, spd * 0.16)),
    rollRad: 0,
    rollVel: sideBias * (1.2 + Math.min(1.6, spd * 0.06)),
    bounces: 0,
    settled: false,
    respawnAt: respawnDelaySec !== null && respawnDelaySec > 0 ? nowSec + respawnDelaySec : null,
    homeX: homePos.x,
    homeY: homePos.y,
    homeZ: homePos.z,
    homeRotY,
    thickness: Math.max(0.32, thickness),
  };
}

/**
 * Steps a falling/broken reklame billboard until it slams flat onto the ground and rests.
 * Returns `'falling' | 'fallen' | 'respawned'`.
 */
export function stepAdBillboardSmash(
  s: AdBillboardSmashState,
  dt: number,
  groundY: number,
  boundsHalf: number,
  nowSec: number,
): 'falling' | 'fallen' | 'respawned' {
  if (s.respawnAt !== null && nowSec >= s.respawnAt) {
    return 'respawned';
  }
  if (s.settled) {
    return 'fallen';
  }

  const safeDt = Math.min(0.05, Math.max(0, dt));
  const targetTilt = s.tiltDir * (Math.PI / 2);
  const limit = Math.max(10, boundsHalf - 4);

  // Gravity accelerates tip-over like a heavy steel billboard snapping at the base
  const gravityTorque = Math.sin(Math.abs(s.tiltRad) + 0.22) * 8.4;
  s.tiltVel += s.tiltDir * gravityTorque * safeDt;
  s.tiltRad += s.tiltVel * safeDt;

  // Clamp at flat ground impact angle (±90°) with crisp slam bounce
  if (Math.abs(s.tiltRad) >= Math.PI / 2) {
    s.tiltRad = targetTilt;
    if (Math.abs(s.tiltVel) > 1.3 && s.bounces < 2) {
      s.tiltVel = -s.tiltVel * 0.22;
      s.bounces += 1;
    } else {
      s.tiltVel = 0;
    }
  }

  s.rollRad += s.rollVel * safeDt;
  s.rollRad = Math.max(-0.22, Math.min(0.22, s.rollRad));
  s.rollVel *= Math.max(0, 1 - 4.2 * safeDt);

  // Translational flight & bounce
  s.x = Math.max(-limit, Math.min(limit, s.x + s.vx * safeDt));
  s.z = Math.max(-limit, Math.min(limit, s.z + s.vz * safeDt));
  s.vy -= 22 * safeDt;
  s.y += s.vy * safeDt;

  const restY = groundY + s.thickness;
  if (s.y <= restY) {
    s.y = restY;
    if (Math.abs(s.vy) > 2.0 && s.bounces < 3) {
      s.vy = -s.vy * 0.28;
      s.vx *= 0.56;
      s.vz *= 0.56;
      s.bounces += 1;
    } else {
      s.vy = 0;
      s.vx *= Math.max(0, 1 - 7.5 * safeDt);
      s.vz *= Math.max(0, 1 - 7.5 * safeDt);
    }
  }

  const nearFlat = Math.abs(Math.abs(s.tiltRad) - Math.PI / 2) < 0.04;
  const nearStill = Math.hypot(s.vx, s.vz) < 0.22 && Math.abs(s.vy) < 0.15 && Math.abs(s.tiltVel) < 0.2;
  if (s.y <= restY + 0.02 && nearFlat && nearStill) {
    s.y = restY;
    s.tiltRad = targetTilt;
    s.tiltVel = 0;
    s.vx = 0;
    s.vy = 0;
    s.vz = 0;
    s.rollVel = 0;
    s.settled = true;
    return 'fallen';
  }
  return 'falling';
}
