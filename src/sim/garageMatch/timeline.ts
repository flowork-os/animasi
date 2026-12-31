import type { EpisodeLang } from '../eduAutoDirector.ts';
import { sampleHermiteSegment } from '../colorMode/index.ts';
import type { ConcreteGarageTheme, GarageMatchEpisodePlan, GarageMatchRound } from './catalog.ts';

export type GarageMatchPhase =
  | 'INTRO'
  | 'APPROACH_WRONG'
  | 'BOUNCE'
  | 'APPROACH_RIGHT'
  | 'PARK'
  | 'DONE';

export const GARAGE_PHASE_DURATIONS: Record<Exclude<GarageMatchPhase, 'DONE'>, number> = {
  INTRO: 2.2,
  APPROACH_WRONG: 2.8,
  BOUNCE: 1.5,
  APPROACH_RIGHT: 3.1,
  PARK: 2.6,
};

export interface GarageMatchMachineState {
  roundIndex: number;
  roundCount: number;
  phase: GarageMatchPhase;
  phaseElapsed: number;
  episodeElapsed: number;
  paused: boolean;
}

export type GarageMatchEvent =
  | { type: 'round_enter'; roundIndex: number }
  | { type: 'wrong_bounce'; roundIndex: number; bayIndex: number }
  | { type: 'right_approach'; roundIndex: number; bayIndex: number }
  | { type: 'park_success'; roundIndex: number; bayIndex: number }
  | { type: 'episode_done' };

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
  parked: boolean;
  bouncing: boolean;
  activeTargetBay: number;
}

