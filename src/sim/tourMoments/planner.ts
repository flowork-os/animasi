import type { CustomQuizItemMeta } from '../customQuiz/types.ts';
import type { EpisodeLang } from '../eduAutoDirector.ts';
import { getTourSceneManifest, TOUR_SCENE_LIST } from '../../scenes/index.ts';
import { selectTourScenes, type SceneMoodId, type SceneSegmentContextInput } from '../sceneDirector/index.ts';
import type { Waypoint } from '../types.ts';
import { buildBatch1SceneSpec } from './batch1Payloads.ts';
import { BATCH2_SCENE_IDS, buildBatch2SceneSpec, type Batch2SceneKind } from './batch2Payloads.ts';
import { BATCH2B_SCENE_IDS, buildBatch2bSceneSpec, type Batch2bSceneKind } from './batch2bPayloads.ts';
import { BATCH3A_SCENE_IDS, buildBatch3aSceneSpec, type Batch3aSceneKind } from './batch3aPayloads.ts';
import { BATCH3B_SCENE_IDS, buildBatch3bSceneSpec, type Batch3bSceneKind } from './batch3bPayloads.ts';
import { BATCH3C_SCENE_IDS, buildBatch3cSceneSpec, type Batch3cSceneKind } from './batch3cPayloads.ts';
import { BATCH3D_SCENE_IDS, buildBatch3dSceneSpec, type Batch3dSceneKind } from './batch3dPayloads.ts';
import { BATCH3E_SCENE_IDS, buildBatch3eSceneSpec, type Batch3eSceneKind } from './batch3ePayloads.ts';
import { buildPatternPayload, mulberry32 } from './reroll.ts';
import { createVarietyBag, type TourVarietyBag, type TourVarietyHistory } from './variety.ts';
import {
  BRIDGE_PLANK_COUNT,
  type TourKind,
  type TourLetterCheckpoint,
  type TourMomentKind,
  type TourMomentSpec,
  type TourMomentsPlan,
  type TourWordRouteInfo,
} from './defs.ts';

interface SegInfo extends SceneSegmentContextInput {
  rotY: number;
}

function measureSegments(
  waypoints: readonly Waypoint[],
  loopClosed: boolean,
  sampleHeight?: (x: number, z: number) => number,
): { segs: SegInfo[]; totalDist: number } {
  const segs: SegInfo[] = [];
  let totalDist = 0;
  const count = loopClosed && waypoints.length > 1 ? waypoints.length : Math.max(0, waypoints.length - 1);
  for (let i = 0; i < count; i++) {
    const a = waypoints[i];
    const b = waypoints[(i + 1) % waypoints.length];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.max(0.01, Math.hypot(dx, dz));
    const midX = (a.x + b.x) * 0.5;
    const midZ = (a.z + b.z) * 0.5;
    let slopeDelta = Math.abs((b.y ?? 0) - (a.y ?? 0));
    let hasWaterGap = false;
    if (sampleHeight) {
      const ha = sampleHeight(a.x, a.z);
      const hm = sampleHeight(midX, midZ);
      const hb = sampleHeight(b.x, b.z);
      slopeDelta = Math.max(Math.abs(hb - ha), Math.abs(hm - ha));
      hasWaterGap = hm < Math.min(ha, hb) - 0.65 || hm < -0.25;
    }
    segs.push({
      index: i, ax: a.x, az: a.z, bx: b.x, bz: b.z, len, startDist: totalDist, totalDist: 0,
      slopeDelta, hasWaterGap, rotY: Math.atan2(-dx, -dz),
    });
    totalDist += len;
  }
  for (const s of segs) s.totalDist = totalDist;
  return { segs, totalDist };
}

