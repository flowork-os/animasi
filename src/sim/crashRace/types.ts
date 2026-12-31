import type { EndCtaText, ShowGuessPrompt } from '../showEngagement.ts';
import type { CrashEduCategory, CrashEduHudPayload, CrashEduQuestion, CrashRaceVariant } from './eduTypes.ts';

export type CrashTrackStyle = 'mega_ramp' | 'circuit_chaos' | 'convoy_hazard';

export type CrashDamageStage = 'intact' | 'smoking' | 'burning' | 'exploded';

export type CrashRacePhase = 'intro_guess' | 'countdown' | 'racing' | 'crash_slowmo' | 'finale';

export type CrashHazardKind = 'ramp' | 'bridge_jump' | 'boulder' | 'barrel_pack' | 'oil_slick' | 'plugin_prop';

export interface CrashHazardSpec {
  id: string;
  z: number;
  laneX: number;
  kind: CrashHazardKind;
  width: number;
  height: number;
  /** Optional custom ramp/bridge length (defaults to `plan.rampLength`). */
  length?: number;
  /** Optional real plugin ID from `src/props/registry.generated.ts`. */
  propId?: string;
  /** Optional variant ID (e.g. letter/number/shape block variant). */
  variantId?: string;
  /** True for destructible/knockable obstacles that fly off when struck. */
  knockable?: boolean;
  /** True for solid heavy props that trigger big sparks/bounce damage. */
  heavy?: boolean;
}

export interface CrashHazardRuntime {
  id: string;
  hit: boolean;
  hitTimeSec: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  spinX: number;
  spinZ: number;
}

export interface CrashRacerPlan {
  slotIndex: number;
  assetId: string;
  label: string;
  laneOffset: number;
  colorHex: string;
  isHero: boolean;
  baseSpeed: number;
  /** Progress z where this racer suffers its scripted dramatic stunt (null = survivor). */
  crashTriggerZ: number | null;
  crashKind: 'flip_launch' | 'side_swipe' | 'barrel_roll' | 'none';
}

export interface CrashRacePlan {
  seed: number;
  mapId: string;
  lang: 'id' | 'en';
  trackStyle: CrashTrackStyle;
  trackLength: number;
  laneHalfWidth: number;
  roadHalfWidth: number;
  rampLength: number;
  racers: CrashRacerPlan[];
  hazards: CrashHazardSpec[];
  finishZ: number;
  durationSec: number;
  variant?: CrashRaceVariant;
  eduCategory?: CrashEduCategory;
  eduQuestions?: CrashEduQuestion[];
}

export interface CrashRacerState {
  slotIndex: number;
  assetId: string;
  label: string;
  colorHex: string;
  isHero: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  pitchRad: number;
  rollRad: number;
  yawRad: number;
  pitchVel: number;
  rollVel: number;
  yawVel: number;
  speed: number;
  airborne: boolean;
  damage: number;
  stage: CrashDamageStage;
  fireIntensity: number;
  wheelsLost: number;
  crashed: boolean;
  finished: boolean;
  finishTimeSec: number | null;
  stuntTriggered: boolean;
  impactFlash: number;
  rank: number;
  crashKind: CrashRacerPlan['crashKind'];
  turboTimer: number;
  eduCorrect: number;
  eduWrong: number;
  answeredCheckpoints: number[];
}

export type CrashEvent =
  | { type: 'countdown_tick'; value: 1 | 2 | 3 }
  | { type: 'race_start' }
  | { type: 'ramp_launch'; slotIndex: number; label: string }
  | { type: 'hazard_hit'; slotIndex: number; label: string; hazardId: string; propId?: string }
  | { type: 'crash_flip'; slotIndex: number; label: string; kind: CrashRacerPlan['crashKind'] }
  | { type: 'vehicle_smoking'; slotIndex: number; label: string }
  | { type: 'vehicle_burning'; slotIndex: number; label: string }
  | { type: 'vehicle_exploded'; slotIndex: number; label: string }
  | { type: 'rescue_enter' }
  | { type: 'race_finish'; winnerLabel: string; winnerSlot: number }
  | { type: 'edu_question'; questionIndex: number; prompt: string; audioUrl: string; phraseAudioUrl: string }
  | { type: 'edu_correct'; slotIndex: number; label: string; questionIndex: number; chosenLabel: string; audioUrl: string }
  | { type: 'edu_wrong'; slotIndex: number; label: string; questionIndex: number; chosenLabel: string; audioUrl: string };

export interface CrashRaceState {
  phase: CrashRacePhase;
  elapsedSec: number;
  simTimeSec: number;
  countdownLast: number;
  slowMoTimer: number;
  timeScale: number;
  focusSlotIndex: number;
  cameraShake: number;
  calloutText: string;
  calloutColor: string;
  calloutTimer: number;
  rescueActive: boolean;
  rescueProgress01: number;
  winnerSlot: number | null;
  winnerLabel: string;
  loopCount: number;
  announcedQuestions: number[];
  lastEduResult: 'none' | 'correct' | 'wrong';
  lastEduResultText: string;
  lastEduResultColor: string;
  racers: CrashRacerState[];
  hazardStates: CrashHazardRuntime[];
}

export interface CrashRaceHudSnapshot {
  phase: CrashRacePhase;
  trackStyle: CrashTrackStyle;
  lang: 'id' | 'en';
  countdownValue: number;
  slowMoActive: boolean;
  calloutText: string;
  calloutColor: string;
  rescueActive: boolean;
  winnerLabel: string;
  heroDamagePct: number;
  heroStage: CrashDamageStage;
  heroRank: number;
  standings: Array<{
    slotIndex: number;
    label: string;
    colorHex: string;
    isHero: boolean;
    stage: CrashDamageStage;
    damagePct: number;
    rank: number;
    progress01: number;
  }>;
  variant?: CrashRaceVariant;
  edu?: CrashEduHudPayload;
  guessPrompt?: ShowGuessPrompt | null;
  endCta?: EndCtaText | null;
}
