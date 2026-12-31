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
  | 'toll_gate_count'
  | 'crane_drop'
  | 'pit_stop_refuel'
  | 'tunnel_surprise'
  | 'mystery_box_smash'
  | 'spot_the_impostor'
  | 'drive_thru_order'
  | 'hide_and_seek_peek'
  | 'size_gate'
  | 'ball_pit_drop'
  | 'drawbridge_boat'
  | 'speed_bump_bounce'
  | 'ice_slide_drift'
  | 'magnet_collect'
  | 'falling_boulder_dodge'
  | 'rocket_countdown'
  | 'delivery_dropoff'
  | 'billboard_flythrough'
  | 'squeeze_gate'
  | 'domino_chain'
  | 'fragile_bridge';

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
  | 'toll_open'
  | 'crane_dropping'
  | 'crane_landed'
  | 'pit_servicing'
  | 'pit_ready'
  | 'tunnel_inside'
  | 'tunnel_reveal'
  | 'mbox_approach'
  | 'mbox_reveal'
  | 'impostor_countdown'
  | 'impostor_reveal'
  | 'drive_thru_ordering'
  | 'drive_thru_done'
  | 'peek_countdown'
  | 'peek_reveal'
  | 'size_prompt'
  | 'size_done'
  | 'ball_splashing'
  | 'drawbridge_open'
  | 'drawbridge_ready'
  | 'bump_bouncing'
  | 'bump_done'
  | 'ice_drifting'
  | 'ice_done'
  | 'magnet_active'
  | 'magnet_done'
  | 'boulder_rolling'
  | 'boulder_done'
  | 'rocket_counting'
  | 'rocket_launched'
  | 'delivery_dropping'
  | 'delivery_done'
  | 'billboard_flying'
  | 'squeeze_countdown'
  | 'squeeze_pass'
  | 'domino_cascading'
  | 'domino_done'
  | 'fragile_crossing'
  | 'fragile_done';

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
  dropLabel?: string;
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

export * from './events.ts';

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

export * from './constants.ts';