function createMomentSpec(
  idSuffix: string,
  kind: TourMomentKind,
  tourKind: TourKind,
  seg: SegInfo,
  t: number,
  rng: () => number,
  wordMeta?: { word: string; wordIndex: number; wordTotal: number },
  customItems?: readonly CustomQuizItemMeta[],
  variety?: TourVarietyBag,
): TourMomentSpec {
  const x = seg.ax + (seg.bx - seg.ax) * t;
  const z = seg.az + (seg.bz - seg.az) * t;
  const distAlongTour = seg.startDist + seg.len * t;
  const safeHalf = Math.max(4, Math.min(7.5, seg.len * 0.18));
  const manifest = getTourSceneManifest(kind);
  const base = {
    segmentIndex: seg.index, x, z, rotY: seg.rotY, distAlongTour, segmentLength: seg.len,
    adExclusionRadiusM: manifest?.adExclusionRadiusM ?? 9.5,
  };

  if (kind === 'word_complete') {
    const label = wordMeta?.word ?? '';
    return {
      ...base, id: `tm_word_${idSuffix}`, kind, triggerRadiusM: 6, approachRadiusM: 9,
      accentColor: '#6ee7b7',
      titleId: `KATA SELESAI!${wordMeta ? ` (${wordMeta.wordIndex + 1}/${wordMeta.wordTotal})` : ''}`,
      titleEn: `WORD COMPLETE!${wordMeta ? ` (${wordMeta.wordIndex + 1}/${wordMeta.wordTotal})` : ''}`,
      promptId: `Hebat! Ini kata ${label}!`, promptEn: `Awesome! That spells ${label}!`,
      doneId: label, doneEn: label,
      wordLabel: label, wordIndex: wordMeta?.wordIndex, wordTotal: wordMeta?.wordTotal,
    };
  }
  if (kind === 'car_wash') {
    return {
      ...base, id: `tm_wash_${idSuffix}`, kind,
      triggerRadiusM: safeHalf, approachRadiusM: Math.max(safeHalf + 3, 9.5), accentColor: '#38bdf8',
      titleId: 'CUCI MOBIL', titleEn: 'CAR WASH',
      promptId: 'Cuci mobil dulu biar bersih dan kinclong!', promptEn: 'Car wash time! So bubbly and clean!',
      doneId: 'Mobil bersih mengkilap! Lanjut yuk!', doneEn: 'Sparkling clean! Let us roll!',
    };
  }
  if (kind === 'bridge_count') {
    return {
      ...base, id: `tm_bridge_${idSuffix}`, kind,
      triggerRadiusM: Math.max(5.5, Math.min(8.5, seg.len * 0.22)),
      approachRadiusM: Math.max(8, Math.min(13, seg.len * 0.28)), accentColor: '#facc15',
      titleId: 'BANGUN JEMBATAN', titleEn: 'BUILD THE BRIDGE',
      promptId: `Ayo hitung dan bangun ${BRIDGE_PLANK_COUNT} papan jembatan!`,
      promptEn: `Let us count and build ${BRIDGE_PLANK_COUNT} bridge planks!`,
      doneId: 'Jembatan siap! Ayo menyeberang!', doneEn: 'Bridge ready! Let us cross!',
      plankCount: BRIDGE_PLANK_COUNT,
    };
  }
  if (kind === 'pattern_train') {
    const pat = buildPatternPayload(tourKind, rng);
    return {
      ...base, id: `tm_pattern_${idSuffix}`, kind,
      triggerRadiusM: safeHalf, approachRadiusM: Math.max(10, Math.min(18, seg.len * 0.34)), accentColor: '#e879f9',
      titleId: `SUSUN POLA (${pat.rule})`, titleEn: `PATTERN TRAIN (${pat.rule})`,
      promptId: pat.promptId, promptEn: pat.promptEn, doneId: pat.doneId, doneEn: pat.doneEn,
      patternRule: pat.rule, patternSequence: pat.sequence, patternAnswer: pat.answer, patternWrong: pat.wrong,
    };
  }
  if (BATCH2_SCENE_IDS.has(kind)) return buildBatch2SceneSpec(idSuffix, kind as Batch2SceneKind, base, rng, variety);
  if (BATCH2B_SCENE_IDS.has(kind)) return buildBatch2bSceneSpec(idSuffix, kind as Batch2bSceneKind, tourKind, base, rng, variety);
  if (BATCH3A_SCENE_IDS.has(kind)) return buildBatch3aSceneSpec(idSuffix, kind as Batch3aSceneKind, base, rng, variety);
  if (BATCH3B_SCENE_IDS.has(kind)) return buildBatch3bSceneSpec(idSuffix, kind as Batch3bSceneKind, base, rng, variety);
  if (BATCH3C_SCENE_IDS.has(kind)) return buildBatch3cSceneSpec(idSuffix, kind as Batch3cSceneKind, base, rng, variety);
  if (BATCH3D_SCENE_IDS.has(kind)) return buildBatch3dSceneSpec(idSuffix, kind as Batch3dSceneKind, base, rng, variety);
  if (BATCH3E_SCENE_IDS.has(kind)) return buildBatch3eSceneSpec(idSuffix, kind as Batch3eSceneKind, base, rng, variety);
  return buildBatch1SceneSpec(idSuffix, kind as Extract<TourMomentKind, 'color_splash' | 'garage_match' | 'shadow_stop' | 'sound_mystery' | 'traffic_light'>, base, rng, customItems, variety);
}

