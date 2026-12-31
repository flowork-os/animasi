import type { EpisodeLang } from '../eduAutoDirector.ts';
import type { ConvoyOrderEpisodePlan } from './catalog.ts';
import type { ConvoySequenceMode } from './defs.ts';
import { computeWagonChainPoses, sampleTrailAtDistance, type FollowerPose } from './follower.ts';

export type ConvoyOrderPhase = 'INTRO' | 'DRIVE' | 'CELEBRATE' | 'DONE';

export const CONVOY_INTRO_SEC = 2.6;
export const CONVOY_CELEBRATE_SEC = 3.6;

export interface ConvoyOrderMachineState {
  phase: ConvoyOrderPhase;
  phaseElapsed: number;
  episodeElapsed: number;
  leaderDist: number;
  attachedCount: number;
  lastPickupAt: number;
  paused: boolean;
}

export type ConvoyOrderEvent =
  | { type: 'episode_enter' }
  | { type: 'item_pickup'; index: number; token: string; kind: 'number' | 'letter'; numericValue?: number }
  | { type: 'celebrate' }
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
  lang: EpisodeLang;
  leaderLabel: string;
  leaderEmoji: string;
  headline: string;
  nextToken: string | null;
  collectedTokens: string[];
  totalCount: number;
  progress: number;
}

const clamp01 = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : v);

export function createConvoyOrderMachine(): ConvoyOrderMachineState {
  return {
    phase: 'INTRO',
    phaseElapsed: 0,
    episodeElapsed: 0,
    leaderDist: 0,
    attachedCount: 0,
    lastPickupAt: -10,
    paused: false,
  };
}

export function startConvoyOrderMachine(): { state: ConvoyOrderMachineState; events: ConvoyOrderEvent[] } {
  return {
    state: createConvoyOrderMachine(),
    events: [{ type: 'episode_enter' }],
  };
}

export function stepConvoyOrderMachine(
  state: ConvoyOrderMachineState,
  plan: ConvoyOrderEpisodePlan,
  dt: number,
  speedMps = 12.8,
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
    next.leaderDist = Math.min(plan.finishGate.routeDist, next.leaderDist + speedMps * dt);
    while (
      next.attachedCount < plan.items.length &&
      next.leaderDist >= plan.items[next.attachedCount].routeDist
    ) {
      const item = plan.items[next.attachedCount];
      next.attachedCount += 1;
      next.lastPickupAt = next.episodeElapsed;
      events.push({
        type: 'item_pickup',
        index: item.index,
        token: item.token,
        kind: item.kind,
        numericValue: item.numericValue,
      });
    }
    if (next.leaderDist >= plan.finishGate.routeDist) {
      next.phase = 'CELEBRATE';
      next.phaseElapsed = 0;
      events.push({ type: 'celebrate' });
    }
    return { state: next, events };
  }

  if (next.phase === 'CELEBRATE' && next.phaseElapsed >= CONVOY_CELEBRATE_SEC) {
    next.phase = 'DONE';
    next.phaseElapsed = 0;
    events.push({ type: 'episode_done' });
  }
  return { state: next, events };
}

export function computeConvoyOrderPose(
  plan: ConvoyOrderEpisodePlan,
  state: ConvoyOrderMachineState,
): ConvoyOrderPose {
  const leader = sampleTrailAtDistance(plan.path, state.leaderDist);
  const wagons = computeWagonChainPoses(plan.path, state.leaderDist, state.attachedCount);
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
  if (state.phase === 'CELEBRATE' || state.phase === 'DONE') {
    headline = isId ? plan.praiseId : plan.praiseEn;
  } else if (state.phase === 'DRIVE') {
    if (nextItem) {
      headline = isId
        ? `Ambil ${nextItem.kind === 'letter' ? 'Huruf' : 'Angka'} ${nextItem.token}!`
        : `Pick up ${nextItem.kind === 'letter' ? 'Letter' : 'Number'} ${nextItem.token}!`;
    } else {
      headline = isId ? 'Menuju gerbang selesai!' : 'Heading to the finish gate!';
    }
  }
  return {
    active: true,
    phase: state.phase,
    sequenceMode: plan.sequenceMode,
    lang: plan.lang,
    leaderLabel: isId ? plan.leader.labelId : plan.leader.labelEn,
    leaderEmoji: plan.leader.emoji,
    headline,
    nextToken: nextItem?.token ?? null,
    collectedTokens: plan.items.slice(0, state.attachedCount).map((it) => it.token),
    totalCount: plan.items.length,
    progress: clamp01(state.leaderDist / Math.max(1, plan.finishGate.routeDist)),
  };
}
