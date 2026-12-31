import type { EndCtaText, ShowGuessPrompt } from '../showEngagement.ts';

export type EscapeChaserKind = 'boulder' | 'physics_ball';

export type EscapeHazardKind =
  | 'ramp'
  | 'trampoline'
  | 'wobble_bridge'
  | 'barrel_pack'
  | 'ring_gate';

export type EscapePhase = 'intro_guess' | 'countdown' | 'running' | 'slowmo' | 'finale';

export type EscapeRacerStatus = 'running' | 'crushed' | 'escaped';

export interface EscapeRacerPlan {
  slotIndex: number;
  assetId: string;
  label: string;
  colorHex: string;
  laneOffset: number;
  isHero: boolean;
  baseSpeed: number;
}

export interface EscapeHazardSpec {
  id: string;
  kind: EscapeHazardKind;
  laneOffset: number;
  z: number;
  length: number;
  width: number;
  height: number;
}

export interface EscapeRunPlan {
  seed: number;
  mapId: string;
  lang: 'id' | 'en';
  chaserKind: EscapeChaserKind;
  chaserRadius: number;
  roadHalfWidth: number;
  laneHalfWidth: number;
  finishZ: number;
  durationSec: number;
  racers: EscapeRacerPlan[];
  hazards: EscapeHazardSpec[];
}

export interface EscapeRacerState {
  slotIndex: number;
  x: number;
  y: number;
  z: number;
  vy: number;
  speed: number;
  boostTimer: number;
  pitchRad: number;
  rollRad: number;
  yawRad: number;
  wobblePhase: number;
  status: EscapeRacerStatus;
  finishRank: number;
  crushSpinVel: number;
  airborne: boolean;
}

export interface EscapeHazardState {
  id: string;
  hit: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotZ: number;
}

export interface EscapeChaserState {
  z: number;
  speed: number;
  spinAngle: number;
  bounceY: number;
}

export type EscapeEvent =
  | { type: 'countdown_tick'; value: 1 | 2 | 3 }
  | { type: 'escape_start' }
  | { type: 'ramp_launch'; slotIndex: number; kind: 'ramp' | 'trampoline' }
  | { type: 'ring_boost'; slotIndex: number }
  | { type: 'barrel_hit'; slotIndex: number }
  | { type: 'chaser_close'; gapMeters: number }
  | { type: 'racer_crushed'; slotIndex: number; isHero: boolean }
  | { type: 'racer_escaped'; slotIndex: number; rank: number }
  | { type: 'escape_finish'; survivors: number };

export interface EscapeRunState {
  round: number;
  phase: EscapePhase;
  elapsedSec: number;
  introLeft: number;
  countdownLeft: number;
  lastCountdownTick: number;
  timeScale: number;
  slowMoTimer: number;
  cameraShake: number;
  chaserCloseCooldown: number;
  calloutText: string;
  calloutColor: string;
  calloutTimer: number;
  racers: EscapeRacerState[];
  hazardStates: EscapeHazardState[];
  chaser: EscapeChaserState;
}

export interface EscapeRunHudStanding {
  slotIndex: number;
  label: string;
  colorHex: string;
  isHero: boolean;
  status: EscapeRacerStatus;
  rank: number;
  progress01: number;
}

export interface EscapeRunHudSnapshot {
  lang: 'id' | 'en';
  phase: EscapePhase;
  chaserKind: EscapeChaserKind;
  chaserGapMeters: number;
  chaserDanger01: number;
  countdownValue: 0 | 1 | 2 | 3;
  slowMoActive: boolean;
  heroRank: number;
  heroStatus: EscapeRacerStatus;
  heroProgress01: number;
  survivors: number;
  calloutText: string;
  calloutColor: string;
  guessPrompt: ShowGuessPrompt | null;
  endCta: EndCtaText | null;
  standings: EscapeRunHudStanding[];
}
