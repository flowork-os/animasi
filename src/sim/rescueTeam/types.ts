import type { EndCtaText, ShowGuessPrompt } from '../showEngagement.ts';

export type RescueTeamPhase =
  | 'intro_guess'
  | 'countdown'
  | 'act1_alarm'
  | 'act2_rescue'
  | 'act3_wash'
  | 'finale'
  | 'done';

export interface RescueUnitSpec {
  index: number;
  role: 'fire' | 'ambulance' | 'police';
  assetId: string;
  labelId: string;
  labelEn: string;
  colorHex: string;
  laneX: number;
  cruiseSpeedMps: number;
  isFastest: boolean;
}

export interface RescueTeamPlan {
  seed: number;
  mapId: string;
  lang: 'id' | 'en';
  corridorHalfWidth: number;
  startZ: number;
  accidentZ: number;
  washZ: number;
  finishZ: number;
  victimAssetId: string;
  victimLabelId: string;
  victimLabelEn: string;
  victimColorHex: string;
  units: RescueUnitSpec[];
  fastestIndex: number;
  guessPrompt: ShowGuessPrompt;
  endCta: EndCtaText;
}

export interface RescueTeamUnitState {
  z: number;
  x: number;
  speed: number;
  arrived: boolean;
  sirenOn: boolean;
}

export interface RescueTeamState {
  phase: RescueTeamPhase;
  elapsedSec: number;
  phaseElapsedSec: number;
  countdownValue: 0 | 1 | 2 | 3;
  cameraShake: number;
  unitStates: RescueTeamUnitState[];
  victimZ: number;
  /** 1 = raging fire, 0 = fully extinguished by fire_truck */
  fireLevel: number;
  /** 0 = smoky/dirty, 1 = sparkling clean after foam_car_wash */
  washProgress: number;
  /** 0 = Act 1, 1 = Act 2, 2 = Act 3 */
  actIndex: 1 | 2 | 3;
  calloutText: string;
  calloutColor: string;
  arrivedOrder: number[];
}

export type RescueTeamEvent =
  | { type: 'intro_start' }
  | { type: 'countdown_tick'; value: 1 | 2 | 3 }
  | { type: 'alarm_dispatch' }
  | { type: 'unit_arrived'; unit: RescueUnitSpec; isFirst: boolean }
  | { type: 'fire_spray_start' }
  | { type: 'fire_extinguished' }
  | { type: 'wash_start' }
  | { type: 'wash_complete' }
  | { type: 'finale_start'; winner: RescueUnitSpec };

export interface RescueTeamChecklistItem {
  index: number;
  label: string;
  colorHex: string;
  role: 'fire' | 'ambulance' | 'police';
  arrived: boolean;
  isFirst: boolean;
}

export interface RescueTeamHudSnapshot {
  phase: RescueTeamPhase;
  actIndex: 1 | 2 | 3;
  actLabel: string;
  lang: 'id' | 'en';
  victimLabel: string;
  countdownValue: 0 | 1 | 2 | 3;
  firePct: number;
  washPct: number;
  calloutText: string;
  calloutColor: string;
  units: RescueTeamChecklistItem[];
  guessPrompt: ShowGuessPrompt | null;
  endCta: EndCtaText | null;
}
