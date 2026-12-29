/**
 * Pure kinematics helpers for aircraft (propeller, jet, helicopter) and marine vessels (kapal_laut).
 * Zero Three.js dependency so all curves and sign conventions are unit-testable.
 */

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export interface AircraftMotionInput {
  assetId: string;
  speed: number;
  basePitch: number;
  baseRoll: number;
  isFlown: boolean;
  altitudeAboveGround: number;
  clockSec: number;
  phaseSeed?: number;
}

export interface AircraftMotionOutput {
  pitch: number;
  roll: number;
  hoverOffsetY: number;
  mainPropRate: number;
  tailPropRate: number;
}

export function computeAircraftMotion(input: AircraftMotionInput): AircraftMotionOutput {
  const phase = input.phaseSeed ?? 0;
  const absSpd = Math.abs(input.speed);
  const airborne = input.altitudeAboveGround > 1.2 || input.isFlown;
  const t = input.clockSec;

  if (input.assetId === 'helicopter') {
    const hoverAmp = airborne ? 0.14 : 0.0;
    const hoverOffsetY = Math.sin(t * 2.1 + phase) * hoverAmp + Math.sin(t * 4.7 + phase * 1.3) * hoverAmp * 0.25;
    // Slight forward nose-down pitch as helicopter builds forward speed
    const cruisePitch = airborne ? -clamp(absSpd / 45, 0, 0.14) : 0;
    const turbPitch = airborne ? Math.sin(t * 1.9 + phase) * 0.025 : 0;
    const turbRoll = airborne ? Math.cos(t * 1.55 + phase * 1.4) * 0.032 : 0;
    const spool = input.isFlown ? 16 + Math.min(18, absSpd * 0.55) : airborne ? 19 : 5.5;
    return {
      pitch: clamp(input.basePitch + cruisePitch + turbPitch, -0.45, 0.45),
      roll: clamp(input.baseRoll + turbRoll, -0.55, 0.55),
      hoverOffsetY,
      mainPropRate: spool,
      tailPropRate: spool * 1.8,
    };
  }

  if (input.assetId === 'light_jet') {
    const hoverOffsetY = airborne ? Math.sin(t * 1.7 + phase) * 0.08 : 0;
    const turbPitch = airborne ? Math.sin(t * 2.6 + phase) * 0.015 : 0;
    const turbRoll = airborne ? Math.cos(t * 2.1 + phase) * 0.022 : 0;
    return {
      pitch: clamp(input.basePitch + turbPitch, -0.55, 0.55),
      roll: clamp(input.baseRoll + turbRoll, -0.78, 0.78),
      hoverOffsetY,
      mainPropRate: 0,
      tailPropRate: 0,
    };
  }

  // prop_plane
  const hoverOffsetY = airborne ? Math.sin(t * 1.9 + phase) * 0.11 : 0;
  const turbPitch = airborne ? Math.sin(t * 2.2 + phase) * 0.02 : 0;
  const turbRoll = airborne ? Math.cos(t * 1.75 + phase * 1.2) * 0.03 : 0;
  const spool = input.isFlown ? 14 + Math.min(26, absSpd * 0.65) : airborne ? 22 : 4.2;
  return {
    pitch: clamp(input.basePitch + turbPitch, -0.48, 0.48),
    roll: clamp(input.baseRoll + turbRoll, -0.65, 0.65),
    hoverOffsetY,
    mainPropRate: spool,
    tailPropRate: 0,
  };
}

export interface BoatMotionInput {
  speed: number;
  basePitch: number;
  baseRoll: number;
  clockSec: number;
  phaseSeed?: number;
}

export interface BoatMotionOutput {
  pitch: number;
  roll: number;
  heaveY: number;
  radarRate: number;
  propRate: number;
}

export function computeBoatMotion(input: BoatMotionInput): BoatMotionOutput {
  const p = input.phaseSeed ?? 0;
  const t = input.clockSec;
  const absSpd = Math.abs(input.speed);

  // Dual-frequency ocean swell gives natural non-robotic pitch/roll/heave
  const swellHeave = Math.sin(t * 1.85 + p) * 0.11 + Math.sin(t * 3.15 + p * 1.7) * 0.04;
  const swellPitch = Math.sin(t * 1.65 + p + 0.5) * 0.028 + Math.sin(t * 2.9 + p) * 0.01;
  const swellRoll = Math.sin(t * 1.35 + p * 1.3) * 0.042 + Math.cos(t * 2.35 + p) * 0.015;

  // Planing bow-rise when accelerating forward
  const bowRise = clamp(input.speed * 0.0032, -0.04, 0.075);

  return {
    pitch: clamp(input.basePitch * 0.55 + bowRise + swellPitch, -0.25, 0.25),
    roll: clamp(input.baseRoll * 0.55 + swellRoll, -0.32, 0.32),
    heaveY: swellHeave,
    radarRate: 2.8,
    propRate: 4.0 + Math.min(24, absSpd * 0.9),
  };
}