export interface GarageMatchHudSnapshot {
  active: boolean;
  phase: GarageMatchPhase;
  theme: ConcreteGarageTheme;
  lang: EpisodeLang;
  roundIndex: number;
  roundCount: number;
  vehicleLabel: string;
  vehicleEmoji: string;
  headline: string;
  accentHex: string;
  bays: Array<{
    bayIndex: number;
    label: string;
    icon: string;
    colorHex: string;
    state: 'idle' | 'wrong' | 'right';
  }>;
  progress: number;
}

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function smooth01(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

export function createGarageMatchMachine(roundCount: number): GarageMatchMachineState {
  return {
    roundIndex: 0,
    roundCount: Math.max(1, roundCount),
    phase: 'INTRO',
    phaseElapsed: 0,
    episodeElapsed: 0,
    paused: false,
  };
}

export function startGarageMatchMachine(state: GarageMatchMachineState): {
  state: GarageMatchMachineState;
  events: GarageMatchEvent[];
} {
  return {
    state: { ...state, roundIndex: 0, phase: 'INTRO', phaseElapsed: 0, episodeElapsed: 0 },
    events: [{ type: 'round_enter', roundIndex: 0 }],
  };
}

export function stepGarageMatchMachine(
  state: GarageMatchMachineState,
  round: GarageMatchRound | null,
  dt: number,
): { state: GarageMatchMachineState; events: GarageMatchEvent[] } {
  if (state.paused || state.phase === 'DONE' || dt <= 0 || !round) {
    return { state, events: [] };
  }
  const next: GarageMatchMachineState = {
    ...state,
    phaseElapsed: state.phaseElapsed + dt,
    episodeElapsed: state.episodeElapsed + dt,
  };
  const events: GarageMatchEvent[] = [];
  const dur = GARAGE_PHASE_DURATIONS[next.phase];

  if (next.phaseElapsed >= dur) {
    next.phaseElapsed -= dur;
    if (next.phase === 'INTRO') {
      if (round.wrongBayIndex !== null) {
        next.phase = 'APPROACH_WRONG';
      } else {
        next.phase = 'APPROACH_RIGHT';
        events.push({ type: 'right_approach', roundIndex: next.roundIndex, bayIndex: round.correctBayIndex });
      }
    } else if (next.phase === 'APPROACH_WRONG') {
      next.phase = 'BOUNCE';
      events.push({ type: 'wrong_bounce', roundIndex: next.roundIndex, bayIndex: round.wrongBayIndex ?? 0 });
    } else if (next.phase === 'BOUNCE') {
      next.phase = 'APPROACH_RIGHT';
      events.push({ type: 'right_approach', roundIndex: next.roundIndex, bayIndex: round.correctBayIndex });
    } else if (next.phase === 'APPROACH_RIGHT') {
      next.phase = 'PARK';
      events.push({ type: 'park_success', roundIndex: next.roundIndex, bayIndex: round.correctBayIndex });
    } else if (next.phase === 'PARK') {
      if (next.roundIndex + 1 < next.roundCount) {
        next.roundIndex += 1;
        next.phase = 'INTRO';
        next.phaseElapsed = 0;
        events.push({ type: 'round_enter', roundIndex: next.roundIndex });
      } else {
        next.phase = 'DONE';
        next.phaseElapsed = 0;
        events.push({ type: 'episode_done' });
      }
    }
  }
  return { state: next, events };
}

export function getGarageMatchEpisodeProgress(state: GarageMatchMachineState): number {
  const avgRoundSec = 10.6;
  return clamp01(state.episodeElapsed / Math.max(1, state.roundCount * avgRoundSec));
}

export function computeGarageMatchPose(
  round: GarageMatchRound,
  state: GarageMatchMachineState,
): GarageMatchPose {
  const p = state.phase === 'DONE' ? 1 : clamp01(state.phaseElapsed / GARAGE_PHASE_DURATIONS[state.phase]);
  const e = smooth01(p);
  const doorOpenFactors = round.bays.map(() => 0);
  const wrongBay = round.wrongBayIndex !== null ? round.bays[round.wrongBayIndex] : null;
  const rightBay = round.bays[round.correctBayIndex];
  const bounceSpot = wrongBay ? { x: wrongBay.bayX * 0.65, z: 5.2 } : { x: round.startX, z: round.startZ };

  if (state.phase === 'INTRO') {
    return { x: round.startX, z: round.startZ, rotY: round.startHeadingRad, pitchRad: 0, rollRad: 0, hopY: 0, speedNorm: 0.04, doorOpenFactors, bayAlertIndex: null, baySuccessIndex: null, parked: false, bouncing: false, activeTargetBay: round.correctBayIndex };
  }
  if (state.phase === 'APPROACH_WRONG' && wrongBay) {
    const pt = sampleHermiteSegment({ x: round.startX, z: round.startZ }, 0, { x: wrongBay.bayX, z: wrongBay.bayZ + 6.4 }, 0, e);
    return { x: pt.x, z: pt.z, rotY: pt.rotY, pitchRad: -0.02 * Math.sin(p * Math.PI), rollRad: 0, hopY: 0, speedNorm: 0.45 + Math.sin(p * Math.PI) * 0.35, doorOpenFactors, bayAlertIndex: null, baySuccessIndex: null, parked: false, bouncing: false, activeTargetBay: wrongBay.bayIndex };
  }
  if (state.phase === 'BOUNCE' && wrongBay) {
    const frontZ = wrongBay.bayZ + 6.4;
    const shake = Math.sin(p * Math.PI * 5) * (1 - p);
    return { x: wrongBay.bayX + (bounceSpot.x - wrongBay.bayX) * e, z: frontZ + (bounceSpot.z - frontZ) * e, rotY: shake * 0.14, pitchRad: Math.sin(p * Math.PI) * 0.12, rollRad: shake * 0.08, hopY: Math.sin(p * Math.PI) * 0.65, speedNorm: 0.35 * (1 - p), doorOpenFactors, bayAlertIndex: wrongBay.bayIndex, baySuccessIndex: null, parked: false, bouncing: true, activeTargetBay: wrongBay.bayIndex };
  }
  if (state.phase === 'APPROACH_RIGHT') {
    const pt = sampleHermiteSegment(wrongBay ? bounceSpot : { x: round.startX, z: round.startZ }, 0, { x: rightBay.parkX, z: rightBay.parkZ + 1.2 }, 0, e);
    doorOpenFactors[rightBay.bayIndex] = smooth01(clamp01((p - 0.12) / 0.52));
    return { x: pt.x, z: pt.z, rotY: pt.rotY, pitchRad: -0.015 * Math.sin(p * Math.PI), rollRad: 0, hopY: 0, speedNorm: Math.max(0.08, 0.55 * (1 - p * 0.72)), doorOpenFactors, bayAlertIndex: null, baySuccessIndex: rightBay.bayIndex, parked: false, bouncing: false, activeTargetBay: rightBay.bayIndex };
  }
  doorOpenFactors[rightBay.bayIndex] = 1;
  return { x: rightBay.parkX, z: rightBay.parkZ + 1.2, rotY: 0, pitchRad: 0, rollRad: 0, hopY: Math.sin(Math.min(1, p * 2.5) * Math.PI) * 0.18, speedNorm: 0, doorOpenFactors, bayAlertIndex: null, baySuccessIndex: rightBay.bayIndex, parked: true, bouncing: false, activeTargetBay: rightBay.bayIndex };
}

export function buildGarageMatchHudSnapshot(
  plan: GarageMatchEpisodePlan,
  state: GarageMatchMachineState,
  round: GarageMatchRound,
  pose: GarageMatchPose,
): GarageMatchHudSnapshot {
  const isId = plan.lang === 'id';
  const headline = pose.bouncing
    ? (isId ? round.wrongId : round.wrongEn)
    : pose.parked
      ? (isId ? round.praiseId : round.praiseEn)
      : (isId ? round.promptId : round.promptEn);
  const activeBay = round.bays[pose.baySuccessIndex ?? round.correctBayIndex] ?? round.bays[0];

  return {
    active: true,
    phase: state.phase,
    theme: round.theme,
    lang: plan.lang,
    roundIndex: state.roundIndex,
    roundCount: state.roundCount,
    vehicleLabel: isId ? round.vehicle.labelId : round.vehicle.labelEn,
    vehicleEmoji: round.vehicle.emoji,
    headline,
    accentHex: pose.bouncing ? '#f43f5e' : activeBay.colorHex,
    bays: round.bays.map((b) => ({
      bayIndex: b.bayIndex,
      label: isId ? b.labelId : b.labelEn,
      icon: b.icon,
      colorHex: b.colorHex,
      state: pose.bayAlertIndex === b.bayIndex ? 'wrong' : pose.baySuccessIndex === b.bayIndex ? 'right' : 'idle',
    })),
    progress: getGarageMatchEpisodeProgress(state),
  };
}
