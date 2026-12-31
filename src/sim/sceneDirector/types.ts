import type { TourSceneContextTag, TourSceneManifest, TourSceneTourKind } from '../../scenes/types.ts';

export type SceneMoodId =
  | 'classic_variety'
  | 'city_adventure'
  | 'safari_nature'
  | 'color_sound_party';

export interface SceneMoodPreset {
  id: SceneMoodId;
  labelId: string;
  labelEn: string;
  preferredWeights: Readonly<Record<string, number>>;
}

export interface SceneSegmentContextInput {
  index: number;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  len: number;
  startDist: number;
  totalDist: number;
  slopeDelta?: number;
  hasWaterGap?: boolean;
}

export interface SceneDirectorPick {
  segmentIndex: number;
  t: number;
  sceneId: string;
  manifest: TourSceneManifest;
  contextTags: TourSceneContextTag[];
  score: number;
}

export interface SceneDirectorOptions {
  tourKind: TourSceneTourKind;
  segments: readonly SceneSegmentContextInput[];
  seed: number;
  moodId?: SceneMoodId;
  targetCount?: number;
  minIntervalGapM?: number;
  recentOpeningIds?: readonly string[];
  /** Optional explicit previous scene id for testing/chaining (e.g. mud_pit -> car_wash). */
  initialPrevSceneId?: string | null;
  availableManifests?: readonly TourSceneManifest[];
}

export interface SceneDirectorResult {
  moodId: SceneMoodId;
  picks: SceneDirectorPick[];
  openingSceneId: string | null;
  jitteredStepHint: number;
}
