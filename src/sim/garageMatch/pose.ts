import { sampleHermiteSegment } from '../colorMode/index.ts';
import type { GarageMatchRound } from './catalog.ts';
import type { GarageCtaKey } from './defs.ts';

export type GarageMatchPhase =
  | 'INTRO' | 'TRAVEL_0' | 'INSPECT_0' | 'TRAVEL_1' | 'INSPECT_1'
  | 'TRAVEL_2' | 'INSPECT_2' | 'COUNTDOWN' | 'TRAVEL_PARK' | 'PARK' | 'DONE';

export const GARAGE_PHASE_DURATIONS: Record<Exclude<GarageMatchPhase, 'DONE'>, number> = {
  INTRO: 2.8, TRAVEL_0: 2.6, INSPECT_0: 3.3, TRAVEL_1: 2.9, INSPECT_1: 3.3,
  TRAVEL_2: 2.9, INSPECT_2: 3.3, COUNTDOWN: 3.0, TRAVEL_PARK: 2.5, PARK: 3.4,
};

export interface GarageMatchPose {
  x: number;
  z: number;
  rotY: number;
  pitchRad: number;
  rollRad: number;
  hopY: number;
  speedNorm: number;
  doorOpenFactors: number[];
  bayAlertIndex: number | null;
  baySuccessIndex: number | null;
  visitingBayIndex: number | null;
  activeCtaKey: GarageCtaKey | null;
  countdownValue: 0 | 1 | 2 | 3;
  parked: boolean;
  bouncing: boolean;
  traveling: boolean;
  inspecting: boolean;
  activeTargetBay: number;
}

const clamp01 = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : v);
const smooth01 = (t: number) => {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
};
const facePointRot = (fromX: number, fromZ: number, toX: number, toZ: number) =>
  Math.atan2(-(toX - fromX), -(toZ - fromZ));

function basePose(doorOpenFactors: number[]): GarageMatchPose {
  return {
    x: 0, z: 0, rotY: 0, pitchRad: 0, rollRad: 0, hopY: 0, speedNorm: 0,
    doorOpenFactors, bayAlertIndex: null, baySuccessIndex: null, visitingBayIndex: null,
    activeCtaKey: null, countdownValue: 0, parked: false, bouncing: false,
    traveling: false, inspecting: false, activeTargetBay: 0,
  };
}

/**
 * Computes exact vehicle pose, heading, suspension bob, door openings,
 * and active CTA focus for the adventure-route parking state machine.
 */
