import type { CustomQuizItemMeta } from '../customQuiz/types.ts';
import type { TourMomentSpec, TourMomentsPlan } from './defs.ts';

export interface TourVarietyHistory {
  recentColors?: readonly string[];
  recentMysteryAssets?: readonly string[];
  recentCustomIds?: readonly string[];
  recentAnimals?: readonly string[];
}

export interface TourVarietyBag {
  usedColorIds: Set<string>;
  usedMysteryAssets: Set<string>;
  usedCustomIds: Set<string>;
  usedAnimals: Set<string>;
  avoidColorHexes: Set<string>;
  lastColorId: string | null;
  lastColorHex: string | null;
  lastMysteryAsset: string | null;
  lastCustomId: string | null;
  lastAnimalId: string | null;
}

function normHex(hex?: string | null): string {
  return (hex ?? '').trim().toLowerCase();
}

export function createVarietyBag(
  history?: TourVarietyHistory,
  initialColorHex?: string,
): TourVarietyBag {
  const recentColors = (history?.recentColors ?? []).map((c) => c.trim().toLowerCase()).filter(Boolean);
  const recentMystery = (history?.recentMysteryAssets ?? []).filter(Boolean);
  const recentCustom = (history?.recentCustomIds ?? []).filter(Boolean);
  const recentAnimals = (history?.recentAnimals ?? []).filter(Boolean);
  const initHex = normHex(initialColorHex);

  return {
    usedColorIds: new Set(recentColors),
    usedMysteryAssets: new Set(recentMystery),
    usedCustomIds: new Set(recentCustom),
    usedAnimals: new Set(recentAnimals),
    avoidColorHexes: initHex ? new Set([initHex]) : new Set(),
    lastColorId: recentColors[recentColors.length - 1] ?? null,
    lastColorHex: initHex || null,
    lastMysteryAsset: recentMystery[recentMystery.length - 1] ?? null,
    lastCustomId: recentCustom[recentCustom.length - 1] ?? null,
    lastAnimalId: recentAnimals[recentAnimals.length - 1] ?? null,
  };
}

/**
 * Picks an element from `pool` avoiding already-used items and immediate repeats.
 * When `used` exhausts the pool, it clears `used` while still avoiding `hardAvoidKeys`
 * (typically the immediately preceding pick / runner's current color).
 */
export function pickWithoutRepeat<T>(
  pool: readonly T[],
  getKey: (item: T) => string,
  used: Set<string>,
  hardAvoidKeys: ReadonlySet<string>,
  rng: () => number,
): { item: T; index: number } {
  if (pool.length <= 1) {
    return { item: pool[0], index: 0 };
  }
  const fresh: Array<{ item: T; index: number }> = [];
  for (let i = 0; i < pool.length; i += 1) {
    const k = getKey(pool[i]).toLowerCase();
    if (!used.has(k) && !hardAvoidKeys.has(k)) {
      fresh.push({ item: pool[i], index: i });
    }
  }
  if (fresh.length > 0) {
    return fresh[Math.floor(Math.max(0, Math.min(0.9999, rng())) * fresh.length)];
  }
  // Pool exhausted: recycle bag, keeping only hard-avoid exclusions so consecutive items differ
  used.clear();
  const nonRepeat: Array<{ item: T; index: number }> = [];
  for (let i = 0; i < pool.length; i += 1) {
    const k = getKey(pool[i]).toLowerCase();
    if (!hardAvoidKeys.has(k)) {
      nonRepeat.push({ item: pool[i], index: i });
    }
  }
  const finalPool = nonRepeat.length > 0
    ? nonRepeat
    : pool.map((item, index) => ({ item, index }));
  return finalPool[Math.floor(Math.max(0, Math.min(0.9999, rng())) * finalPool.length)];
}

export function extractTourVarietyHistory(
  plan: TourMomentsPlan,
  prev?: TourVarietyHistory,
): TourVarietyHistory {
  const pushRecent = (base: readonly string[] | undefined, next: string[], limit: number): string[] => {
    const out = [...(base ?? []).filter((x) => !next.includes(x)), ...next];
    return out.slice(-limit);
  };
  const colors: string[] = [];
  const mystery: string[] = [];
  const custom: string[] = [];
  const animals: string[] = [];

  for (const m of plan.moments) {
    if ((m.kind === 'color_splash' || m.kind === 'garage_match') && m.colorNameEn) {
      colors.push(m.colorNameEn.toLowerCase());
    }
    if ((m.kind === 'shadow_stop' || m.kind === 'sound_mystery') && m.targetAssetId) {
      mystery.push(m.targetAssetId);
    }
    if ((m.kind === 'shadow_stop' || m.kind === 'sound_mystery') && m.customItemId) {
      custom.push(m.customItemId);
    }
    if (m.kind === 'animal_crossing' && m.crossingAnimalId) {
      animals.push(m.crossingAnimalId);
    }
  }

  return {
    recentColors: pushRecent(prev?.recentColors, colors, 5),
    recentMysteryAssets: pushRecent(prev?.recentMysteryAssets, mystery, 9),
    recentCustomIds: pushRecent(prev?.recentCustomIds, custom, 4),
    recentAnimals: pushRecent(prev?.recentAnimals, animals, 3),
  };
}

export function willTourLoopWrap(
  totalTourDist: number,
  prevLoopCount: number,
  lastLoopDist: number,
  tourDist: number,
): { wrapped: boolean; nextLoopCount: number } {
  if (totalTourDist <= 20) return { wrapped: false, nextLoopCount: prevLoopCount };
  const rawLoopCount = Math.floor(Math.max(0, tourDist) / totalTourDist);
  const loopDist = ((tourDist % totalTourDist) + totalTourDist) % totalTourDist;
  const wrapped = rawLoopCount > prevLoopCount || (lastLoopDist >= 0 && loopDist + 12 < lastLoopDist);
  return {
    wrapped,
    nextLoopCount: wrapped ? Math.max(prevLoopCount + 1, rawLoopCount) : prevLoopCount,
  };
}

export function makeLoopSeed(baseSeed: number, loopCount: number): number {
  return ((baseSeed ^ Math.imul(loopCount + 1, 0x9e3779b1)) >>> 0) || 2027;
}

export type MomentPayloadReroller = (
  moment: TourMomentSpec,
  rng: () => number,
  variety: TourVarietyBag,
  customItems?: readonly CustomQuizItemMeta[],
) => TourMomentSpec;

export function applyVarietyReroll(
  plan: TourMomentsPlan,
  nextLoopCount: number,
  reroller: MomentPayloadReroller,
  rngFactory: (seed: number) => () => number,
  opts?: { currentColorHex?: string; customItems?: readonly CustomQuizItemMeta[] },
): TourMomentsPlan {
  const rng = rngFactory(makeLoopSeed(plan.seed, nextLoopCount));
  const history = extractTourVarietyHistory(plan);
  const variety = createVarietyBag(history, opts?.currentColorHex);
  const moments = plan.moments.map((m) => reroller(m, rng, variety, opts?.customItems));
  return { ...plan, moments };
}
