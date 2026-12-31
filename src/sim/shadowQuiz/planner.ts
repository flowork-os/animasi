import { filterCandidatesByTheme, SHADOW_QUIZ_POOL } from './catalog.ts';
import type {
  ShadowQuizCandidate,
  ShadowQuizCtaAction,
  ShadowQuizEpisodePlan,
  ShadowQuizLang,
  ShadowQuizOption,
  ShadowQuizRound,
  ShadowQuizTheme,
} from './types.ts';

const CTA_ORDER: readonly ShadowQuizCtaAction[] = ['LIKE', 'COMMENT', 'SHARE'];

function createRng(seed: number): () => number {
  let state = (seed >>> 0) || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export interface BuildPlanOptions {
  theme?: ShadowQuizTheme;
  lang?: ShadowQuizLang;
  roundCount?: number;
  loop?: boolean;
  seed?: number;
  seq?: number;
  recentWinnerIds?: readonly string[];
}

export function buildShadowQuizEpisodePlan(opts: BuildPlanOptions = {}): ShadowQuizEpisodePlan {
  const theme: ShadowQuizTheme = opts.theme ?? 'mixed';
  const lang: ShadowQuizLang = opts.lang ?? 'id';
  const roundCount = Math.max(1, Math.min(8, Math.round(opts.roundCount ?? 3)));
  const seed = (opts.seed ?? Math.floor(Date.now() % 1_000_000_007)) >>> 0;
  const seq = opts.seq ?? Date.now();
  const rng = createRng(seed);

  const primaryPool = filterCandidatesByTheme(theme);
  const pool = primaryPool.length >= 3 ? primaryPool : [...SHADOW_QUIZ_POOL];
  const recentSet = new Set(opts.recentWinnerIds ?? []);

  // Anti-duplicate ordering: fresh candidates first, then fallback to recent ones if exhausted
  const fresh = shuffleWithRng(
    pool.filter((c) => !recentSet.has(c.assetId)),
    rng,
  );
  const fallback = shuffleWithRng(
    pool.filter((c) => recentSet.has(c.assetId)),
    rng,
  );
  const winnerQueue = [...fresh, ...fallback];

  const usedInEpisode = new Set<string>();
  const rounds: ShadowQuizRound[] = [];

  for (let index = 0; index < roundCount; index += 1) {
    let winner: ShadowQuizCandidate | undefined = winnerQueue.find((c) => !usedInEpisode.has(c.assetId));
    if (!winner) {
      winner = winnerQueue[index % winnerQueue.length];
    }
    usedInEpisode.add(winner.assetId);

    const distractorCandidates = shuffleWithRng(
      pool.filter((c) => c.assetId !== winner!.assetId),
      rng,
    );
    // Prefer same-category distractors when available for engaging quiz contrast
    const sameCat = distractorCandidates.filter((c) => c.category === winner!.category);
    const otherCat = distractorCandidates.filter((c) => c.category !== winner!.category);
    const chosenDistractors = [...sameCat, ...otherCat].slice(0, 2);

    const rawThree = shuffleWithRng([winner, ...chosenDistractors], rng);
    const options: ShadowQuizOption[] = rawThree.map((candidate, optIdx) => ({
      candidate,
      cta: CTA_ORDER[optIdx] ?? 'SHARE',
      isWinner: candidate.assetId === winner!.assetId,
    }));
    const correctOptionIndex = Math.max(0, options.findIndex((o) => o.isWinner));

    rounds.push({
      index,
      winner,
      options,
      correctOptionIndex,
    });
  }

  return {
    seq,
    seed,
    theme,
    lang,
    loop: opts.loop ?? false,
    rounds,
  };
}
