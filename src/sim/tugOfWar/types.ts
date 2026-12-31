import type { EndCtaText, ShowGuessPrompt } from '../showEngagement.ts';

export type TugMatchFormat = 'duel' | 'tournament';
export type TugClashStyle = 'tug' | 'push';
export type TugPhase = 'intro_guess' | 'countdown' | 'clashing' | 'ko_slowmo' | 'match_over' | 'champion';
export type TugRoundStage = 'duel' | 'qf' | 'sf' | 'final';

export interface TugContenderSpec {
  id: string;
  assetId: string;
  label: string;
  colorHex: string;
  weightTons: number;
  torqueKn: number;
  grip: number;
  isHero: boolean;
}

export interface TugBracketMatch {
  index: number;
  stage: TugRoundStage;
  stageLabelId: string;
  stageLabelEn: string;
  leftIdx: number;
  rightIdx: number;
  winnerIdx: number | null;
}

export interface TugPlan {
  seed: number;
  mapId: string;
  lang: 'id' | 'en';
  format: TugMatchFormat;
  clashStyle: TugClashStyle;
  bridgeLength: number;
  bridgeWidth: number;
  winThresholdM: number;
  contenders: TugContenderSpec[];
  matches: TugBracketMatch[];
}

export interface TugSideState {
  contenderIdx: number;
  z: number;
  y: number;
  vy: number;
  falling: boolean;
  fallSpinX: number;
  fallSpinZ: number;
  force: number;
  slip01: number;
  wheelSpin: number;
  pitchRad: number;
  rollRad: number;
  damage01: number;
  surgeTimer: number;
}

export interface TugState {
  phase: TugPhase;
  elapsedSec: number;
  phaseElapsedSec: number;
  countdownTick: number;
  timeScale: number;
  cameraShake: number;
  matchCursor: number;
  matches: TugBracketMatch[];
  /** Negative favors left (-Z), positive favors right (+Z). Win at +/- winThresholdM. */
  markerZ: number;
  markerVz: number;
  left: TugSideState;
  right: TugSideState;
  lastWinnerSide: 'left' | 'right' | null;
  championIdx: number | null;
  calloutText: string;
  calloutColor: string;
  round: number;
}

export type TugEvent =
  | { type: 'countdown_tick'; value: 3 | 2 | 1 }
  | { type: 'match_start'; matchIndex: number; stage: TugRoundStage }
  | { type: 'power_surge'; side: 'left' | 'right' }
  | { type: 'match_ko'; winnerSide: 'left' | 'right'; winnerIdx: number }
  | { type: 'cliff_drop'; side: 'left' | 'right' }
  | { type: 'cliff_splash'; side: 'left' | 'right' }
  | { type: 'next_match'; matchIndex: number; stage: TugRoundStage }
  | { type: 'champion_crowned'; championIdx: number };

export interface TugHudBracketItem {
  index: number;
  stage: TugRoundStage;
  leftLabel: string;
  rightLabel: string;
  winnerLabel: string | null;
  active: boolean;
}

export interface TugHudSnapshot {
  lang: 'id' | 'en';
  format: TugMatchFormat;
  clashStyle: TugClashStyle;
  phase: TugPhase;
  stageLabel: string;
  matchNumber: number;
  totalMatches: number;
  left: {
    label: string;
    colorHex: string;
    weightTons: number;
    torqueKn: number;
    forcePct: number;
    slip01: number;
    damage01: number;
    isHero: boolean;
  };
  right: {
    label: string;
    colorHex: string;
    weightTons: number;
    torqueKn: number;
    forcePct: number;
    slip01: number;
    damage01: number;
    isHero: boolean;
  };
  /** 0 = left wins, 0.5 = tie, 1 = right wins */
  balance01: number;
  markerMeters: number;
  winThresholdM: number;
  countdownValue: number;
  slowMoActive: boolean;
  calloutText: string;
  calloutColor: string;
  championLabel: string | null;
  championColor: string | null;
  guessPrompt: ShowGuessPrompt | null;
  endCta: EndCtaText | null;
  bracket: TugHudBracketItem[];
}
