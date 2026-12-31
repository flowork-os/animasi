import type { EndCtaText, ShowGuessPrompt } from '../showEngagement.ts';

export type SqueezeGateStyle = 'width_squeeze' | 'height_bar' | 'mixed';
export type SqueezeGatePhase =
  | 'intro_guess'
  | 'countdown'
  | 'approach'
  | 'pass'
  | 'bonk_slowmo'
  | 'finale'
  | 'done';

export type SqueezeRunResult = 'pending' | 'pass' | 'fail';

export interface SqueezeVehicleChoice {
  assetId: string;
  label: string;
  colorHex: string;
  /** Approximate realistic width in meters (side-to-side). */
  widthM: number;
  /** Approximate realistic height in meters (ground-to-roof). */
  heightM: number;
  /** Approximate realistic length in meters. */
  lengthM: number;
  topSpeed: number;
}

export interface SqueezeGateSpec {
  index: number;
  z: number;
  gapWidthM: number;
  gapHeightM: number;
  label: string;
}

export interface SqueezeContenderSpec {
  index: number;
  assetId: string;
  label: string;
  colorHex: string;
  widthM: number;
  heightM: number;
  lengthM: number;
  topSpeed: number;
  expectedPass: boolean;
  failReason: 'none' | 'too_wide' | 'too_tall';
  clearanceM: number;
}

export interface SqueezeGatePlan {
  seed: number;
  mapId: string;
  lang: 'id' | 'en';
  style: SqueezeGateStyle;
  corridorHalfWidth: number;
  corridorLength: number;
  startZ: number;
  gateZ: number;
  finishZ: number;
  gapWidthM: number;
  gapHeightM: number;
  gateSpec: SqueezeGateSpec;
  contenders: SqueezeContenderSpec[];
  guessPrompt: ShowGuessPrompt;
  endCta: EndCtaText;
}

export interface SqueezeGateState {
  phase: SqueezeGatePhase;
  elapsedSec: number;
  phaseElapsedSec: number;
  countdownLast: 0 | 1 | 2 | 3;
  timeScale: number;
  cameraShake: number;
  activeIndex: number;
  vehicleX: number;
  vehicleY: number;
  vehicleZ: number;
  vehicleSpeed: number;
  vehiclePitchRad: number;
  vehicleRollRad: number;
  vehicleYawOffsetRad: number;
  gateImpactFlash: number;
  swingAngleRad: number;
  results: SqueezeRunResult[];
  passCount: number;
  failCount: number;
  calloutText: string | null;
  calloutColor: string;
  calloutLeftSec: number;
  round: number;
}

export type SqueezeGateEvent =
  | { type: 'countdown_tick'; value: 1 | 2 | 3 }
  | { type: 'contender_launch'; index: number; assetId: string }
  | { type: 'gate_pass'; index: number; assetId: string; z: number }
  | { type: 'gate_bonk'; index: number; assetId: string; reason: 'too_wide' | 'too_tall'; z: number }
  | { type: 'finale_start'; passCount: number; totalCount: number };

export interface SqueezeChecklistItem {
  index: number;
  label: string;
  colorHex: string;
  result: SqueezeRunResult;
  active: boolean;
  failReason: 'none' | 'too_wide' | 'too_tall';
}

export interface SqueezeGateHudSnapshot {
  phase: SqueezeGatePhase;
  lang: 'id' | 'en';
  style: SqueezeGateStyle;
  activeIndex: number;
  totalCount: number;
  activeLabel: string;
  activeWidthM: number;
  activeHeightM: number;
  gapWidthM: number;
  gapHeightM: number;
  passCount: number;
  failCount: number;
  countdownValue: 0 | 1 | 2 | 3;
  slowMoActive: boolean;
  calloutText: string | null;
  calloutColor: string;
  checklist: SqueezeChecklistItem[];
  guessPrompt: ShowGuessPrompt | null;
  endCta: EndCtaText | null;
  round: number;
}
