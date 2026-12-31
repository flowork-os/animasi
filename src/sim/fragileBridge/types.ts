import type { ShowGuessPrompt, EndCtaText } from '../showEngagement.ts';

export type BridgeSurfaceKind = 'water' | 'mud' | 'lava';

export type FragileBridgePhase =
  | 'intro_guess'
  | 'countdown'
  | 'approach'
  | 'crossing'
  | 'splash_slowmo'
  | 'wash_finish'
  | 'next_ready'
  | 'finale'
  | 'done';

export interface FragileBridgePlank {
  index: number;
  zStart: number;
  zEnd: number;
  zCenter: number;
  initialHp: number;
}

export interface FragileBridgeContender {
  index: number;
  assetId: string;
  labelId: string;
  labelEn: string;
  colorHex: string;
  weightKg: number;
  speedMps: number;
  /** Index of plank that breaks under this vehicle, or -1 if it survives cleanly to Car Wash. */
  breakPlankIndex: number;
  survives: boolean;
}

export interface FragileBridgePlan {
  seed: number;
  mapId: string;
  lang: 'id' | 'en';
  surfaceKind: BridgeSurfaceKind;
  surfaceColorHex: string;
  startZ: number;
  bridgeStartZ: number;
  bridgeEndZ: number;
  washZ: number;
  finishZ: number;
  bridgeHalfWidth: number;
  pitDepthM: number;
  planks: FragileBridgePlank[];
  contenders: FragileBridgeContender[];
  winnerIndex: number;
  guessPrompt: ShowGuessPrompt;
  endCta: EndCtaText;
}

export interface FragileBridgePlankState {
  hp: number;
  cracked: boolean;
  fallen: boolean;
  dropY: number;
  dropVel: number;
  tiltX: number;
  tiltZ: number;
  shake: number;
}

export interface FragileBridgeState {
  phase: FragileBridgePhase;
  elapsedSec: number;
  phaseElapsedSec: number;
  activeIndex: number;
  vehicleZ: number;
  vehicleY: number;
  vehiclePitch: number;
  vehicleRoll: number;
  vehicleSpeed: number;
  timeScale: number;
  cameraShake: number;
  countdownValue: 0 | 1 | 2 | 3;
  plankStates: FragileBridgePlankState[];
  results: Array<'pending' | 'pass' | 'splash'>;
  calloutText: string;
  calloutColor: string;
  calloutTimer: number;
  washedClean: boolean;
}

export type FragileBridgeEvent =
  | { type: 'intro_start' }
  | { type: 'countdown_tick'; value: 1 | 2 | 3 }
  | { type: 'run_start'; contender: FragileBridgeContender }
  | { type: 'plank_crack'; plankIndex: number }
  | { type: 'plank_break'; plankIndex: number; contender: FragileBridgeContender }
  | { type: 'splash_fall'; contender: FragileBridgeContender }
  | { type: 'wash_enter'; contender: FragileBridgeContender }
  | { type: 'contender_pass'; contender: FragileBridgeContender }
  | { type: 'finale_start'; surviveCount: number; splashCount: number };

export interface FragileBridgeChecklistItem {
  index: number;
  label: string;
  colorHex: string;
  result: 'pending' | 'pass' | 'splash';
  active: boolean;
}

export interface FragileBridgeHudSnapshot {
  phase: FragileBridgePhase;
  lang: 'id' | 'en';
  surfaceKind: BridgeSurfaceKind;
  activeLabel: string;
  activeWeightKg: number;
  countdownValue: 0 | 1 | 2 | 3;
  slowMoActive: boolean;
  calloutText: string;
  calloutColor: string;
  passCount: number;
  splashCount: number;
  intactPlanks: number;
  totalPlanks: number;
  checklist: FragileBridgeChecklistItem[];
  guessPrompt: ShowGuessPrompt | null;
  endCta: EndCtaText | null;
}
