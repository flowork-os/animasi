import type { EpisodeLang } from '../eduAutoDirector.ts';

export type TourMomentKind = 'word_complete' | 'car_wash' | 'bridge_count' | 'pattern_train';

export type TourKind = 'az' | 'shapes';

export type TourMomentPhase =
  | 'idle'
  | 'word_celebrate'
  | 'washing'
  | 'bridge_building'
  | 'bridge_ready'
  | 'pattern_prompt'
  | 'pattern_done';

export interface TourPatternToken {
  id: string;
  labelId: string;
  labelEn: string;
  colorHex: string;
  shape: 'sphere' | 'cube' | 'cone' | 'star';
}

export interface TourWordRouteInfo {
  word: string;
  wordIndex: number;
  wordTotal: number;
  interludeSegmentIndex: number;
  interludeKinds: TourMomentKind[];
}

export interface TourLetterCheckpoint {
  letter: string;
  distAlongTour: number;
  wordLabel?: string;
  wordIndex?: number;
  colorHex?: string;
}

export interface TourMomentSpec {
  id: string;
  kind: TourMomentKind;
  segmentIndex: number;
  x: number;
  z: number;
  rotY: number;
  distAlongTour: number;
  segmentLength: number;
  triggerRadiusM: number;
  approachRadiusM: number;
  titleId: string;
  titleEn: string;
  promptId: string;
  promptEn: string;
  doneId: string;
  doneEn: string;
  wordLabel?: string;
  wordIndex?: number;
  wordTotal?: number;
  plankCount?: number;
  patternRule?: 'ABAB' | 'AABB' | 'ABC';
  patternSequence?: TourPatternToken[];
  patternAnswer?: TourPatternToken;
  patternWrong?: TourPatternToken;
}

export interface TourMomentsPlan {
  kind: TourKind;
  lang: EpisodeLang;
  runnerId: string;
  customAzInput?: string;
  customWords?: string[];
  triggerEveryNObjects?: number;
  totalTourDist: number;
  loopClosed: boolean;
  moments: TourMomentSpec[];
  letterCheckpoints?: TourLetterCheckpoint[];
  seed: number;
  seq: number;
}

export interface TourMomentEntryState {
  phase: TourMomentPhase;
  phaseElapsed: number;
  planksPlaced: number;
  lastPlankDropAt: number;
  completed: boolean;
  promptSpoken: boolean;
  doneSpoken: boolean;
}

export interface TourMomentRuntimeState {
  entries: Record<string, TourMomentEntryState>;
  spokenLetterIndices: number[];
  activeMomentId: string | null;
  lastLoopDist: number;
  loopCount: number;
}

export type TourMomentEvent =
  | { type: 'letter_checkpoint'; checkpoint: TourLetterCheckpoint; index: number }
  | { type: 'word_complete'; moment: TourMomentSpec; word: string }
  | { type: 'wash_enter'; moment: TourMomentSpec }
  | { type: 'wash_exit'; moment: TourMomentSpec }
  | { type: 'bridge_start'; moment: TourMomentSpec }
  | { type: 'bridge_plank_drop'; moment: TourMomentSpec; count: number; total: number }
  | { type: 'bridge_ready'; moment: TourMomentSpec }
  | { type: 'pattern_prompt'; moment: TourMomentSpec }
  | { type: 'pattern_correct'; moment: TourMomentSpec };

export interface TourMomentHudSnapshot {
  momentId: string;
  kind: TourMomentKind;
  phase: TourMomentPhase;
  lang: EpisodeLang;
  title: string;
  subtitle: string;
  progress: number;
  wordLabel?: string;
  wordIndex?: number;
  wordTotal?: number;
  planksPlaced?: number;
  plankTotal?: number;
  patternSequence?: TourPatternToken[];
  patternAnswer?: TourPatternToken;
  patternRevealed?: boolean;
}

export const WORD_COMPLETE_HOLD_SEC = 2.6;
export const BRIDGE_PLANK_COUNT = 5;
export const BRIDGE_PLANK_INTERVAL_SEC = 0.72;
export const BRIDGE_READY_HOLD_SEC = 0.65;
export const CAR_WASH_MIN_HOLD_SEC = 2.6;
export const PATTERN_HOLD_DONE_SEC = 2.2;
