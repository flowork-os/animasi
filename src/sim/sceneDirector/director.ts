import { TOUR_SCENE_LIST } from '../../scenes/registry.generated.ts';
import type { TourSceneContextTag, TourSceneManifest } from '../../scenes/types.ts';
import { SCENE_MOOD_PRESETS, pickSceneMoodBySeed } from './moods.ts';
import { allocateSceneSlots } from './slotAllocator.ts';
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
 * Selects context-aware tour scenes across the full route so every completed scene plugin
 * enters every map by default, while preserving mood weights, chain boosts, and anti-repeat openings.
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
  const maxAllowed = Math.max(manifests.length, opts.targetCount ?? manifests.length);
  const desiredCount = Math.max(1, Math.min(opts.targetCount ?? manifests.length, maxAllowed));
  const jitteredStepHint = Math.max(1, Math.round(workingSegs.length / desiredCount));

  const chosenSlots = allocateSceneSlots(workingSegs, desiredCount, minGapM, rng);
  const usedCounts = new Map<string, number>();
  let shuffleBag = new Set(manifests.map((m) => m.id));
  const recentOpen = new Set(opts.recentOpeningIds ?? []);
  let prevSceneId: string | null = opts.initialPrevSceneId ?? null;
  const picks: SceneDirectorPick[] = [];

  for (let i = 0; i < chosenSlots.length; i += 1) {
    const slot = chosenSlots[i];
    const contextTags = detectSegmentContext(slot.seg);
    if (shuffleBag.size === 0) shuffleBag = new Set(manifests.map((m) => m.id));

    const remainingSlots = chosenSlots.length - i;
    const eligible = manifests.filter((m) => (usedCounts.get(m.id) ?? 0) < m.maxPerEpisode);
    const bagEligible = eligible.filter((m) => shuffleBag.has(m.id));
    // Guarantee every completed scene appears at least once before any repeat within the episode.
    const pool = remainingSlots <= shuffleBag.size && bagEligible.length > 0
      ? bagEligible
      : (eligible.length > 0 ? eligible : manifests);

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
