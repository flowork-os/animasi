import type { MapPresetId, SceneObject, Waypoint } from './types.ts';

export interface ColorTunnelOption {
  id: string;
  hex: string;
  nameEn: string;
  nameId: string;
  isCustom?: boolean;
}

export type ColorTunnelOrder = 'sequential' | 'random';
export type ColorTunnelVoiceLang = 'en' | 'id' | 'both';
export type ColorTunnelPhraseStyle = 'color' | 'color_vehicle';
export type ColorTunnelLayoutMode = 'spread' | 'single';
export type BoothPhase = 'driving' | 'washing' | 'exiting' | 'showcase';

export interface ColorTunnelSettings {
  active: boolean;
  vehicleAssetId: string;
  selectedColorIds: string[];
  customColors: ColorTunnelOption[];
  layoutMode: ColorTunnelLayoutMode;
  speed: number;
  intervalSec: number;
  randomInterval: boolean;
  intervalMinSec: number;
  intervalMaxSec: number;
  washDurationSec: number;
  zoomDurationSec: number;
  order: ColorTunnelOrder;
  voiceLang: ColorTunnelVoiceLang;
  phraseStyle: ColorTunnelPhraseStyle;
  sprayIntensity: number;
  loop: boolean;
  preferTts: boolean;
  cleanCorridor: boolean;
}

export interface PaintTunnelSpec {
  id: string;
  hex: string;
  nameEn: string;
  nameId: string;
}

export interface ColorTunnelPlacement {
  x: number;
  y: number;
  z: number;
  rotationY: number;
  colorOpt: ColorTunnelOption;
  decalText: string;
}

export interface ColorTunnelLayoutResult {
  layoutMode: ColorTunnelLayoutMode;
  booth: ColorTunnelPlacement;
  tunnels: ColorTunnelPlacement[];
  waypoints: Waypoint[];
  startPos: { x: number; y: number; z: number; rotationY: number };
  legDurationsSec: number[];
  spreadRadius: number;
}

export interface TunnelPassComputation {
  localX: number;
  localZ: number;
  inside: boolean;
  depthProgress: number; // 0 at entrance (+halfLength), 1 at exit (-halfLength)
}

export interface BoothCycleState {
  phase: BoothPhase;
  phaseStartedAt: number;
  painted: boolean;
  colorIndex: number;
  activeSpec: PaintTunnelSpec;
  lastSprayAt: number;
  lastExitAt: number;
  travelDir: 1 | -1;
}

export const COLOR_TUNNEL_STORAGE_KEY = 'flow_color_tunnel_settings_v3';
export const COLOR_TUNNEL_DECAL_PREFIX = 'PAINT:';

/** Built-in palette — first 8 match pre-recorded clips under public/sfx/edu/warna_{en,id}/. */
export const BUILTIN_COLOR_TUNNEL_PALETTE: ReadonlyArray<ColorTunnelOption> = [
  { id: 'red', hex: '#ef4444', nameEn: 'Red', nameId: 'Merah' },
  { id: 'blue', hex: '#3b82f6', nameEn: 'Blue', nameId: 'Biru' },
  { id: 'green', hex: '#22c55e', nameEn: 'Green', nameId: 'Hijau' },
  { id: 'yellow', hex: '#facc15', nameEn: 'Yellow', nameId: 'Kuning' },
  { id: 'pink', hex: '#ec4899', nameEn: 'Pink', nameId: 'Pink' },
  { id: 'purple', hex: '#a855f7', nameEn: 'Purple', nameId: 'Ungu' },
  { id: 'orange', hex: '#f97316', nameEn: 'Orange', nameId: 'Oranye' },
  { id: 'cyan', hex: '#06b6d4', nameEn: 'Cyan', nameId: 'Toska' },
  { id: 'lime', hex: '#84cc16', nameEn: 'Lime', nameId: 'Hijau Muda' },
  { id: 'brown', hex: '#92400e', nameEn: 'Brown', nameId: 'Cokelat' },
  { id: 'white', hex: '#f8fafc', nameEn: 'White', nameId: 'Putih' },
  { id: 'black', hex: '#1e293b', nameEn: 'Black', nameId: 'Hitam' },
];

export const COLOR_TUNNEL_QUICK_PRESETS: ReadonlyArray<{
  id: string;
  label: string;
  colorIds: string[];
}> = [
  { id: 'primary', label: 'Dasar (4)', colorIds: ['red', 'blue', 'yellow', 'green'] },
  { id: 'rainbow', label: 'Pelangi (6)', colorIds: ['red', 'orange', 'yellow', 'green', 'blue', 'purple'] },
  { id: 'all8', label: '8 Warna', colorIds: ['red', 'blue', 'green', 'yellow', 'pink', 'purple', 'orange', 'cyan'] },
  { id: 'all12', label: 'Semua (12)', colorIds: BUILTIN_COLOR_TUNNEL_PALETTE.map((c) => c.id) },
];

