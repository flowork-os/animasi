export type DominoPattern = 'curve_s' | 'spiral' | 'zigzag';
export type DominoPhase = 'countdown' | 'launch' | 'cascading' | 'finale_slowmo' | 'done';

export interface DominoBlockSpec {
  index: number;
  x: number;
  z: number;
  yawRad: number;
  colorHex: string;
  height: number;
  width: number;
  thickness: number;
  triggerTimeSec: number;
}

export interface DominoFinalePiece {
  index: number;
  kind: 'barrel_pack' | 'crate' | 'shape_block';
  homeX: number;
  homeY: number;
  homeZ: number;
  colorHex: string;
}

export interface DominoPlan {
  seed: number;
  mapId: string;
  lang: 'id' | 'en';
  pattern: DominoPattern;
  heroAssetId: string;
  heroLabel: string;
  dominoCount: number;
  arenaWidth: number;
  arenaLength: number;
  blocks: DominoBlockSpec[];
  finaleCenterX: number;
  finaleCenterZ: number;
  finalePieces: DominoFinalePiece[];
  startX: number;
  startZ: number;
  startYawRad: number;
  hitTimeSec: number;
  cascadeEndSec: number;
}

export interface DominoBlockState {
  angleRad: number;
  angVel: number;
  fallen: boolean;
  hitTriggered: boolean;
}

export interface DominoDebrisState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  rotX: number;
  rotZ: number;
}

export interface DominoState {
  phase: DominoPhase;
  elapsedSec: number;
  countdownLast: 0 | 1 | 2 | 3;
  timeScale: number;
  cameraShake: number;
  heroX: number;
  heroZ: number;
  heroYawRad: number;
  heroSpeed: number;
  heroBraked: boolean;
  fallenCount: number;
  activeWaveIdx: number;
  slowMoLeftSec: number;
  finaleFired: boolean;
  blocks: DominoBlockState[];
  debris: DominoDebrisState[];
  calloutText: string | null;
  calloutColor: string;
  calloutLeftSec: number;
  round: number;
}

export type DominoEvent =
  | { type: 'countdown_tick'; value: 1 | 2 | 3 }
  | { type: 'hero_launch' }
  | { type: 'domino_hit'; index: number; progress01: number; x: number; z: number }
  | { type: 'finale_boom'; x: number; z: number };

export interface DominoHudSnapshot {
  phase: DominoPhase;
  lang: 'id' | 'en';
  pattern: DominoPattern;
  heroLabel: string;
  fallenCount: number;
  totalCount: number;
  progress01: number;
  countdownValue: 0 | 1 | 2 | 3;
  calloutText: string | null;
  calloutColor: string;
  slowMoActive: boolean;
  round: number;
}
