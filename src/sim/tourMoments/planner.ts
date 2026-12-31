import type { EpisodeLang } from '../eduAutoDirector.ts';
import type { Waypoint } from '../types.ts';
import {
  BRIDGE_PLANK_COUNT,
  type TourKind,
  type TourLetterCheckpoint,
  type TourMomentKind,
  type TourMomentSpec,
  type TourMomentsPlan,
  type TourPatternToken,
  type TourWordRouteInfo,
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

function measureSegments(waypoints: readonly Waypoint[], loopClosed: boolean): { segs: SegInfo[]; totalDist: number } {
  const segs: SegInfo[] = [];
  let totalDist = 0;
  const count = loopClosed && waypoints.length > 1 ? waypoints.length : Math.max(0, waypoints.length - 1);
  for (let i = 0; i < count; i++) {
    const a = waypoints[i];
    const b = waypoints[(i + 1) % waypoints.length];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.max(0.01, Math.hypot(dx, dz));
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
  const targetDist = totalDist * targetRatio;
  const candidates = segs
    .filter((s) => !usedIndices.has(s.index) && s.len >= 14)
    .map((s) => ({ s, diff: Math.abs(s.startDist + s.len * 0.5 - targetDist) }))
    .sort((a, b) => a.diff - b.diff);
  if (candidates.length > 0) return { seg: candidates[0].s, t: 0.5 };
  const longest = [...segs].sort((a, b) => b.len - a.len)[0];
  if (!longest || longest.len < 6) return null;
  return { seg: longest, t: Math.max(0.22, Math.min(0.78, targetRatio)) };
}

function createMomentSpec(
  idSuffix: string,
  kind: TourMomentKind,
  tourKind: TourKind,
  seg: SegInfo,
  t: number,
  rng: () => number,
  wordMeta?: { word: string; wordIndex: number; wordTotal: number },
): TourMomentSpec {
  const x = seg.ax + (seg.bx - seg.ax) * t;
  const z = seg.az + (seg.bz - seg.az) * t;
  const distAlongTour = seg.startDist + seg.len * t;
  const safeHalf = Math.max(4, Math.min(7.5, seg.len * 0.18));
  const base = { segmentIndex: seg.index, x, z, rotY: seg.rotY, distAlongTour, segmentLength: seg.len };

  if (kind === 'word_complete' && wordMeta) {
    return {
      ...base, id: `tm_word_${idSuffix}`, kind, triggerRadiusM: 6, approachRadiusM: 9,
      titleId: `KATA SELESAI! (${wordMeta.wordIndex + 1}/${wordMeta.wordTotal})`,
      titleEn: `WORD COMPLETE! (${wordMeta.wordIndex + 1}/${wordMeta.wordTotal})`,
      promptId: `Hebat! Ini kata ${wordMeta.word}!`, promptEn: `Awesome! That spells ${wordMeta.word}!`,
      doneId: wordMeta.word, doneEn: wordMeta.word,
      wordLabel: wordMeta.word, wordIndex: wordMeta.wordIndex, wordTotal: wordMeta.wordTotal,
    };
  }

  if (kind === 'car_wash') {
    return {
      ...base, id: `tm_wash_${idSuffix}`, kind,
      triggerRadiusM: safeHalf, approachRadiusM: Math.max(safeHalf + 3, 9.5),
      titleId: 'CUCI MOBIL', titleEn: 'CAR WASH',
      promptId: 'Cuci mobil dulu biar bersih dan kinclong!', promptEn: 'Car wash time! So bubbly and clean!',
      doneId: 'Mobil bersih mengkilap! Lanjut yuk!', doneEn: 'Sparkling clean! Let us roll!',
    };
  }

  if (kind === 'bridge_count') {
    return {
      ...base, id: `tm_bridge_${idSuffix}`, kind,
      triggerRadiusM: Math.max(5.5, Math.min(8.5, seg.len * 0.22)),
      approachRadiusM: Math.max(8, Math.min(13, seg.len * 0.28)),
      titleId: 'BANGUN JEMBATAN', titleEn: 'BUILD THE BRIDGE',
      promptId: `Ayo hitung dan bangun ${BRIDGE_PLANK_COUNT} papan jembatan!`,
      promptEn: `Let us count and build ${BRIDGE_PLANK_COUNT} bridge planks!`,
      doneId: 'Jembatan siap! Ayo menyeberang!', doneEn: 'Bridge ready! Let us cross!',
      plankCount: BRIDGE_PLANK_COUNT,
    };
  }

  const pat = buildPatternPayload(tourKind, rng);
  return {
    ...base, id: `tm_pattern_${idSuffix}`, kind,
    triggerRadiusM: safeHalf, approachRadiusM: Math.max(10, Math.min(18, seg.len * 0.34)),
    titleId: `SUSUN POLA (${pat.rule})`, titleEn: `PATTERN TRAIN (${pat.rule})`,
    promptId: pat.promptId, promptEn: pat.promptEn, doneId: pat.doneId, doneEn: pat.doneEn,
    patternRule: pat.rule, patternSequence: pat.sequence, patternAnswer: pat.answer, patternWrong: pat.wrong,
  };
}

/**
 * Integrates Word Complete subtitles, Car Wash, Count & Build Bridge, and Pattern Train
 * directly on Auto A–Z (full & multi-word custom) and Shape Tour route segments.
 */
export function buildTourMomentsPlan(input: {
  kind: TourKind;
  lang: EpisodeLang;
  runnerId: string;
  waypoints: readonly Waypoint[];
  customAzInput?: string;
  customWords?: string[];
  wordRoutes?: TourWordRouteInfo[];
  letterWaypoints?: Array<{ waypointIndex: number; letter: string; wordLabel?: string; wordIndex?: number; colorHex?: string }>;
  triggerEveryNObjects?: number;
  loopClosed?: boolean;
  seed?: number;
  seq?: number;
}): TourMomentsPlan {
  const seed = input.seed ?? 2026;
  const rng = mulberry32(seed);
  const loopClosed = input.loopClosed ?? true;
  const { segs, totalDist } = measureSegments(input.waypoints, loopClosed);
  const moments: TourMomentSpec[] = [];
  const defaultEveryN = input.kind === 'az' ? 4 : 3;
  const everyN = input.wordRoutes?.length ? undefined : Math.max(2, Math.min(8, Math.round(input.triggerEveryNObjects ?? defaultEveryN)));

  if (input.wordRoutes && input.wordRoutes.length > 0) {
    for (const wr of input.wordRoutes) {
      const seg = segs[wr.interludeSegmentIndex];
      if (!seg) continue;
      const ratios = wr.interludeKinds.length >= 4 ? [0.06, 0.30, 0.58, 0.86] : [0.07, 0.42, 0.78];
      wr.interludeKinds.forEach((kind, kIdx) => {
        const t = ratios[Math.min(kIdx, ratios.length - 1)];
        moments.push(createMomentSpec(`${wr.wordIndex}_${kIdx}`, kind, input.kind, seg, t, rng, {
          word: wr.word, wordIndex: wr.wordIndex, wordTotal: wr.wordTotal,
        }));
      });
    }
  } else {
    const cycle: TourMomentKind[] = ['car_wash', 'bridge_count', 'pattern_train'];
    const step = everyN ?? defaultEveryN;
    const usedIndices = new Set<number>();
    let cycleIdx = 0;
    for (let wpIdx = step - 1; wpIdx < input.waypoints.length - 1; wpIdx += step) {
      const seg = segs[wpIdx];
      if (!seg || seg.len < 10) continue;
      usedIndices.add(seg.index);
      moments.push(createMomentSpec(`n${wpIdx}_${++cycleIdx}`, cycle[(cycleIdx - 1) % cycle.length], input.kind, seg, 0.5, rng));
    }
    if (moments.length === 0) {
      [0.24, 0.52, 0.78].forEach((ratio, idx) => {
        const picked = pickSegmentForRatio(segs, ratio, totalDist, usedIndices);
        if (!picked) return;
        usedIndices.add(picked.seg.index);
        moments.push(createMomentSpec(`${picked.seg.index}_${idx}`, cycle[idx], input.kind, picked.seg, picked.t, rng));
      });
    }
  }

  moments.sort((a, b) => a.distAlongTour - b.distAlongTour);
  const letterCheckpoints: TourLetterCheckpoint[] | undefined = input.letterWaypoints?.map((lw) => ({
    letter: lw.letter,
    distAlongTour: lw.waypointIndex === 0 ? 0 : (segs[lw.waypointIndex - 1]?.startDist ?? 0) + (segs[lw.waypointIndex - 1]?.len ?? 0),
    wordLabel: lw.wordLabel,
    wordIndex: lw.wordIndex,
    colorHex: lw.colorHex,
  }));

  return {
    kind: input.kind, lang: input.lang, runnerId: input.runnerId,
    customAzInput: input.customAzInput, customWords: input.customWords,
    triggerEveryNObjects: everyN, totalTourDist: totalDist, loopClosed,
    moments, letterCheckpoints, seed, seq: input.seq ?? 1,
  };
}