export const DEFAULT_COLOR_TUNNEL_SETTINGS: ColorTunnelSettings = {
  active: false,
  vehicleAssetId: 'sport_car',
  selectedColorIds: ['red', 'blue', 'yellow', 'green', 'purple', 'orange'],
  customColors: [],
  layoutMode: 'spread',
  speed: 12,
  intervalSec: 9,
  randomInterval: true,
  intervalMinSec: 6,
  intervalMaxSec: 14,
  washDurationSec: 2.3,
  zoomDurationSec: 2.6,
  order: 'sequential',
  voiceLang: 'en',
  phraseStyle: 'color',
  sprayIntensity: 1.35,
  loop: true,
  preferTts: false,
  cleanCorridor: true,
};

export function clampTunnelSpeed(v: number): number {
  if (!Number.isFinite(v)) return DEFAULT_COLOR_TUNNEL_SETTINGS.speed;
  return Math.max(5, Math.min(24, Math.round(v)));
}

export function clampIntervalSec(v: number): number {
  if (!Number.isFinite(v)) return DEFAULT_COLOR_TUNNEL_SETTINGS.intervalSec;
  return Math.max(3, Math.min(35, Math.round(v)));
}

export function clampIntervalRange(minRaw: number, maxRaw: number): { min: number; max: number } {
  const min = Math.max(3, Math.min(30, Math.round(Number.isFinite(minRaw) ? minRaw : DEFAULT_COLOR_TUNNEL_SETTINGS.intervalMinSec)));
  const max = Math.max(min + 1, Math.min(40, Math.round(Number.isFinite(maxRaw) ? maxRaw : DEFAULT_COLOR_TUNNEL_SETTINGS.intervalMaxSec)));
  return { min, max };
}

export function clampWashDurationSec(v: number): number {
  if (!Number.isFinite(v)) return DEFAULT_COLOR_TUNNEL_SETTINGS.washDurationSec;
  return Math.max(1.2, Math.min(4.5, Number(v.toFixed(1))));
}

export function clampZoomDurationSec(v: number): number {
  if (!Number.isFinite(v)) return DEFAULT_COLOR_TUNNEL_SETTINGS.zoomDurationSec;
  return Math.max(1.5, Math.min(4.5, Number(v.toFixed(1))));
}

export function clampSprayIntensity(v: number): number {
  if (!Number.isFinite(v)) return DEFAULT_COLOR_TUNNEL_SETTINGS.sprayIntensity;
  return Math.max(0.5, Math.min(2.0, Number(v.toFixed(1))));
}

export function pickLegDurationSec(
  settings: Pick<ColorTunnelSettings, 'intervalSec' | 'randomInterval' | 'intervalMinSec' | 'intervalMaxSec'>,
  rng: () => number = Math.random,
): number {
  if (!settings.randomInterval) {
    return clampIntervalSec(settings.intervalSec);
  }
  const { min, max } = clampIntervalRange(settings.intervalMinSec, settings.intervalMaxSec);
  const t = Math.max(0, Math.min(0.9999, rng()));
  return Number((min + (max - min) * t).toFixed(1));
}

export function normalizeHexColor(raw: string): string {
  const cleaned = String(raw ?? '').trim().toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(cleaned)) return cleaned;
  if (/^#[0-9a-f]{3}$/.test(cleaned)) {
    return `#${cleaned[1]}${cleaned[1]}${cleaned[2]}${cleaned[2]}${cleaned[3]}${cleaned[3]}`;
  }
  return '#3b82f6';
}

export function getAllColorOptions(customColors: ReadonlyArray<ColorTunnelOption> = []): ColorTunnelOption[] {
  return [...BUILTIN_COLOR_TUNNEL_PALETTE, ...customColors];
}

export function resolveActiveColorList(
  settings: Pick<ColorTunnelSettings, 'selectedColorIds' | 'customColors'>,
): ColorTunnelOption[] {
  const all = getAllColorOptions(settings.customColors);
  const byId = new Map<string, ColorTunnelOption>();
  for (const c of all) byId.set(c.id, c);

  const picked: ColorTunnelOption[] = [];
  for (const id of settings.selectedColorIds) {
    const found = byId.get(id);
    if (found && !picked.some((p) => p.id === found.id)) {
      picked.push(found);
    }
  }
  if (picked.length > 0) return picked;
  return [BUILTIN_COLOR_TUNNEL_PALETTE[0], BUILTIN_COLOR_TUNNEL_PALETTE[1]];
}

