import type { DominoBlockSpec, DominoFinalePiece, DominoPattern, DominoPlan } from './types.ts';

export const DOMINO_COUNTDOWN_SEC = 2.4;

export const DOMINO_HERO_CHOICES: ReadonlyArray<{ assetId: string; label: string }> = [
  { assetId: 'supercar_svj', label: 'Aventador SVJ' },
  { assetId: 'monster_truck', label: 'Monster Truck' },
  { assetId: 'pickup_raptor', label: 'Raptor 4x4' },
  { assetId: 'suv_g63', label: 'SUV G63' },
  { assetId: 'tank_abrams', label: 'Tank Abrams' },
  { assetId: 'tank_mini', label: 'Mini Tank' },
  { assetId: 'dump_truck', label: 'Dump Truck' },
  { assetId: 'city_bus', label: 'City Bus' },
];

export const DOMINO_PATTERNS: ReadonlyArray<{ id: DominoPattern; labelId: string; labelEn: string }> = [
  { id: 'curve_s', labelId: 'Kurva S', labelEn: 'S-Curve' },
  { id: 'spiral', labelId: 'Spiral', labelEn: 'Spiral' },
  { id: 'zigzag', labelId: 'Zig-Zag', labelEn: 'Zig-Zag' },
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hslToHex(h: number, s: number, l: number): string {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) { r = c; g = x; }
  else if (h < 120) { r = x; g = c; }
  else if (h < 180) { g = c; b = x; }
  else if (h < 240) { g = x; b = c; }
  else if (h < 300) { r = x; b = c; }
  else { r = c; b = x; }
  const toHex = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function sampleRawCurve(pattern: DominoPattern, u: number): { x: number; z: number } {
  if (pattern === 'spiral') {
    const theta = u * Math.PI * 3.1;
    const radius = 25 - u * 19.5;
    return { x: Math.cos(theta) * radius, z: Math.sin(theta) * radius };
  }
  if (pattern === 'zigzag') {
    const lanes = 4;
    const seg = u * lanes;
    const laneIdx = Math.min(lanes - 1, Math.floor(seg));
    const local = seg - laneIdx;
    const zBase = -26 + laneIdx * 14 + local * 2.2;
    const dir = laneIdx % 2 === 0 ? 1 : -1;
    const x = dir * (-18 + local * 36);
    const smoothTurn = local > 0.85 ? Math.sin(((local - 0.85) / 0.15) * Math.PI * 0.5) * 8 : 0;
    return { x, z: zBase + smoothTurn };
  }
  // curve_s (default)
  const z = -34 + u * 68;
  const x = Math.sin(u * Math.PI * 2.4) * 16.5;
  return { x, z };
}

function buildEvenPoints(pattern: DominoPattern, count: number): Array<{ x: number; z: number; yawRad: number }> {
  const samples = 500;
  const raw: Array<{ x: number; z: number; s: number }> = [];
  let total = 0;
  for (let i = 0; i <= samples; i++) {
    const p = sampleRawCurve(pattern, i / samples);
    if (i > 0) {
      total += Math.hypot(p.x - raw[i - 1].x, p.z - raw[i - 1].z);
    }
    raw.push({ x: p.x, z: p.z, s: total });
  }
  const pts: Array<{ x: number; z: number; yawRad: number }> = [];
  let cursor = 0;
  for (let i = 0; i < count; i++) {
    const targetS = (i / Math.max(1, count - 1)) * total;
    while (cursor < raw.length - 2 && raw[cursor + 1].s < targetS) cursor++;
    const a = raw[cursor];
    const b = raw[cursor + 1];
    const span = Math.max(1e-5, b.s - a.s);
    const f = Math.max(0, Math.min(1, (targetS - a.s) / span));
    pts.push({ x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, yawRad: 0 });
  }
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[Math.max(0, i - 1)];
    const next = pts[Math.min(pts.length - 1, i + 1)];
    pts[i].yawRad = Math.atan2(next.x - prev.x, next.z - prev.z);
  }
  return pts;
}

export function buildDominoPlan(opts: {
  seed?: number;
  mapId?: string;
  lang?: 'id' | 'en';
  pattern?: DominoPattern | 'random';
  heroAssetId?: string | 'random';
  dominoCount?: number;
}): DominoPlan {
  const seed = (opts.seed ?? 2026) | 0;
  const rng = mulberry32(seed);
  const lang = opts.lang ?? 'id';
  const pattern: DominoPattern =
    opts.pattern && opts.pattern !== 'random'
      ? opts.pattern
      : DOMINO_PATTERNS[Math.floor(rng() * DOMINO_PATTERNS.length)].id;
  const heroPick =
    opts.heroAssetId && opts.heroAssetId !== 'random'
      ? DOMINO_HERO_CHOICES.find((h) => h.assetId === opts.heroAssetId) ?? DOMINO_HERO_CHOICES[0]
      : DOMINO_HERO_CHOICES[Math.floor(rng() * DOMINO_HERO_CHOICES.length)];
  const dominoCount = Math.max(36, Math.min(84, Math.round(opts.dominoCount ?? 64)));
  const pts = buildEvenPoints(pattern, dominoCount);

  const stepIntervalSec = 0.088;
  const blocks: DominoBlockSpec[] = pts.map((pt, i) => ({
    index: i,
    x: pt.x,
    z: pt.z,
    yawRad: pt.yawRad,
    colorHex: hslToHex((i / dominoCount) * 320, 0.9, 0.56),
    height: 3.1,
    width: 1.55,
    thickness: 0.44,
    triggerTimeSec: i * stepIntervalSec,
  }));

  const first = pts[0];
  const last = pts[pts.length - 1];
  const dirX = Math.sin(first.yawRad);
  const dirZ = Math.cos(first.yawRad);
  const startX = first.x - dirX * 13.5;
  const startZ = first.z - dirZ * 13.5;

  const fx = last.x + Math.sin(last.yawRad) * 4.2;
  const fz = last.z + Math.cos(last.yawRad) * 4.2;
  const kinds: Array<'barrel_pack' | 'crate' | 'shape_block'> = ['barrel_pack', 'crate', 'shape_block'];
  const finalePieces: DominoFinalePiece[] = [];
  let pIdx = 0;
  for (let row = 0; row < 3; row++) {
    const n = 3 - row;
    for (let col = 0; col < n; col++) {
      const off = (col - (n - 1) * 0.5) * 1.45;
      const px = fx + Math.cos(last.yawRad) * off;
      const pz = fz - Math.sin(last.yawRad) * off;
      finalePieces.push({
        index: pIdx,
        kind: kinds[(row + col) % kinds.length],
        homeX: px,
        homeY: 0.68 + row * 1.32,
        homeZ: pz,
        colorHex: hslToHex(((pIdx * 47) % 360), 0.92, 0.56),
      });
      pIdx += 1;
    }
  }

  return {
    seed,
    mapId: opts.mapId ?? 'mega_ramp',
    lang,
    pattern,
    heroAssetId: heroPick.assetId,
    heroLabel: heroPick.label,
    dominoCount,
    arenaWidth: pattern === 'spiral' ? 66 : 56,
    arenaLength: pattern === 'curve_s' ? 88 : 74,
    blocks,
    finaleCenterX: fx,
    finaleCenterZ: fz,
    finalePieces,
    startX,
    startZ,
    startYawRad: first.yawRad,
    hitTimeSec: 0.95,
    cascadeEndSec: blocks[blocks.length - 1].triggerTimeSec + 0.35,
  };
}