/**
 * Context-Aware Plugin Tour Moments Planner: replaces rigid modulus cycles with
 * jittered intervals, shuffle-bag fairness, anti-repeat episode history, and scene chains.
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
  moodId?: SceneMoodId;
  recentOpeningIds?: readonly string[];
  initialColorHex?: string;
  varietyHistory?: TourVarietyHistory;
  customItems?: readonly CustomQuizItemMeta[];
  sampleHeight?: (x: number, z: number) => number;
}): TourMomentsPlan {
  const seed = input.seed ?? 2026;
  const rng = mulberry32(seed);
  const variety = createVarietyBag(input.varietyHistory, input.initialColorHex);
  const loopClosed = input.loopClosed ?? true;
  const { segs, totalDist } = measureSegments(input.waypoints, loopClosed, input.sampleHeight);
  const moments: TourMomentSpec[] = [];
  let chosenMood: SceneMoodId | undefined = input.moodId;
  let jitteredHint = input.triggerEveryNObjects;

  if (input.wordRoutes && input.wordRoutes.length > 0) {
    const interludeSegIndices = new Set<number>();
    for (const wr of input.wordRoutes) {
      interludeSegIndices.add(wr.interludeSegmentIndex);
      const seg = segs[wr.interludeSegmentIndex];
      if (!seg) continue;
      const ratios = wr.interludeKinds.length >= 4 ? [0.06, 0.30, 0.58, 0.86] : [0.07, 0.42, 0.78];
      wr.interludeKinds.forEach((kind, kIdx) => {
        const t = ratios[Math.min(kIdx, ratios.length - 1)];
        moments.push(createMomentSpec(`${wr.wordIndex}_${kIdx}`, kind, input.kind, seg, t, rng, {
          word: wr.word, wordIndex: wr.wordIndex, wordTotal: wr.wordTotal,
        }, input.customItems, variety));
      });
    }
    if (input.customWords && input.customWords.length > 0) {
      const usedKinds = new Set(moments.map((m) => m.kind));
      const missingManifests = TOUR_SCENE_LIST.filter(
        (m) => m.allowedTours.includes(input.kind) && !usedKinds.has(m.id as TourMomentKind),
      );
      const freeSegs = segs.filter((s) => !interludeSegIndices.has(s.index));
      const targetSegs = freeSegs.length > 0 ? freeSegs : segs;
      if (missingManifests.length > 0 && targetSegs.length > 0) {
        const extra = selectTourScenes({
          tourKind: input.kind,
          segments: targetSegs,
          availableManifests: missingManifests,
          targetCount: missingManifests.length,
          seed: seed ^ 0x5f3759df,
          moodId: input.moodId,
          recentOpeningIds: input.recentOpeningIds,
          minIntervalGapM: targetSegs.length <= 4 ? 10 : 32,
        });
        chosenMood = extra.moodId;
        jitteredHint = extra.jitteredStepHint;
        extra.picks.forEach((pick, idx) => {
          const seg = segs[pick.segmentIndex];
          if (!seg) return;
          moments.push(createMomentSpec(`cw${pick.segmentIndex}_${idx}`, pick.sceneId as TourMomentKind, input.kind, seg, pick.t, rng, undefined, input.customItems, variety));
        });
      }
    }
  } else {
    const directed = selectTourScenes({
      tourKind: input.kind,
      segments: segs,
      seed,
      moodId: input.moodId,
      recentOpeningIds: input.recentOpeningIds,
      minIntervalGapM: segs.length <= 4 ? 10 : 42,
      targetCount: input.triggerEveryNObjects ? Math.max(2, Math.min(7, Math.floor(segs.length / Math.max(2, input.triggerEveryNObjects)))) : undefined,
    });
    chosenMood = directed.moodId;
    jitteredHint = directed.jitteredStepHint;
    directed.picks.forEach((pick, idx) => {
      const seg = segs[pick.segmentIndex];
      if (!seg) return;
      moments.push(createMomentSpec(`d${pick.segmentIndex}_${idx}`, pick.sceneId as TourMomentKind, input.kind, seg, pick.t, rng, undefined, input.customItems, variety));
    });
  }

  moments.sort((a, b) => a.distAlongTour - b.distAlongTour);
  const letterCheckpoints: TourLetterCheckpoint[] | undefined = input.letterWaypoints?.map((lw) => ({
    letter: lw.letter,
    distAlongTour: lw.waypointIndex === 0 ? 0 : (segs[lw.waypointIndex - 1]?.startDist ?? 0) + (segs[lw.waypointIndex - 1]?.len ?? 0),
    wordLabel: lw.wordLabel, wordIndex: lw.wordIndex, colorHex: lw.colorHex,
  }));

  return {
    kind: input.kind, lang: input.lang, runnerId: input.runnerId, sceneMood: chosenMood,
    customAzInput: input.customAzInput, customWords: input.customWords,
    triggerEveryNObjects: jitteredHint, totalTourDist: totalDist, loopClosed,
    moments, letterCheckpoints, seed, seq: input.seq ?? 1,
  };
}