export function formatPaintTunnelDecal(opt: Pick<ColorTunnelOption, 'id' | 'hex' | 'nameEn' | 'nameId'>): string {
  const safe = (s: string) => s.replace(/[|\n\r]/g, ' ').trim();
  return `${COLOR_TUNNEL_DECAL_PREFIX}${normalizeHexColor(opt.hex)}|${safe(opt.nameEn)}|${safe(opt.nameId)}|${safe(opt.id)}`;
}

export function parsePaintTunnelSpec(decalText?: string | null): PaintTunnelSpec | null {
  if (!decalText || !decalText.startsWith(COLOR_TUNNEL_DECAL_PREFIX)) return null;
  const body = decalText.slice(COLOR_TUNNEL_DECAL_PREFIX.length);
  const [rawHex, rawEn, rawId, rawOptId] = body.split('|');
  if (!rawHex) return null;
  const hex = normalizeHexColor(rawHex);
  const nameEn = (rawEn ?? '').trim() || 'Color';
  const nameId = (rawId ?? '').trim() || nameEn;
  const id = (rawOptId ?? '').trim() || nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '_');
  return { id, hex, nameEn, nameId };
}

export function isPaintTunnelObject(obj: Pick<SceneObject, 'assetId' | 'decalText'>): boolean {
  return obj.assetId === 'color_tunnel' && parsePaintTunnelSpec(obj.decalText) !== null;
}

/** Picks the next booth paint color cleanly (sequential cycle or non-repeating random). */
export function pickNextBoothColor(
  palette: ReadonlyArray<ColorTunnelOption>,
  currentIndex: number,
  currentHex: string,
  order: ColorTunnelOrder,
  rng: () => number = Math.random,
): { color: ColorTunnelOption; nextIndex: number } {
  const safe = palette.length > 0 ? palette : [BUILTIN_COLOR_TUNNEL_PALETTE[0], BUILTIN_COLOR_TUNNEL_PALETTE[1]];
  if (safe.length === 1) {
    return { color: safe[0], nextIndex: 0 };
  }
  if (order === 'sequential') {
    const nextIndex = (Math.max(0, currentIndex) + 1) % safe.length;
    return { color: safe[nextIndex], nextIndex };
  }
  const curHex = currentHex.toLowerCase();
  const candidates = safe
    .map((c, idx) => ({ c, idx }))
    .filter(({ c }) => c.hex.toLowerCase() !== curHex);
  const pool = candidates.length > 0 ? candidates : safe.map((c, idx) => ({ c, idx }));
  const pick = pool[Math.floor(Math.max(0, Math.min(0.9999, rng())) * pool.length)];
  return { color: pick.c, nextIndex: pick.idx };
}

function clampCoord(val: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, val));
}

function randRange(min: number, max: number, rng: () => number): number {
  const t = Math.max(0, Math.min(0.9999, rng()));
  return min + (max - min) * t;
}

function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.max(0, Math.min(0.9999, rng())) * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Generates TRULY RANDOM positions across the ENTIRE 2D square map — edges, corners,
 * mid-zones, AND center — with natural minimum separation (no outer-ring bias or
 * staged perimeter circle!).
 */
function generateSpreadBoothPoints(
  count: number,
  safeHalf: number,
  minSpacing: number,
  rng: () => number,
): Array<{ x: number; z: number }> {
  const pts: Array<{ x: number; z: number }> = [];
  if (count <= 0) return pts;

  const limit = safeHalf * 0.90;
  let effectiveMinDist = Math.max(
    46,
    Math.min(minSpacing, (safeHalf * 1.1) / Math.max(1, Math.sqrt(count))),
  );

  for (let idx = 0; idx < count; idx++) {
    let best: { x: number; z: number } | null = null;
    let bestScore = -1;

    for (let attempt = 0; attempt < 48; attempt++) {
      // Pure uniform 2D Cartesian sampling across [-limit, +limit] x [-limit, +limit]
      // so center, mid-field, edges, and corners are all equally likely!
      const candX = randRange(-limit, limit, rng);
      const candZ = randRange(-limit, limit, rng);

      if (pts.length === 0) {
        best = { x: candX, z: candZ };
        break;
      }

      let nearest = Infinity;
      for (const p of pts) {
        const d = Math.hypot(candX - p.x, candZ - p.z);
        if (d < nearest) nearest = d;
      }
      if (nearest >= effectiveMinDist) {
        best = { x: candX, z: candZ };
        break;
      }
      if (nearest > bestScore) {
        bestScore = nearest;
        best = { x: candX, z: candZ };
      }
    }

    if (best) pts.push(best);
    if (pts.length >= 2 && effectiveMinDist > 42) {
      effectiveMinDist *= 0.985;
    }
  }

  return pts;
}

