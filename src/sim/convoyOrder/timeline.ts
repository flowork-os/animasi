import type { EpisodeLang } from '../eduAutoDirector.ts';
import type { ConvoyOrderEpisodePlan, TrailSample } from './catalog.ts';
import { CONVOY_SPEED_MPS, WAGON_FIRST_OFFSET_M, WAGON_SPACING_M, type ConvoySequenceMode } from './defs.ts';
import { computeWagonChainPoses, type FollowerPose } from './follower.ts';
import {
  appendTrailBreadcrumb,
  CONVOY_GATE_RADIUS_M,
  CONVOY_PICKUP_RADIUS_M,
  stepFreeRoamLeader,
} from './freeRoam.ts';

export type ConvoyOrderPhase = 'INTRO' | 'DRIVE' | 'CELEBRATE' | 'COOLDOWN' | 'DONE';

export const CONVOY_INTRO_SEC = 3.0;
export const CONVOY_CELEBRATE_SEC = 4.2;
export const CONVOY_COOLDOWN_SEC = 1.6;

export interface ConvoyOrderMachineState {
  phase: ConvoyOrderPhase;
  phaseElapsed: number;
  episodeElapsed: number;
  leaderX: number;
  leaderZ: number;
  leaderRotY: number;
  trail: TrailSample[];
  leaderDist: number;
  attachedCount: number;
  lastPickupAt: number;
  paused: boolean;
}

export type ConvoyOrderEvent =
  | { type: 'episode_enter' }
  | { type: 'item_pickup'; index: number; token: string; kind: 'number' | 'letter'; numericValue?: number }
  | { type: 'celebrate' }
  | { type: 'cooldown_enter' }
  | { type: 'episode_done' };

export interface ConvoyOrderPose {
  leader: FollowerPose;
  speedNorm: number;
  wagons: FollowerPose[];
  pickupSnapIndex: number | null;
  pickupSnapAlpha: number;
  celebrating: boolean;
}

export interface ConvoyOrderHudSnapshot {
  active: boolean;
  phase: ConvoyOrderPhase;
  sequenceMode: ConvoySequenceMode;
  customWord?: string;
  customQueueIndex?: number;
  customQueueTotal?: number;
  lang: EpisodeLang;
  leaderLabel: string;
  leaderEmoji: string;
  headline: string;
  nextToken: string | null;
  allTokens: string[];
  collectedTokens: string[];
  totalCount: number;
  progress: number;
}

const clamp01 = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : v);

export function createConvoyOrderMachine(plan?: ConvoyOrderEpisodePlan): ConvoyOrderMachineState {
  const sx = plan?.spawn.x ?? 0;
  const sz = plan?.spawn.z ?? 0;
  const rotY = plan?.spawn.rotY ?? 0;
  return {
    phase: 'INTRO',
    phaseElapsed: 0,
    episodeElapsed: 0,
    leaderX: sx,
    leaderZ: sz,
    leaderRotY: rotY,
    trail: [{ x: sx, z: sz, rotY, dist: 0 }],
    leaderDist: 0,
    attachedCount: 0,
    lastPickupAt: -10,
    paused: false,
  };
}

export function startConvoyOrderMachine(
  plan?: ConvoyOrderEpisodePlan,
): { state: ConvoyOrderMachineState; events: ConvoyOrderEvent[] } {
  return {
    state: createConvoyOrderMachine(plan),
    events: [{ type: 'episode_enter' }],
  };
}

