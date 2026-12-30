import {
  NINJA_CLOSE_JUMP_HEIGHT,
  NINJA_LEAP_COOLDOWN_SEC,
  NINJA_LEAP_RANGE_MAX,
  NINJA_LEAP_RANGE_MIN,
  NINJA_MELEE_REACH,
} from './constants.ts';
import type { NinjaComboStep, NinjaJumpSlashFrame, NinjaLeapPhase } from './types.ts';

export function nextNinjaComboStep(prev: number): NinjaComboStep {
  if (prev < 0) return 0;
  return (((Math.floor(prev) + 1) % 3) as NinjaComboStep);
}

/** Smooth parabolic jump height peaking at peakHeight at progress = 0.5. */
export function computeNinjaLeapArcHeight(progress: number, peakHeight = 4.1): number {
  const t = Math.max(0, Math.min(1, progress));
  return 4 * peakHeight * t * (1 - t);
}

/**
 * Asymmetric action-game jump-slash envelope:
 * coil crouch -> explosive vault -> crisp hang-time apex -> snappy downward plunge slam -> heroic landing absorb.
 */
export function computeNinjaJumpSlashFrame(
  progress: number,
  peakHeight = NINJA_CLOSE_JUMP_HEIGHT,
  comboStep: NinjaComboStep = 0,
): NinjaJumpSlashFrame {
  const t = Math.max(0, Math.min(1, progress));
  let yOffset = 0;
  let phase: NinjaLeapPhase = 'coil';
  let bodyDipY = 0;
  let forwardBurst = 0;
  let spinYaw = 0;

  if (t < 0.14) {
    phase = 'coil';
    const u = t / 0.14;
    yOffset = 0;
    bodyDipY = -0.34 * Math.sin(u * Math.PI * 0.85);
    forwardBurst = 0.15;
  } else if (t < 0.42) {
    phase = 'ascend';
    const u = (t - 0.14) / 0.28;
    const easeOut = 1 - Math.pow(1 - u, 2.35);
    yOffset = peakHeight * easeOut * 0.94;
    bodyDipY = 0.08 * u;
    forwardBurst = 1.25;
  } else if (t < 0.58) {
    phase = 'apex';
    const u = (t - 0.42) / 0.16;
    yOffset = peakHeight * (0.94 + Math.sin(u * Math.PI) * 0.06);
    bodyDipY = 0.08;
    forwardBurst = 0.9;
  } else if (t < 0.84) {
    phase = 'plunge';
    const u = (t - 0.58) / 0.26;
    const easeIn = Math.pow(u, 1.85);
    yOffset = Math.max(0, peakHeight * 0.94 * (1 - easeIn));
    bodyDipY = 0.04 * (1 - u);
    forwardBurst = 1.55;
  } else {
    phase = 'recover';
    const u = (t - 0.84) / 0.16;
    yOffset = 0;
    bodyDipY = -0.32 * Math.sin(u * Math.PI);
    forwardBurst = 0.2 * (1 - u);
  }

  // Combo step 1 performs a crisp 360° mid-air spinning cleave during ascend/apex/plunge
  if (comboStep === 1 && t >= 0.14 && t <= 0.84) {
    const spinU = (t - 0.14) / 0.7;
    const easedSpin = spinU < 0.5 ? 2 * spinU * spinU : 1 - Math.pow(-2 * spinU + 2, 2) / 2;
    spinYaw = easedSpin * Math.PI * 2;
  }

  return {
    yOffset,
    phase,
    bodyDipY,
    forwardBurst,
    spinYaw,
    shouldTriggerImpact: t >= 0.64 && t <= 0.88,
    shouldTriggerTrail: t >= 0.16 && t <= 0.82,
  };
}

export function shouldNinjaLeap(
  distToTarget: number,
  elapsedSec: number,
  lastLeapAtSec: number,
  cooldownSec = NINJA_LEAP_COOLDOWN_SEC,
): boolean {
  return (
    distToTarget >= NINJA_LEAP_RANGE_MIN &&
    distToTarget <= NINJA_LEAP_RANGE_MAX &&
    elapsedSec - lastLeapAtSec >= cooldownSec
  );
}

export function canNinjaMeleeSlash(distToTarget: number, reach = NINJA_MELEE_REACH): boolean {
  return distToTarget <= reach;
}