/**
 * Orders booths into an organic free-flowing tour that naturally weaves through
 * center, mid-field, and edges (starts at a random booth, then greedily hops to
 * a nearby unvisited booth — sometimes jumping diagonally across the map!).
 */
function orderBoothsOrganically(
  pts: ReadonlyArray<{ x: number; z: number }>,
  rng: () => number,
): Array<{ x: number; z: number }> {
  if (pts.length <= 2) return [...pts];
  const remaining = pts.map((p) => ({ x: p.x, z: p.z }));
  const startIdx = Math.floor(Math.max(0, Math.min(0.9999, rng())) * remaining.length);
  const ordered: Array<{ x: number; z: number }> = [remaining.splice(startIdx, 1)[0]];

  while (remaining.length > 0) {
    const cur = ordered[ordered.length - 1];
    remaining.sort((a, b) => Math.hypot(a.x - cur.x, a.z - cur.z) - Math.hypot(b.x - cur.x, b.z - cur.z));
    // 65% pick nearest unvisited, 35% pick 2nd-nearest/random so the route cuts naturally across center & edges
    let pickIdx = 0;
    if (remaining.length > 1 && rng() < 0.35) {
      pickIdx = Math.min(remaining.length - 1, 1 + Math.floor(rng() * Math.min(2, remaining.length - 1)));
    }
    ordered.push(remaining.splice(pickIdx, 1)[0]);
  }
  return ordered;
}

/**
 * Computes a booth rotationY so its local -Z forward axis aligns toward the given direction vector.
 * (Remember in Three.js vehicle/booth coords: local forward is -Z = (-sin(ry), -cos(ry)).)
 */
function rotationYFromForward(fx: number, fz: number): number {
  return Math.atan2(-fx, -fz);
}

/**
 * Resamples a closed loop of control points along a silky C1-continuous Catmull-Rom spline,
 * producing evenly spaced points (~targetSpacing meters) so vehicles never snap around corners.
 */