export function stepConvoyOrderMachine(
  state: ConvoyOrderMachineState,
  plan: ConvoyOrderEpisodePlan,
  dt: number,
  speedMps = CONVOY_SPEED_MPS,
): { state: ConvoyOrderMachineState; events: ConvoyOrderEvent[] } {
  if (state.paused || state.phase === 'DONE' || dt <= 0) return { state, events: [] };

  const events: ConvoyOrderEvent[] = [];
  const next: ConvoyOrderMachineState = {
    ...state,
    phaseElapsed: state.phaseElapsed + dt,
    episodeElapsed: state.episodeElapsed + dt,
  };

  if (next.phase === 'INTRO') {
    if (next.phaseElapsed >= CONVOY_INTRO_SEC) {
      next.phase = 'DRIVE';
      next.phaseElapsed = 0;
    }
    return { state: next, events };
  }

  if (next.phase === 'DRIVE') {
    const nextItem = next.attachedCount < plan.items.length ? plan.items[next.attachedCount] : null;
    const targetX = nextItem ? nextItem.x : plan.finishGate.x;
    const targetZ = nextItem ? nextItem.z : plan.finishGate.z;
    const steered = stepFreeRoamLeader({
      x: next.leaderX,
      z: next.leaderZ,
      rotY: next.leaderRotY,
      targetX,
      targetZ,
      speedMps,
      dt,
      elapsed: next.episodeElapsed,
      seed: plan.seed,
      weaveScale: nextItem ? 1 : 0.35,
    });
    next.leaderX = steered.x;
    next.leaderZ = steered.z;
    next.leaderRotY = steered.rotY;
    next.leaderDist += steered.stepDist;

    const keepBehind = WAGON_FIRST_OFFSET_M + plan.items.length * WAGON_SPACING_M + 14;
    next.trail = appendTrailBreadcrumb(
      next.trail,
      { x: next.leaderX, z: next.leaderZ, rotY: next.leaderRotY, dist: next.leaderDist },
      keepBehind,
    );

    if (nextItem && steered.distToTarget <= CONVOY_PICKUP_RADIUS_M) {
      next.attachedCount += 1;
      next.lastPickupAt = next.episodeElapsed;
      events.push({
        type: 'item_pickup',
        index: nextItem.index,
        token: nextItem.token,
        kind: nextItem.kind,
        numericValue: nextItem.numericValue,
      });
    } else if (!nextItem && steered.distToTarget <= CONVOY_GATE_RADIUS_M) {
      next.phase = 'CELEBRATE';
      next.phaseElapsed = 0;
      events.push({ type: 'celebrate' });
    }
    return { state: next, events };
  }

  if (next.phase === 'CELEBRATE' && next.phaseElapsed >= CONVOY_CELEBRATE_SEC) {
    next.phase = 'COOLDOWN';
    next.phaseElapsed = 0;
    events.push({ type: 'cooldown_enter' });
    return { state: next, events };
  }

  if (next.phase === 'COOLDOWN' && next.phaseElapsed >= CONVOY_COOLDOWN_SEC) {
    next.phase = 'DONE';
    next.phaseElapsed = 0;
    events.push({ type: 'episode_done' });
  }
  return { state: next, events };
}

export function computeConvoyOrderPose(
  state: ConvoyOrderMachineState,
): ConvoyOrderPose {
  const leader: FollowerPose = { x: state.leaderX, z: state.leaderZ, rotY: state.leaderRotY };
  const trailWithHead =
    state.trail.length > 0 && state.trail[state.trail.length - 1].dist >= state.leaderDist - 0.01
      ? state.trail
      : [...state.trail, { x: leader.x, z: leader.z, rotY: leader.rotY, dist: state.leaderDist }];
  const wagons = computeWagonChainPoses(trailWithHead, state.leaderDist, state.attachedCount);
  const sincePickup = state.episodeElapsed - state.lastPickupAt;
  const hasRecentPickup = state.attachedCount > 0 && sincePickup >= 0 && sincePickup < 0.45;
  return {
    leader,
    speedNorm: state.phase === 'DRIVE' ? 1 : 0,
    wagons,
    pickupSnapIndex: hasRecentPickup ? state.attachedCount - 1 : null,
    pickupSnapAlpha: hasRecentPickup ? clamp01(sincePickup / 0.45) : 1,
    celebrating: state.phase === 'CELEBRATE',
  };
}

export function buildConvoyOrderHudSnapshot(
  plan: ConvoyOrderEpisodePlan,
  state: ConvoyOrderMachineState,
): ConvoyOrderHudSnapshot {
  const isId = plan.lang === 'id';
  const nextItem = state.attachedCount < plan.items.length ? plan.items[state.attachedCount] : null;
  let headline = isId ? plan.introPromptId : plan.introPromptEn;
  if (state.phase === 'CELEBRATE' || state.phase === 'COOLDOWN' || state.phase === 'DONE') {
    headline = isId ? plan.praiseId : plan.praiseEn;
  } else if (state.phase === 'DRIVE') {
    if (nextItem) {
      headline = isId
        ? `Mencari ${nextItem.kind === 'letter' ? 'Huruf' : 'Angka'} ${nextItem.token}!`
        : `Searching for ${nextItem.kind === 'letter' ? 'Letter' : 'Number'} ${nextItem.token}!`;
    } else {
      headline = isId ? 'Menuju gerbang selesai!' : 'Heading to the finish gate!';
    }
  }
  return {
    active: true,
    phase: state.phase,
    sequenceMode: plan.sequenceMode,
    customWord: plan.customWord,
    customQueueIndex: plan.customQueueIndex,
    customQueueTotal: plan.customQueueTotal,
    lang: plan.lang,
    leaderLabel: isId ? plan.leader.labelId : plan.leader.labelEn,
    leaderEmoji: plan.leader.emoji,
    headline,
    nextToken: nextItem?.token ?? null,
    allTokens: plan.items.map((it) => it.token),
    collectedTokens: plan.items.slice(0, state.attachedCount).map((it) => it.token),
    totalCount: plan.items.length,
    progress: clamp01(state.attachedCount / Math.max(1, plan.items.length)),
  };
}
