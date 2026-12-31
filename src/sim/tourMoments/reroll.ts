import type { CustomQuizItemMeta } from '../customQuiz/types.ts';
import { buildBatch1SceneSpec } from './batch1Payloads.ts';
import { BATCH2_SCENE_IDS, buildBatch2SceneSpec, type Batch2SceneKind } from './batch2Payloads.ts';
import { BATCH2B_SCENE_IDS, buildBatch2bSceneSpec, type Batch2bSceneKind } from './batch2bPayloads.ts';
import { BATCH3A_SCENE_IDS, buildBatch3aSceneSpec, type Batch3aSceneKind } from './batch3aPayloads.ts';
import { BATCH3B_SCENE_IDS, buildBatch3bSceneSpec, type Batch3bSceneKind } from './batch3bPayloads.ts';
import { BATCH3C_SCENE_IDS, buildBatch3cSceneSpec, type Batch3cSceneKind } from './batch3cPayloads.ts';
import { BATCH3D_SCENE_IDS, buildBatch3dSceneSpec, type Batch3dSceneKind } from './batch3dPayloads.ts';
import { BATCH3E_SCENE_IDS, buildBatch3eSceneSpec, type Batch3eSceneKind } from './batch3ePayloads.ts';
import type { TourKind, TourMomentKind, TourMomentSpec, TourMomentsPlan, TourPatternToken } from './defs.ts';
import { applyVarietyReroll, type TourVarietyBag } from './variety.ts';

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

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildPatternPayload(kind: TourKind, rng: () => number) {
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
  return {
    rule,
    sequence,
    answer: B,
    wrong: rule === 'ABAB' ? A : C,
    promptId: `Lanjutkan pola: ${sequence.map((t) => t.labelId).join(', ')}, apa selanjutnya?`,
    promptEn: `Finish the pattern: ${sequence.map((t) => t.labelEn).join(', ')}, what comes next?`,
    doneId: `Hebat! Jawabannya ${B.labelId}!`,
    doneEn: `Awesome! The answer is ${B.labelEn}!`,
  };
}

function rerollSingleMoment(
  m: TourMomentSpec,
  tourKind: TourKind,
  rng: () => number,
  variety: TourVarietyBag,
  customItems?: readonly CustomQuizItemMeta[],
): TourMomentSpec {
  const base = {
    segmentIndex: m.segmentIndex,
    x: m.x,
    z: m.z,
    rotY: m.rotY,
    distAlongTour: m.distAlongTour,
    segmentLength: m.segmentLength,
    adExclusionRadiusM: m.adExclusionRadiusM,
  };
  if (m.kind === 'color_splash' || m.kind === 'garage_match' || m.kind === 'shadow_stop' || m.kind === 'sound_mystery') {
    const fresh = buildBatch1SceneSpec(m.id, m.kind, base, rng, customItems, variety);
    return { ...fresh, id: m.id, triggerRadiusM: m.triggerRadiusM, approachRadiusM: m.approachRadiusM };
  }
  if (m.kind === 'pattern_train') {
    const pat = buildPatternPayload(tourKind, rng);
    return {
      ...m,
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
  if (BATCH2_SCENE_IDS.has(m.kind)) {
    const fresh = buildBatch2SceneSpec(m.id, m.kind as Batch2SceneKind, base, rng, variety);
    return { ...fresh, id: m.id, triggerRadiusM: m.triggerRadiusM, approachRadiusM: m.approachRadiusM };
  }
  if (BATCH2B_SCENE_IDS.has(m.kind)) {
    const fresh = buildBatch2bSceneSpec(m.id, m.kind as Batch2bSceneKind, tourKind, base, rng, variety);
    return { ...fresh, id: m.id, triggerRadiusM: m.triggerRadiusM, approachRadiusM: m.approachRadiusM };
  }
  if (BATCH3A_SCENE_IDS.has(m.kind)) {
    const fresh = buildBatch3aSceneSpec(m.id, m.kind as Batch3aSceneKind, base, rng, variety);
    return { ...fresh, id: m.id, triggerRadiusM: m.triggerRadiusM, approachRadiusM: m.approachRadiusM };
  }
  if (BATCH3B_SCENE_IDS.has(m.kind)) {
    const fresh = buildBatch3bSceneSpec(m.id, m.kind as Batch3bSceneKind, base, rng, variety);
    return { ...fresh, id: m.id, triggerRadiusM: m.triggerRadiusM, approachRadiusM: m.approachRadiusM };
  }
  if (BATCH3C_SCENE_IDS.has(m.kind)) {
    const fresh = buildBatch3cSceneSpec(m.id, m.kind as Batch3cSceneKind, base, rng, variety);
    return { ...fresh, id: m.id, triggerRadiusM: m.triggerRadiusM, approachRadiusM: m.approachRadiusM };
  }
  if (BATCH3D_SCENE_IDS.has(m.kind)) {
    const fresh = buildBatch3dSceneSpec(m.id, m.kind as Batch3dSceneKind, base, rng, variety);
    return { ...fresh, id: m.id, triggerRadiusM: m.triggerRadiusM, approachRadiusM: m.approachRadiusM };
  }
  if (BATCH3E_SCENE_IDS.has(m.kind)) {
    const fresh = buildBatch3eSceneSpec(m.id, m.kind as Batch3eSceneKind, base, rng, variety);
    return { ...fresh, id: m.id, triggerRadiusM: m.triggerRadiusM, approachRadiusM: m.approachRadiusM };
  }
  return m;
}

/**
 * Re-rolls dynamic payloads (colors, mystery shadows, mystery sounds, garages, patterns, animals)
 * when a tour wraps to the next loop, excluding the previous lap's picks so nothing repeats monotonously.
 */
export function rerollTourMomentsForLoop(
  plan: TourMomentsPlan,
  nextLoopCount: number,
  opts?: { currentColorHex?: string; customItems?: readonly CustomQuizItemMeta[] },
): TourMomentsPlan {
  return applyVarietyReroll(
    plan,
    nextLoopCount,
    (m, rng, variety, customItems) => rerollSingleMoment(m, plan.kind, rng, variety, customItems),
    mulberry32,
    opts,
  );
}