export function smoothClosedWaypointsCatmullRom(
  controlPts: ReadonlyArray<{ x: number; z: number }>,
  sampleY: (x: number, z: number) => number,
  targetSpacing = 4.5,
): Waypoint[] {
  const n = controlPts.length;
  if (n < 3) {
    return controlPts.map((p) => ({ x: p.x, y: sampleY(p.x, p.z), z: p.z }));
  }

  const out: Waypoint[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = controlPts[(i - 1 + n) % n];
    const p1 = controlPts[i];
    const p2 = controlPts[(i + 1) % n];
    const p3 = controlPts[(i + 2) % n];

    const segDist = Math.hypot(p2.x - p1.x, p2.z - p1.z);
    const steps = Math.max(2, Math.min(28, Math.ceil(segDist / Math.max(2, targetSpacing))));

    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      // Uniform Catmull-Rom spline (tension = 0.5)
      const x =
        0.5 *
        (2 * p1.x +
          (-p0.x + p2.x) * t +
          (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 +
          (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const z =
        0.5 *
        (2 * p1.z +
          (-p0.z + p2.z) * t +
          (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 +
          (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);
      out.push({ x, y: sampleY(x, z), z });
    }
  }
  return out;
}

/**
 * Generates a dead-straight corridor passing cleanly through the booth center.
 */
function sampleStraightCorridor(
  t: { x: number; z: number; rotationY: number },
  approachDist: number,
  exitDist: number,
  stepMeters = 4.2,
): Array<{ x: number; z: number }> {
  const fx = -Math.sin(t.rotationY);
  const fz = -Math.cos(t.rotationY);
  const total = approachDist + exitDist;
  const steps = Math.max(4, Math.ceil(total / stepMeters));
  const pts: Array<{ x: number; z: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const dist = -approachDist + (total * i) / steps;
    pts.push({ x: t.x + fx * dist, z: t.z + fz * dist });
  }
  return pts;
}

/** Evaluates a silky smooth cubic Bezier curve from p0->p3 with handles p1, p2. */
function sampleCubicBezier(
  p0: { x: number; z: number },
  p1: { x: number; z: number },
  p2: { x: number; z: number },
  p3: { x: number; z: number },
  targetSpacing = 4.2,
): Array<{ x: number; z: number }> {
  const approxLen =
    Math.hypot(p1.x - p0.x, p1.z - p0.z) +
    Math.hypot(p2.x - p1.x, p2.z - p1.z) +
    Math.hypot(p3.x - p2.x, p3.z - p2.z);
  const steps = Math.max(6, Math.min(48, Math.ceil(approxLen / Math.max(2.5, targetSpacing))));
  const out: Array<{ x: number; z: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    const u2 = u * u;
    const u3 = u2 * u;
    const t2 = t * t;
    const t3 = t2 * t;
    out.push({
      x: u3 * p0.x + 3 * u2 * t * p1.x + 3 * u * t2 * p2.x + t3 * p3.x,
      z: u3 * p0.z + 3 * u2 * t * p1.z + 3 * u * t2 * p2.z + t3 * p3.z,
    });
  }
  return out;
}

/**
 * Builds a WIDE-MAP scenic layout for Color Wash Tunnels:
 * - In `'spread'` mode: scatters colorful wash booths randomly across ALL quadrants of the
 *   entire map (never clustered!), with tangent-matched C1 Bezier/spline travel legs between booths.
 * - In `'single'` mode: places ONE heroic wash booth and generates a wide teardrop/stadium
 *   scenic loop across the entire map lasting `intervalSec` (or random `min–max` sec) per lap
 *   before re-entering dead-straight for the next color!
 */
export function buildColorTunnelLayout(
  settings: ColorTunnelSettings,
  terrainSize: number,
  sampleY: (x: number, z: number) => number,
  rng: () => number = Math.random,
): ColorTunnelLayoutResult {
  if (settings.layoutMode === 'single') {
    const safeHalfSingle = Math.max(52, terrainSize * 0.38);
    const rx = randRange(-safeHalfSingle * 0.45, safeHalfSingle * 0.45, rng);
    const rz = randRange(-safeHalfSingle * 0.45, safeHalfSingle * 0.45, rng);
    return buildSingleBoothLayout(settings, terrainSize, sampleY, rx, rz, rng);
  }

  const baseColors = resolveActiveColorList(settings);
  const colors = settings.order === 'random' ? shuffleInPlace([...baseColors], rng) : baseColors;
  const safeHalf = Math.max(52, terrainSize * 0.40);
  const avgSec = settings.randomInterval
    ? (clampIntervalRange(settings.intervalMinSec, settings.intervalMaxSec).min +
        clampIntervalRange(settings.intervalMinSec, settings.intervalMaxSec).max) * 0.5
    : clampIntervalSec(settings.intervalSec);
  const targetSpacing = Math.max(54, Math.min(safeHalf * 0.95, avgSec * clampTunnelSpeed(settings.speed) * 0.72));

  const rawPoints = generateSpreadBoothPoints(colors.length, safeHalf, targetSpacing, rng);
  const orderedPoints = orderBoothsOrganically(rawPoints, rng);

  const tunnels: ColorTunnelPlacement[] = orderedPoints.map((pt, i) => {
    const prev = orderedPoints[(i - 1 + orderedPoints.length) % orderedPoints.length];
    const next = orderedPoints[(i + 1) % orderedPoints.length];
    let fx = next.x - prev.x;
    let fz = next.z - prev.z;
    if (Math.hypot(fx, fz) < 0.01) {
      fx = 0;
      fz = -1;
    }
    const len = Math.hypot(fx, fz);
    fx /= len;
    fz /= len;
    const ry = rotationYFromForward(fx, fz);
    const colorOpt = colors[i % colors.length];
    return {
      x: pt.x,
      y: sampleY(pt.x, pt.z),
      z: pt.z,
      rotationY: ry,
      colorOpt,
      decalText: formatPaintTunnelDecal(colorOpt),
    };
  });

  const approachDist = 14;
  const exitDist = 13;
  const smoothPts: Array<{ x: number; z: number }> = [];
  const legDurationsSec: number[] = [];

  for (let i = 0; i < tunnels.length; i++) {
    const t = tunnels[i];
    const fx = -Math.sin(t.rotationY);
    const fz = -Math.cos(t.rotationY);

    // Dead-straight booth passage so vehicle glides straight through the arches
    const corridor = sampleStraightCorridor(t, approachDist, exitDist, 4.2);
    smoothPts.push(...corridor);

    // Exact tangent-matched C1 Bezier connector to the NEXT booth (zero kinks, zero reversals!)
    const nextT = tunnels[(i + 1) % tunnels.length];
    const nfx = -Math.sin(nextT.rotationY);
    const nfz = -Math.cos(nextT.rotationY);
    const exitPt = corridor[corridor.length - 1];
    const nextApproach = {
      x: clampCoord(nextT.x - nfx * approachDist, safeHalf * 0.96),
      z: clampCoord(nextT.z - nfz * approachDist, safeHalf * 0.96),
    };

    const legSec = pickLegDurationSec(settings, rng);
    legDurationsSec.push(legSec);
    const straightDist = Math.hypot(nextApproach.x - exitPt.x, nextApproach.z - exitPt.z);
    // Keep Bezier handles proportional so cross-map & center hops curve silky-smooth with zero kinks
    const handleLen = Math.min(safeHalf * 0.34, Math.max(14, straightDist * 0.30));

    const ctrl1 = {
      x: exitPt.x + fx * handleLen,
      z: exitPt.z + fz * handleLen,
    };
    const ctrl2 = {
      x: nextApproach.x - nfx * handleLen,
      z: nextApproach.z - nfz * handleLen,
    };
    const curvePts = sampleCubicBezier(exitPt, ctrl1, ctrl2, nextApproach, 4.2);
    if (curvePts.length > 2) {
      smoothPts.push(...curvePts.slice(1, curvePts.length - 1));
    }
  }

  const waypoints: Waypoint[] = smoothPts.map((p) => ({
    x: p.x,
    y: sampleY(p.x, p.z),
    z: p.z,
  }));

  const first = tunnels[0];
  const ffx = -Math.sin(first.rotationY);
  const ffz = -Math.cos(first.rotationY);
  const startX = clampCoord(first.x - ffx * approachDist, safeHalf * 0.96);
  const startZ = clampCoord(first.z - ffz * approachDist, safeHalf * 0.96);

  return {
    layoutMode: 'spread',
    booth: first,
    tunnels,
    waypoints,
    startPos: {
      x: startX,
      y: sampleY(startX, startZ),
      z: startZ,
      rotationY: first.rotationY,
    },
    legDurationsSec,
    spreadRadius: Math.round(safeHalf),
  };
}

/**
 * Builds ONE hero Paint Wash Booth at (centerX, centerZ) facing -Z,
 * plus a silky wide race-track style scenic loop across the entire map with zero U-turns!
 * Leaves dead-straight toward -Z (NORTH), sweeps wide EAST -> FAR SOUTH, and curves
 * seamlessly straight back into the booth from +Z (SOUTH) heading NORTH!
 */
export function buildSingleBoothLayout(
  settings: ColorTunnelSettings,
  terrainSize: number,
  sampleY: (x: number, z: number) => number,
  centerX = 0,
  centerZ = 0,
  rng: () => number = Math.random,
): ColorTunnelLayoutResult {
  const colors = resolveActiveColorList(settings);
  const firstColor =
    settings.order === 'random'
      ? colors[Math.floor(Math.max(0, Math.min(0.9999, rng())) * colors.length)]
      : colors[0];

  const safeHalf = Math.max(52, terrainSize * 0.39);
  const legSec = pickLegDurationSec(settings, rng);
  const targetPerimeter = Math.max(180, legSec * clampTunnelSpeed(settings.speed));
  const minRoamingR = Math.min(safeHalf * 0.62, 58);
  const radius = Math.max(minRoamingR, Math.min(safeHalf * 0.88, targetPerimeter / (Math.PI * 1.65)));

  const boothY = sampleY(centerX, centerZ);
  const booth: ColorTunnelPlacement = {
    x: centerX,
    y: boothY,
    z: centerZ,
    rotationY: 0,
    colorOpt: firstColor,
    decalText: formatPaintTunnelDecal(firstColor),
  };

  const approachDist = 15;
  const exitDist = 14;
  const corridor = sampleStraightCorridor(booth, approachDist, exitDist, 4.2);

  // Smooth C1 racetrack oval loop offset to the right (or random side!) so it exits -Z
  // straight forward, sweeps wide across the map, and returns dead-straight from +Z!
  const side = rng() < 0.5 ? 1 : -1;
  const loopWidth = Math.min(safeHalf * 1.15, Math.max(58, radius * 1.32)) * side;
  const northReach = Math.min(safeHalf * 0.78, Math.max(46, radius * 0.78));
  const southReach = Math.min(safeHalf * 0.78, Math.max(48, radius * 0.82));

  const exitPt = corridor[corridor.length - 1];
  const enterPt = corridor[0];
  const farSidePt = {
    x: clampCoord(centerX + loopWidth, safeHalf * 0.94),
    z: centerZ,
  };

  // First half: exit straight NORTH -> wide sweeping arc around NORTH-EAST corner -> heading SOUTH at farSidePt
  const arc1 = sampleCubicBezier(
    exitPt,
    { x: exitPt.x, z: clampCoord(exitPt.z - northReach * 0.85, safeHalf * 0.95) },
    { x: farSidePt.x, z: clampCoord(-northReach, safeHalf * 0.95) },
    farSidePt,
    4.2,
  );
  // Second half: continue heading SOUTH at farSidePt -> wide sweeping arc around SOUTH-EAST corner -> straight NORTH into enterPt
  const arc2 = sampleCubicBezier(
    farSidePt,
    { x: farSidePt.x, z: clampCoord(southReach, safeHalf * 0.95) },
    { x: enterPt.x, z: clampCoord(enterPt.z + southReach * 0.85, safeHalf * 0.95) },
    enterPt,
    4.2,
  );

  const combinedPts = [
    ...corridor,
    ...arc1.slice(1, arc1.length - 1),
    farSidePt,
    ...arc2.slice(1, arc2.length - 1),
  ];

  const waypoints: Waypoint[] = combinedPts.map((p) => ({
    x: p.x,
    y: sampleY(p.x, p.z),
    z: p.z,
  }));

  const startX = centerX;
  const startZ = centerZ + approachDist;

  return {
    layoutMode: 'single',
    booth,
    tunnels: [booth],
    waypoints,
    startPos: {
      x: startX,
      y: sampleY(startX, startZ),
      z: startZ,
      rotationY: 0,
    },
    legDurationsSec: [legSec],
    spreadRadius: Math.round(radius),
  };
}

/** Projects a world-space point into a tunnel's local coordinate frame (local -Z is forward). */
export function computeTunnelSprayProgress(
  actorX: number,
  actorZ: number,
  tunnelX: number,
  tunnelZ: number,
  tunnelRotY: number,
  halfWidth = 4.3,
  halfLength = 5.2,
): TunnelPassComputation {
  const dx = actorX - tunnelX;
  const dz = actorZ - tunnelZ;
  const cos = Math.cos(-tunnelRotY);
  const sin = Math.sin(-tunnelRotY);
  const localX = dx * cos + dz * sin;
  const localZ = -dx * sin + dz * cos;
  const inside = Math.abs(localX) <= halfWidth && Math.abs(localZ) <= halfLength;
  const depthProgress = Math.max(0, Math.min(1, (halfLength - localZ) / (halfLength * 2)));
  return { localX, localZ, inside, depthProgress };
}

export function buildColorExitPhrase(
  spec: Pick<PaintTunnelSpec, 'nameEn' | 'nameId'>,
  lang: ColorTunnelVoiceLang,
  phraseStyle: ColorTunnelPhraseStyle,
  vehicleNameEn?: string,
  vehicleNameId?: string,
): string {
  const vEn = (vehicleNameEn ?? 'Car').trim();
  const vId = (vehicleNameId ?? 'Mobil').trim();
  if (phraseStyle === 'color_vehicle') {
    if (lang === 'id') return `${vId} ${spec.nameId}!`;
    if (lang === 'both') return `${spec.nameEn} ${vEn}! ${vId} ${spec.nameId}!`;
    return `${spec.nameEn} ${vEn}!`;
  }
  if (lang === 'id') return `${spec.nameId}!`;
  if (lang === 'both') return `${spec.nameEn}! ${spec.nameId}!`;
  return `${spec.nameEn}!`;
}

export function buildColorTunnelBadgeLabel(
  spec: Pick<PaintTunnelSpec, 'nameEn' | 'nameId'>,
  lang: ColorTunnelVoiceLang,
): string {
  if (lang === 'id') return spec.nameId.toUpperCase();
  if (lang === 'both') return `${spec.nameEn.toUpperCase()} · ${spec.nameId.toUpperCase()}`;
  return spec.nameEn.toUpperCase();
}

export function isPointNearCorridor(
  px: number,
  pz: number,
  waypoints: ReadonlyArray<Waypoint>,
  clearance = 9,
): boolean {
  const c2 = clearance * clearance;
  for (let i = 0; i < waypoints.length; i++) {
    const dx = px - waypoints[i].x;
    const dz = pz - waypoints[i].z;
    if (dx * dx + dz * dz < c2) return true;
    const next = waypoints[(i + 1) % waypoints.length];
    if (!next || i === waypoints.length - 1) continue;
    const vx = next.x - waypoints[i].x;
    const vz = next.z - waypoints[i].z;
    const len2 = vx * vx + vz * vz;
    if (len2 > 0.001) {
      const t = Math.max(0, Math.min(1, ((px - waypoints[i].x) * vx + (pz - waypoints[i].z) * vz) / len2));
      const projX = waypoints[i].x + vx * t;
      const projZ = waypoints[i].z + vz * t;
      const pdx = px - projX;
      const pdz = pz - projZ;
      if (pdx * pdx + pdz * pdz < c2) return true;
    }
  }
  return false;
}

export function pickSafeColorTunnelMap(
  allPresetIds: ReadonlyArray<MapPresetId>,
  excludeId?: MapPresetId,
): MapPresetId {
  const excluded = new Set(['laut', 'udara']);
  const candidates = allPresetIds.filter((id) => !excluded.has(id));
  const pool =
    candidates.length > 1 && excludeId ? candidates.filter((id) => id !== excludeId) : candidates;
  return pool[Math.floor(Math.random() * pool.length)] ?? allPresetIds[0];
}

export function loadColorTunnelSettings(): ColorTunnelSettings {
  try {
    const raw = localStorage.getItem(COLOR_TUNNEL_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_COLOR_TUNNEL_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<ColorTunnelSettings>;
    const customColors: ColorTunnelOption[] = Array.isArray(parsed.customColors)
      ? parsed.customColors
          .filter((c): c is ColorTunnelOption => Boolean(c && typeof c.id === 'string' && typeof c.hex === 'string'))
          .map((c) => ({
            id: c.id,
            hex: normalizeHexColor(c.hex),
            nameEn: String(c.nameEn || 'Custom').trim().slice(0, 24),
            nameId: String(c.nameId || c.nameEn || 'Kustom').trim().slice(0, 24),
            isCustom: true,
          }))
      : [];
    const selectedColorIds =
      Array.isArray(parsed.selectedColorIds) && parsed.selectedColorIds.length > 0
        ? parsed.selectedColorIds.filter((id): id is string => typeof id === 'string')
        : [...DEFAULT_COLOR_TUNNEL_SETTINGS.selectedColorIds];
    const range = clampIntervalRange(
      Number(parsed.intervalMinSec ?? DEFAULT_COLOR_TUNNEL_SETTINGS.intervalMinSec),
      Number(parsed.intervalMaxSec ?? DEFAULT_COLOR_TUNNEL_SETTINGS.intervalMaxSec),
    );

    return {
      active: false,
      vehicleAssetId:
        typeof parsed.vehicleAssetId === 'string' && parsed.vehicleAssetId.trim()
          ? parsed.vehicleAssetId
          : DEFAULT_COLOR_TUNNEL_SETTINGS.vehicleAssetId,
      selectedColorIds,
      customColors,
      layoutMode: parsed.layoutMode === 'single' ? 'single' : 'spread',
      speed: clampTunnelSpeed(Number(parsed.speed ?? DEFAULT_COLOR_TUNNEL_SETTINGS.speed)),
      intervalSec: clampIntervalSec(Number(parsed.intervalSec ?? DEFAULT_COLOR_TUNNEL_SETTINGS.intervalSec)),
      randomInterval: parsed.randomInterval !== false,
      intervalMinSec: range.min,
      intervalMaxSec: range.max,
      washDurationSec: clampWashDurationSec(
        Number(parsed.washDurationSec ?? DEFAULT_COLOR_TUNNEL_SETTINGS.washDurationSec),
      ),
      zoomDurationSec: clampZoomDurationSec(
        Number(parsed.zoomDurationSec ?? DEFAULT_COLOR_TUNNEL_SETTINGS.zoomDurationSec),
      ),
      order: parsed.order === 'random' ? 'random' : 'sequential',
      voiceLang: parsed.voiceLang === 'id' || parsed.voiceLang === 'both' ? parsed.voiceLang : 'en',
      phraseStyle: parsed.phraseStyle === 'color_vehicle' ? 'color_vehicle' : 'color',
      sprayIntensity: clampSprayIntensity(
        Number(parsed.sprayIntensity ?? DEFAULT_COLOR_TUNNEL_SETTINGS.sprayIntensity),
      ),
      loop: parsed.loop !== false,
      preferTts: Boolean(parsed.preferTts),
      cleanCorridor: parsed.cleanCorridor !== false,
    };
  } catch {
    return { ...DEFAULT_COLOR_TUNNEL_SETTINGS };
  }
}

export function saveColorTunnelSettings(settings: ColorTunnelSettings): void {
  try {
    localStorage.setItem(
      COLOR_TUNNEL_STORAGE_KEY,
      JSON.stringify({ ...settings, active: false }),
    );
  } catch {
    // ignore storage errors
  }
}
