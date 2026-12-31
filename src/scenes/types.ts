export type TourSceneTag = 'edu' | 'action' | 'surprise' | 'recovery';

export type TourSceneTourKind = 'az' | 'shapes' | 'find_it';

export type TourSceneContextTag =
  | 'water_gap'
  | 'slope'
  | 'long_straight'
  | 'wide_flat'
  | 'mid_tour'
  | 'late_tour';

export interface TourSceneChainRule {
  afterSceneId: string;
  weightBoost: number;
}

export interface TourSceneManifest {
  schemaVersion: 1;
  id: string;
  labelId: string;
  labelEn: string;
  tags: TourSceneTag[];
  allowedTours: TourSceneTourKind[];
  durationSec: number;
  cooldownSec: number;
  maxPerEpisode: number;
  weight: number;
  requiresContext: TourSceneContextTag[];
  chainRules?: TourSceneChainRule[];
  adExclusionRadiusM: number;
  accentColor: string;
  hasCenterOverlay: boolean;
  supportsCustomQuiz?: boolean;
}