export function computeGaragePoseFromPhase(
  round: GarageMatchRound,
  phase: GarageMatchPhase,
  phaseElapsed: number,
): GarageMatchPose {
  const p = phase === 'DONE' ? 1 : clamp01(phaseElapsed / GARAGE_PHASE_DURATIONS[phase]);
  const e = smooth01(p);
  const doorOpenFactors = round.bays.map(() => 0);
  const out = basePose(doorOpenFactors);
  const b0 = round.bays[0];
  const b2 = round.bays[2];
  const rightBay = round.bays[round.correctBayIndex] ?? b0;

  if (phase === 'INTRO') {
    return { ...out, x: round.startX, z: round.startZ, rotY: round.startHeadingRad, hopY: Math.sin(p * Math.PI * 2) * 0.04, speedNorm: 0.06 };
  }

  if (phase === 'TRAVEL_0' || phase === 'TRAVEL_1' || phase === 'TRAVEL_2') {
    const idx = phase === 'TRAVEL_0' ? 0 : phase === 'TRAVEL_1' ? 1 : 2;
    const toBay = round.bays[idx] ?? b0;
    const fromPos = idx === 0 ? { x: round.startX, z: round.startZ } : { x: round.bays[idx - 1].inspectX, z: round.bays[idx - 1].inspectZ };
    const fromH = idx === 0 ? round.startHeadingRad : round.bays[idx - 1].approachHeadingRad + Math.PI;
    const pt = sampleHermiteSegment(fromPos, fromH, { x: toBay.inspectX, z: toBay.inspectZ }, toBay.approachHeadingRad, e);
    return { ...out, x: pt.x, z: pt.z, rotY: pt.rotY, pitchRad: -0.02 * Math.sin(p * Math.PI), speedNorm: 0.58 + Math.sin(p * Math.PI) * 0.36, visitingBayIndex: idx, activeCtaKey: toBay.ctaKey, traveling: true, activeTargetBay: idx };
  }

  if (phase === 'INSPECT_0' || phase === 'INSPECT_1' || phase === 'INSPECT_2') {
    const idx = phase === 'INSPECT_0' ? 0 : phase === 'INSPECT_1' ? 1 : 2;
    const bay = round.bays[idx] ?? b0;
    return { ...out, x: bay.inspectX, z: bay.inspectZ, rotY: facePointRot(bay.inspectX, bay.inspectZ, bay.bayX, bay.bayZ), rollRad: Math.sin(p * Math.PI * 2) * 0.025, hopY: Math.sin(Math.min(1, p * 2.4) * Math.PI) * 0.14, speedNorm: 0.04, visitingBayIndex: idx, activeCtaKey: bay.ctaKey, inspecting: true, activeTargetBay: idx };
  }

  if (phase === 'COUNTDOWN') {
    const countdownValue = (3 - Math.min(2, Math.floor(p * 3))) as 1 | 2 | 3;
    return { ...out, x: b2.inspectX, z: b2.inspectZ, rotY: facePointRot(b2.inspectX, b2.inspectZ, b2.bayX, b2.bayZ), pitchRad: Math.sin(p * Math.PI * 6) * 0.025, rollRad: Math.sin(p * Math.PI * 4) * 0.03, hopY: Math.abs(Math.sin(p * Math.PI * 3)) * 0.18, speedNorm: 0.08, countdownValue, activeTargetBay: round.correctBayIndex };
  }

  const parkRotY = facePointRot(rightBay.inspectX, rightBay.inspectZ, rightBay.bayX, rightBay.bayZ);
  if (phase === 'TRAVEL_PARK') {
    if (round.correctBayIndex === 2) {
      doorOpenFactors[rightBay.bayIndex] = smooth01(clamp01(p / 0.55));
      return { ...out, x: b2.inspectX + (rightBay.parkX - b2.inspectX) * e, z: b2.inspectZ + (rightBay.parkZ - b2.inspectZ) * e, rotY: parkRotY, pitchRad: -0.015 * Math.sin(p * Math.PI), speedNorm: Math.max(0.08, 0.45 * (1 - p * 0.65)), baySuccessIndex: rightBay.bayIndex, visitingBayIndex: rightBay.bayIndex, activeCtaKey: rightBay.ctaKey, traveling: true, activeTargetBay: rightBay.bayIndex };
    }
    const pt = sampleHermiteSegment({ x: b2.inspectX, z: b2.inspectZ }, b2.approachHeadingRad + Math.PI, { x: rightBay.parkX, z: rightBay.parkZ }, parkRotY, e);
    doorOpenFactors[rightBay.bayIndex] = smooth01(clamp01((p - 0.18) / 0.52));
    return { ...out, x: pt.x, z: pt.z, rotY: pt.rotY, pitchRad: -0.02 * Math.sin(p * Math.PI), speedNorm: Math.max(0.12, 0.72 * (1 - p * 0.65)), baySuccessIndex: rightBay.bayIndex, visitingBayIndex: rightBay.bayIndex, activeCtaKey: rightBay.ctaKey, traveling: true, activeTargetBay: rightBay.bayIndex };
  }

  doorOpenFactors[rightBay.bayIndex] = 1;
  return { ...out, x: rightBay.parkX, z: rightBay.parkZ, rotY: parkRotY, hopY: Math.sin(Math.min(1, p * 2.5) * Math.PI) * 0.18, baySuccessIndex: rightBay.bayIndex, visitingBayIndex: rightBay.bayIndex, activeCtaKey: rightBay.ctaKey, parked: true, activeTargetBay: rightBay.bayIndex };
}
