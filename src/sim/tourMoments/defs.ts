import type { EpisodeLang } from '../eduAutoDirector.ts';
import type { SceneMoodId } from '../sceneDirector/types.ts';

export type TourMomentKind =
  | 'word_complete'
  | 'car_wash'
  | 'bridge_count'
  | 'pattern_train'
  | 'color_splash'
  | 'garage_match'
  | 'shadow_stop'
  | 'sound_mystery'
  | 'traffic_light'
  | 'mud_pit'
  | 'animal_crossing'
  | 'rail_crossing'
  | 'jump_ramp_ring'
  | 'toll_gate_count';

export type TourKind = 'az' | 'shapes';

export type TourMomentPhase =
  | 'idle'
  | 'word_celebrate'
  | 'washing'
  | 'bridge_building'
  | 'bridge_ready'
  | 'pattern_prompt'
  | 'pattern_done'
  | 'color_splashing'
  | 'garage_prompt'
  | 'garage_done'
  | 'shadow_countdown'
  | 'shadow_reveal'
  | 'sound_countdown'
  | 'sound_reveal'
  | 'light_red'
  | 'light_green'
  | 'mud_splashing'
  | 'animal_waiting'
  | 'animal_clear'
  | 'rail_passing'
  | 'rail_clear'
  | 'jump_airborne'
  | 'jump_landed'
  | 'toll_counting'
  | 'toll_open';

export interface TourPatternToken {
  id: string;
  labelId: string;
  labelEn: string;
  colorHex: string;
  shape: 'sphere' | 'cube' | 'cone' | 'star';
}

export interface TourChoiceOption {
  id: string;
  labelId: string;
  labelEn: string;
  colorHex: string;
  emoji?: string;
  isCorrect: boolean;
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
  adExclusionRadiusM?: number;
  accentColor?: string;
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
  // Batch 1 scene plugin payloads
  colorHex?: string;
  colorNameId?: string;
  colorNameEn?: string;
  targetAssetId?: string;
  targetLabelId?: string;
  targetLabelEn?: string;
  targetEmoji?: string;
  hintId?: string;
  hintEn?: string;
  soundKind?: 'siren' | 'creature' | 'engine' | 'custom';
  sirenKind?: 'police_car' | 'fire_truck' | 'ambulance';
  customItemId?: string;
  choices?: TourChoiceOption[];
  // Batch 2 scene plugin payloads
  crossingAnimalId?: string;
  crossingCount?: number;
  wagonCount?: number;
  coinCount?: number;
}

export interface TourMomentsPlan {
  kind: TourKind;
  lang: EpisodeLang;
  runnerId: string;
  sceneMood?: SceneMoodId;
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
  countdownValue: number;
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
  | { type: 'pattern_correct'; moment: TourMomentSpec }
  | { type: 'color_splash_enter'; moment: TourMomentSpec; colorHex: string }
  | { type: 'color_splash_exit'; moment: TourMomentSpec }
  | { type: 'garage_prompt'; moment: TourMomentSpec }
  | { type: 'garage_match_done'; moment: TourMomentSpec }
  | { type: 'shadow_start'; moment: TourMomentSpec }
  | { type: 'shadow_tick'; moment: TourMomentSpec; value: 1 | 2 | 3 }
  | { type: 'shadow_reveal'; moment: TourMomentSpec }
  | { type: 'sound_start'; moment: TourMomentSpec }
  | { type: 'sound_tick'; moment: TourMomentSpec; value: 1 | 2 | 3 }
  | { type: 'sound_reveal'; moment: TourMomentSpec }
  | { type: 'light_red'; moment: TourMomentSpec }
  | { type: 'light_tick'; moment: TourMomentSpec; value: 1 | 2 | 3 }
  | { type: 'light_green'; moment: TourMomentSpec }
  | { type: 'mud_enter'; moment: TourMomentSpec }
  | { type: 'mud_exit'; moment: TourMomentSpec }
  | { type: 'animal_cross_start'; moment: TourMomentSpec }
  | { type: 'animal_cross_count'; moment: TourMomentSpec; count: number; total: number }
  | { type: 'animal_cross_done'; moment: TourMomentSpec }
  | { type: 'rail_gate_down'; moment: TourMomentSpec }
  | { type: 'rail_wagon_count'; moment: TourMomentSpec; count: number; total: number }
  | { type: 'rail_gate_up'; moment: TourMomentSpec }
  | { type: 'jump_launch'; moment: TourMomentSpec }
  | { type: 'jump_ring_pass'; moment: TourMomentSpec }
  | { type: 'toll_arrive'; moment: TourMomentSpec }
  | { type: 'toll_coin_count'; moment: TourMomentSpec; count: number; total: number }
  | { type: 'toll_gate_open'; moment: TourMomentSpec };

export interface TourMomentHudSnapshot {
  momentId: string;
  kind: TourMomentKind;
  phase: TourMomentPhase;
  lang: EpisodeLang;
  title: string;
  subtitle: string;
  progress: number;
  accentColor?: string;
  wordLabel?: string;
  wordIndex?: number;
  wordTotal?: number;
  planksPlaced?: number;
  plankTotal?: number;
  patternSequence?: TourPatternToken[];
  patternAnswer?: TourPatternToken;
  patternRevealed?: boolean;
  countdown?: number;
  choices?: TourChoiceOption[];
  revealedLabel?: string;
  revealedEmoji?: string;
  hint?: string;
  colorHex?: string;
  customItemId?: string;
}

export const WORD_COMPLETE_HOLD_SEC = 2.6;
export const BRIDGE_PLANK_COUNT = 5;
export const BRIDGE_PLANK_INTERVAL_SEC = 0.72;
export const BRIDGE_READY_HOLD_SEC = 0.65;
export const CAR_WASH_MIN_HOLD_SEC = 2.6;
export const PATTERN_HOLD_DONE_SEC = 2.2;
export const COLOR_SPLASH_HOLD_SEC = 2.4;
export const GARAGE_PROMPT_SEC = 2.8;
export const GARAGE_DONE_SEC = 2.1;
export const QUIZ_COUNTDOWN_SEC = 3.5;
export const SOUND_LISTEN_INTRO_SEC = 1.6;
export const SOUND_COUNTDOWN_SEC = 4.6;
export const QUIZ_REVEAL_HOLD_SEC = 3.4;
export const LIGHT_RED_SEC = 3.0;
export const LIGHT_GREEN_HOLD_SEC = 1.6;
export const MUD_PIT_HOLD_SEC = 2.6;
export const ANIMAL_CROSS_INTERVAL_SEC = 0.85;
export const ANIMAL_CLEAR_HOLD_SEC = 1.2;
export const RAIL_WAGON_INTERVAL_SEC = 0.68;
export const RAIL_CLEAR_HOLD_SEC = 1.1;
export const JUMP_AIR_SEC = 1.55;
export const JUMP_LAND_HOLD_SEC = 1.1;
export const TOLL_COIN_INTERVAL_SEC = 0.82;
export const TOLL_OPEN_HOLD_SEC = 1.4;
