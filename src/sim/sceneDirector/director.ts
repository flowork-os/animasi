import { TOUR_SCENE_LIST } from '../../scenes/registry.generated.ts';
import type { TourSceneContextTag, TourSceneManifest } from '../../scenes/types.ts';
import { SCENE_MOOD_PRESETS, pickSceneMoodBySeed } from './moods.ts';
import type {
  SceneDirectorOptions,
  SceneDirectorPick,
  SceneDirectorResult,
  SceneSegmentContextInput,
} from './types.ts';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function detectSegmentContext(seg: SceneSegmentContextInput): TourSceneContextTag[] {
  const tags: TourSceneContextTag[] = [];
  if (seg.hasWaterGap) tags.push('water_gap');
  if ((seg.slopeDelta ?? 0) >= 1.8) tags.push('slope');
  if (seg.len >= 26) tags.push('long_straight');
  if ((seg.slopeDelta ?? 0) < 1.2 && seg.len >= 18) tags.push('wide_flat');
  const ratio = seg.totalDist > 0 ? (seg.startDist + seg.len * 0.5) / seg.totalDist : 0.5;
  if (ratio >= 0.25 && ratio <= 0.72) tags.push('mid_tour');
  if (ratio > 0.65) tags.push('late_tour');
  return tags;
}

export function scoreSceneForContext(
  manifest: TourSceneManifest,
  contextTags: readonly TourSceneContextTag[],
  prevSceneId: string | null,
  moodWeight: number,
  usedCount: number,
  openingPenalty: boolean,
  inShuffleBag: boolean,
): number {
  if (usedCount >= manifest.maxPerEpisode) return 0;
  let score = manifest.weight * moodWeight;

  let matchedCtx = 0;
  for (const req of manifest.requiresContext) {
    if (contextTags.includes(req)) matchedCtx += 1;
  }
  if (matchedCtx > 0) score *= 1 + matchedCtx * 0.65;
  if (contextTags.includes('water_gap') && manifest.id === 'bridge_count') score *= 3.0;
  if (contextTags.includes('slope') && manifest.id === 'bridge_count') score *= 1.45;
  if (contextTags.includes('slope') && manifest.id === 'mud_pit') score *= 2.0;

  if (prevSceneId && manifest.chainRules) {
    for (const rule of manifest.chainRules) {
      if (rule.afterSceneId === prevSceneId) score *= rule.weightBoost;
    }
  }
  if (prevSceneId === manifest.id) score *= 0.04;
  if (inShuffleBag) score *= 1.45;
  if (openingPenalty) score *= 0.18;
  return Math.max(0, score);
}

function pickWeightedIndex(weights: readonly number[], rng: () => number): number {
  const sum = weights.reduce((acc, v) => acc + v, 0);
  if (sum <= 0) return 0;
  let r = rng() * sum;
  for (let i = 0; i < weights.length; i += 1) {
    r -= weights[i];
    if (r <= 0) return i;
  }
  return weights.length - 1;
}

/**
 * Selects non-repeating, context-aware tour scenes with jittered spacing,
 * shuffle bag fairness, anti-repeat episode history, and scene chain boosts.
 */
export function selectTourScenes(opts: SceneDirectorOptions): SceneDirectorResult {
  const rng = mulberry32(opts.seed || 2026);
  const moodId = pickSceneMoodBySeed(opts.seed, opts.moodId);
  const mood = SCENE_MOOD_PRESETS[moodId];
  const manifests = (opts.availableManifests ?? TOUR_SCENE_LIST).filter((m) =>
    m.allowedTours.includes(opts.tourKind),
  );
  if (manifests.length === 0 || opts.segments.length === 0) {
    return { moodId, picks: [], openingSceneId: null, jitteredStepHint: 3 };
  }

  const eligibleSegs = opts.segments.filter((s) => s.len >= 12);
  const workingSegs = eligibleSegs.length > 0 ? eligibleSegs : [...opts.segments].sort((a, b) => b.len - a.len).slice(0, 3);
  const minGapM = opts.minIntervalGapM ?? 42;
  const maxDefault = opts.tourKind === 'az' ? 6 : 4;
  const desiredCount = Math.max(1, Math.min(opts.targetCount ?? Math.min(maxDefault, Math.max(2, Math.floor(workingSegs.length / 2))), 8));

  // Jittered segment slots instead of rigid modulus cycle (step 2..6)
  const chosenSlots: Array<{ seg: SceneSegmentContextInput; t: number }> = [];
  const usedSegIds = new Set<number>();
  let lastDist = -999;
  const jitteredStepHint = 2 + Math.floor(rng() * 4);
  let cursor = Math.min(workingSegs.length - 1, Math.max(0, 1 + Math.floor(rng() * 2)));

  while (chosenSlots.length < desiredCount && cursor < workingSegs.length) {
    const seg = workingSegs[cursor];
    const centerDist = seg.startDist + seg.len * 0.5;
    if (!usedSegIds.has(seg.index) && centerDist - lastDist >= minGapM) {
      usedSegIds.add(seg.index);
      chosenSlots.push({ seg, t: 0.42 + rng() * 0.16 });
      lastDist = centerDist;
      cursor += 2 + Math.floor(rng() * 4);
    } else {
      cursor += 1;
    }
  }

  if (chosenSlots.length === 0) {
    const fallbackSeg = [...workingSegs].sort((a, b) => b.len - a.len)[0];
    if (fallbackSeg) {
      const ratios = fallbackSeg.len >= 60 ? [0.24, 0.52, 0.78] : [0.35, 0.72];
      for (const t of ratios.slice(0, Math.min(desiredCount, ratios.length))) {
        chosenSlots.push({ seg: fallbackSeg, t });
      }
    }
  }

  const usedCounts = new Map<string, number>();
  let shuffleBag = new Set(manifests.map((m) => m.id));
  const recentOpen = new Set(opts.recentOpeningIds ?? []);
  let prevSceneId: string | null = opts.initialPrevSceneId ?? null;
  const picks: SceneDirectorPick[] = [];

  for (let i = 0; i < chosenSlots.length; i += 1) {
    const slot = chosenSlots[i];
    const contextTags = detectSegmentContext(slot.seg);
    if (shuffleBag.size === 0) shuffleBag = new Set(manifests.map((m) => m.id));

    const candidates = manifests.filter((m) => (usedCounts.get(m.id) ?? 0) < m.maxPerEpisode);
    const pool = candidates.length > 0 ? candidates : manifests;
    const weights = pool.map((m) =>
      scoreSceneForContext(
        m,
        contextTags,
        prevSceneId,
        mood.preferredWeights[m.id] ?? 1.0,
        usedCounts.get(m.id) ?? 0,
        i === 0 && recentOpen.has(m.id),
        shuffleBag.has(m.id),
      ),
    );
    const pickIdx = pickWeightedIndex(weights, rng);
    const chosen = pool[pickIdx];
    const score = weights[pickIdx] ?? 1;

    picks.push({
      segmentIndex: slot.seg.index,
      t: slot.t,
      sceneId: chosen.id,
      manifest: chosen,
      contextTags,
      score,
    });
    usedCounts.set(chosen.id, (usedCounts.get(chosen.id) ?? 0) + 1);
    shuffleBag.delete(chosen.id);
    prevSceneId = chosen.id;
  }

  return {
    moodId,
    picks,
    openingSceneId: picks[0]?.sceneId ?? null,
    jitteredStepHint,
  };
}
