export type AdMediaKind = 'text' | 'image' | 'video';
export type AdFrameStyle = 'billboard' | 'videotron' | 'totem';
export type AdSpreadPattern = 'random_all' | 'center_cluster' | 'ring';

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
  style: AdFrameStyle;
  frameColor: string;
  scale: number;
  /** Number of physical copies of THIS single fixed ad scattered across the map. */
  copies: number;
}

export interface AdBillboardsConfig {
  enabled: boolean;
  pattern: AdSpreadPattern;
  doubleSided: boolean;
  /** When false (default), smashed billboards stay fallen flat on the ground until reset/reload. */
  respawnOnHit: boolean;
  respawnDelaySec: number;
  seed: number;
  items: AdBillboardItem[];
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
  { boardW: number; boardH: number; elevationY: number; depth: number; label: string }
> = {
  billboard: {
    boardW: 12.0,
    boardH: 5.4,
    elevationY: 4.1,
    depth: 0.72,
    label: 'Billboard Tinggi',
  },
  videotron: {
    boardW: 13.6,
    boardH: 6.8,
    elevationY: 2.2,
    depth: 0.9,
    label: 'Videotron LED',
  },
  totem: {
    boardW: 4.6,
    boardH: 6.8,
    elevationY: 0.9,
    depth: 0.78,
    label: 'Totem / Plang',
  },
};

export const DEFAULT_AD_BILLBOARDS_CONFIG: AdBillboardsConfig = {
  enabled: true,
  pattern: 'random_all',
  doubleSided: true,
  respawnOnHit: false,
  respawnDelaySec: 10,
  seed: 2026,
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
    style,
    frameColor: normalizeHex(raw.frameColor, '#f59e0b'),
    scale,
    copies,
  };
}

export function normalizeAdBillboardsConfig(raw: unknown): AdBillboardsConfig {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_AD_BILLBOARDS_CONFIG, items: [] };
  const obj = raw as Partial<AdBillboardsConfig>;
  const pattern: AdSpreadPattern =
    obj.pattern === 'ring' || obj.pattern === 'center_cluster' ? obj.pattern : 'random_all';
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
    doubleSided: obj.doubleSided !== false,
    respawnOnHit: Boolean(obj.respawnOnHit),
    respawnDelaySec,
    seed: Number.isFinite(Number(obj.seed)) ? Math.floor(Number(obj.seed)) : 2026,
    items,
  };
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

/**
 * Generates non-overlapping deterministic placements across ANY map size & mode.
 * - `'random_all'`: pure uniform 2D Cartesian Poisson scatter (edges, mid-field, AND center).
 * - `'center_cluster'`: scattered across the central action zone.
 * - `'ring'`: evenly spaced perimeter loop facing inward.
 */
export function computeAdBillboardPlacements(
  config: AdBillboardsConfig,
  terrainSize: number,
  sampleY: (x: number, z: number) => number,
  avoidPoints: ReadonlyArray<{ x: number; z: number; radius: number }> = [],
): AdBillboardPlacement[] {
  const instances = expandAdInstances(config);
  if (instances.length === 0) return [];

  const safeHalf = Math.max(48, terrainSize * 0.41);
  const rng = createSeededRng(config.seed);

  const isTooCloseToAvoid = (x: number, z: number, pad = 0) => {
    for (const a of avoidPoints) {
      if (Math.hypot(x - a.x, z - a.z) < a.radius + pad) return true;
    }
    return false;
  };

  if (config.pattern === 'ring') {
    const ringR = Math.max(28, safeHalf * 0.72);
    const phase = rng() * Math.PI * 2;
    return instances.map((inst, i) => {
      const ang = phase + (i / instances.length) * Math.PI * 2;
      const jitterR = (rng() - 0.5) * Math.min(18, safeHalf * 0.08);
      const x = Math.max(-safeHalf * 0.9, Math.min(safeHalf * 0.9, Math.cos(ang) * (ringR + jitterR)));
      const z = Math.max(-safeHalf * 0.9, Math.min(safeHalf * 0.9, Math.sin(ang) * (ringR + jitterR)));
      const rotY = Math.atan2(-x, -z);
      return {
        instanceId: inst.instanceId,
        item: inst.item,
        x: Number(x.toFixed(2)),
        y: sampleY(x, z),
        z: Number(z.toFixed(2)),
        rotationY: rotY,
      };
    });
  }

  const limit = config.pattern === 'center_cluster' ? Math.min(safeHalf * 0.52, 115) : safeHalf * 0.90;
  const minSep = Math.max(
    18,
    Math.min(
      config.pattern === 'center_cluster' ? 28 : 48,
      (limit * 1.45) / Math.max(2, Math.sqrt(instances.length)),
    ),
  );

  const placed: AdBillboardPlacement[] = [];
  for (let i = 0; i < instances.length; i++) {
    const inst = instances[i];
    let bestX = (rng() * 2 - 1) * limit;
    let bestZ = (rng() * 2 - 1) * limit;
    let bestScore = -1;

    let activeSep = minSep;
    let accepted = false;
    for (let pass = 0; pass < 3 && !accepted; pass++) {
      for (let attempt = 0; attempt < 42; attempt++) {
        const cx = (rng() * 2 - 1) * limit;
        const cz = (rng() * 2 - 1) * limit;
        if (pass < 2 && isTooCloseToAvoid(cx, cz, 12)) continue;
        let minDist = Infinity;
        for (const p of placed) {
          const d = Math.hypot(cx - p.x, cz - p.z);
          if (d < minDist) minDist = d;
        }
        if (placed.length === 0 || minDist >= activeSep) {
          bestX = cx;
          bestZ = cz;
          accepted = true;
          break;
        }
        if (minDist > bestScore) {
          bestScore = minDist;
          bestX = cx;
          bestZ = cz;
        }
      }
      activeSep *= 0.7;
    }

    // Face loosely toward center or a natural street angle so ads catch the camera from driving paths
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
