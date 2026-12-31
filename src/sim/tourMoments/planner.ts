import type { EpisodeLang } from '../eduAutoDirector.ts';
import type { Waypoint } from '../types.ts';
import {
  BRIDGE_PLANK_COUNT,
  type TourKind,
  type TourMomentKind,
  type TourMomentSpec,
  type TourMomentsPlan,
  type TourPatternToken,
} from './defs.ts';

const COLOR_TOKENS: readonly TourPatternToken[] = [
  { id: 'red', labelId: 'Merah', labelEn: 'Red', colorHex: '#ef4444', shape: 'cube' },
  { id: 'blue', labelId: 'Biru', labelEn: 'Blue', colorHex: '#3b82f6', shape: 'sphere' },
  { id: 'yellow', labelId: 'Kuning', labelEn: 'Yellow', colorHex: '#facc15', shape: 'star' },
  { id: 'green', labelId: 'Hijau', labelEn: 'Green', colorHex: '#22c55e', shape: 'cone' },
];

const SHAPE_TOKENS: readonly TourPatternToken[] = [
  { id: 'sphere', labelId: 'Bola', labelEn: 'Sphere', colorHex: '#38bdf8', shape: 'sphere' },
  { id: 'cube', labelId: 'Kubus', labelEn: 'Cube', colorHex: '#f97316', shape: 'cube' },
  { id: 'star', labelId: 'Bintang', labelEn: 'Star', colorHex: '#facc15', shape: 'star' },
  { id: 'cone', labelId: 'Kerucut', labelEn: 'Cone', colorHex: '#ec4899', shape: 'cone' },
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildPatternPayload(kind: TourKind, rng: () => number) {
  const pool = kind === 'shapes' ? SHAPE_TOKENS : COLOR_TOKENS;
  const iA = Math.floor(rng() * pool.length);
  let iB = Math.floor(rng() * pool.length);
  if (iB === iA) iB = (iA + 1) % pool.length;
  const iC = (iB + 1 + (iA === (iB + 1) % pool.length ? 1 : 0)) % pool.length;
  const A = pool[iA];
  const B = pool[iB];
  const C = pool[iC];
  const rule: 'ABAB' | 'AABB' = rng() < 0.65 ? 'ABAB' : 'AABB';
  const sequence = rule === 'ABAB' ? [A, B, A] : [A, A, B];
  const answer = B;
  const wrong = rule === 'ABAB' ? A : C;
  return {
    rule,
    sequence,
    answer,
    wrong,
    promptId: `Lanjutkan pola: ${sequence.map((t) => t.labelId).join(', ')}, apa selanjutnya?`,
    promptEn: `Finish the pattern: ${sequence.map((t) => t.labelEn).join(', ')}, what comes next?`,
    doneId: `Hebat! Jawabannya ${answer.labelId}!`,
    doneEn: `Awesome! The answer is ${answer.labelEn}!`,
  };
}

interface SegInfo { index: number; ax: number; az: number; bx: number; bz: number; len: number; startDist: number; rotY: number; }

function measureSegments(waypoints: readonly Waypoint[]): { segs: SegInfo[]; totalDist: number } {
  const segs: SegInfo[] = [];
  let totalDist = 0;
  for (let i = 0; i < waypoints.length - 1; i++) {
    const a = waypoints[i], b = waypoints[i + 1];
    const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
    segs.push({ index: i, ax: a.x, az: a.z, bx: b.x, bz: b.z, len, startDist: totalDist, rotY: Math.atan2(-dx, -dz) });
    totalDist += len;
  }
  return { segs, totalDist };
}

function pickSegmentForRatio(
  segs: readonly SegInfo[],
  targetRatio: number,
  totalDist: number,
  usedIndices: ReadonlySet<number>,
): { seg: SegInfo; t: number } | null {
  if (segs.length === 0) return null;
  const minUsableLen = 14;
  const targetDist = totalDist * targetRatio;
  const candidates = segs
    .filter((s) => !usedIndices.has(s.index) && s.len >= minUsableLen)
    .map((s) => ({ s, diff: Math.abs(s.startDist + s.len * 0.5 - targetDist) }))
    .sort((a, b) => a.diff - b.diff);
  if (candidates.length > 0) return { seg: candidates[0].s, t: 0.5 };

  // Fallback for very short custom tours: share longest segment at staggered positions
  const longest = [...segs].sort((a, b) => b.len - a.len)[0];
  if (!longest || longest.len < 6) return null;
  const t = Math.max(0.22, Math.min(0.78, targetRatio));
  return { seg: longest, t };
}

function createMomentSpec(
  kind: TourMomentKind,
  tourKind: TourKind,
  seg: SegInfo,
  t: number,
  rng: () => number,
): TourMomentSpec {
  const x = seg.ax + (seg.bx - seg.ax) * t;
  const z = seg.az + (seg.bz - seg.az) * t;
  const distAlongTour = seg.startDist + seg.len * t;
  const safeHalf = Math.max(4, Math.min(8, seg.len * 0.24));

  if (kind === 'car_wash') {
    return {
      id: `tm_wash_${seg.index}`,
      kind,
      segmentIndex: seg.index,
      x,
      z,
      rotY: seg.rotY,
      distAlongTour,
      segmentLength: seg.len,
      triggerRadiusM: safeHalf,
      approachRadiusM: Math.max(safeHalf + 4, 11),
      titleId: 'CUCI MOBIL',
      titleEn: 'CAR WASH',
      promptId: 'Cuci mobil dulu biar bersih dan kinclong!',
      promptEn: 'Car wash time! So bubbly and clean!',
      doneId: 'Mobil bersih mengkilap! Lanjut yuk!',
      doneEn: 'Sparkling clean! Let us roll!',
    };
  }

  if (kind === 'bridge_count') {
    return {
      id: `tm_bridge_${seg.index}`,
      kind,
      segmentIndex: seg.index,
      x,
      z,
      rotY: seg.rotY,
      distAlongTour,
      segmentLength: seg.len,
      triggerRadiusM: Math.max(5.5, Math.min(9, seg.len * 0.28)),
      approachRadiusM: Math.max(10, Math.min(18, seg.len * 0.42)),
      titleId: 'BANGUN JEMBATAN',
      titleEn: 'BUILD THE BRIDGE',
      promptId: `Ayo hitung dan bangun ${BRIDGE_PLANK_COUNT} papan jembatan!`,
      promptEn: `Let us count and build ${BRIDGE_PLANK_COUNT} bridge planks!`,
      doneId: 'Jembatan siap! Ayo menyeberang!',
      doneEn: 'Bridge ready! Let us cross!',
      plankCount: BRIDGE_PLANK_COUNT,
    };
  }

  const pat = buildPatternPayload(tourKind, rng);
  return {
    id: `tm_pattern_${seg.index}`,
    kind,
    segmentIndex: seg.index,
    x,
    z,
    rotY: seg.rotY,
    distAlongTour,
    segmentLength: seg.len,
    triggerRadiusM: safeHalf,
    approachRadiusM: Math.max(12, Math.min(24, seg.len * 0.48)),
    titleId: `SUSUN POLA (${pat.rule})`,
    titleEn: `PATTERN TRAIN (${pat.rule})`,
    promptId: pat.promptId,
    promptEn: pat.promptEn,
    doneId: pat.doneId,
    doneEn: pat.doneEn,
    patternRule: pat.rule,
    patternSequence: pat.sequence,
    patternAnswer: pat.answer,
    patternWrong: pat.wrong,
  };
}

/**
 * Integrates Car Wash, Count & Build Bridge, and Pattern Train seamlessly ON actual
 * driving segments of an Auto A–Z or Shape Tour route.
 */
export function buildTourMomentsPlan(input: {
  kind: TourKind;
  lang: EpisodeLang;
  runnerId: string;
  waypoints: readonly Waypoint[];
  customAzInput?: string;
  customWords?: string[];
  seed?: number;
  seq?: number;
}): TourMomentsPlan {
  const seed = input.seed ?? 2026;
  const rng = mulberry32(seed);
  const { segs, totalDist } = measureSegments(input.waypoints);
  const usedIndices = new Set<number>();
  const moments: TourMomentSpec[] = [];

  const schedule: Array<{ kind: TourMomentKind; ratio: number }> = [
    { kind: 'car_wash', ratio: 0.24 },
    { kind: 'bridge_count', ratio: 0.52 },
    { kind: 'pattern_train', ratio: 0.78 },
  ];

  for (const item of schedule) {
    const picked = pickSegmentForRatio(segs, item.ratio, totalDist, usedIndices);
    if (!picked) continue;
    usedIndices.add(picked.seg.index);
    moments.push(createMomentSpec(item.kind, input.kind, picked.seg, picked.t, rng));
  }

  moments.sort((a, b) => a.distAlongTour - b.distAlongTour);

  return {
    kind: input.kind,
    lang: input.lang,
    runnerId: input.runnerId,
    customAzInput: input.customAzInput,
    customWords: input.customWords,
    totalTourDist: totalDist,
    moments,
    seed,
    seq: input.seq ?? 1,
  };
}
