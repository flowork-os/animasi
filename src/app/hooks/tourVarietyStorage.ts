import type { TourVarietyHistory } from '../../sim/tourMoments/index.ts';

const SCENE_HIST_KEY = 'flow_scene_director_hist_v1';
const VARIETY_HIST_KEY = 'flow_tour_variety_hist_v1';

export function readRecentOpeningIds(): string[] {
  try {
    const raw = window.localStorage.getItem(SCENE_HIST_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string').slice(-5) : [];
  } catch {
    return [];
  }
}

export function pushRecentOpeningId(id: string | undefined): void {
  if (!id) return;
  try {
    const next = [...readRecentOpeningIds().filter((x) => x !== id), id].slice(-5);
    window.localStorage.setItem(SCENE_HIST_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

function readStrArr(val: unknown, limit: number): string[] {
  return Array.isArray(val) ? val.filter((x): x is string => typeof x === 'string').slice(-limit) : [];
}

export function readTourVarietyHistory(): TourVarietyHistory {
  try {
    const raw = window.localStorage.getItem(VARIETY_HIST_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return {
      recentColors: readStrArr(parsed.recentColors, 5),
      recentMysteryAssets: readStrArr(parsed.recentMysteryAssets, 9),
      recentCustomIds: readStrArr(parsed.recentCustomIds, 4),
      recentAnimals: readStrArr(parsed.recentAnimals, 3),
    };
  } catch {
    return {};
  }
}

export function saveTourVarietyHistory(history: TourVarietyHistory): void {
  try {
    window.localStorage.setItem(VARIETY_HIST_KEY, JSON.stringify(history));
  } catch {
    // ignore storage quota errors
  }
}
