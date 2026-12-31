import type { EpisodeLang } from '../eduAutoDirector.ts';
import type { ConcreteGarageTheme, GarageMatchEpisodePlan, GarageMatchRound } from './catalog.ts';
import type { GarageCtaKey } from './defs.ts';
import { GARAGE_PHASE_DURATIONS, computeGaragePoseFromPhase as computePoseImpl, type GarageMatchPhase, type GarageMatchPose } from './pose.ts';

export { GARAGE_PHASE_DURATIONS, type GarageMatchPhase, type GarageMatchPose };

export interface GarageMatchMachineState {
  roundIndex: number;
  roundCount: number;
  phase: GarageMatchPhase;
  phaseElapsed: number;
  episodeElapsed: number;
  lastCountdownTick: 0 | 1 | 2 | 3;
  paused: boolean;
}

export type GarageMatchEvent =
  | { type: 'round_enter'; roundIndex: number }
  | { type: 'cta_inspect'; roundIndex: number; bayIndex: number; ctaKey: GarageCtaKey }
  | { type: 'countdown_tick'; roundIndex: number; value: 1 | 2 | 3 }
  | { type: 'right_approach'; roundIndex: number; bayIndex: number }
  | { type: 'park_success'; roundIndex: number; bayIndex: number }
  | { type: 'episode_done' };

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
  countdownValue: 0 | 1 | 2 | 3;
  activeCtaKey: GarageCtaKey | null;
  bays: Array<{
    bayIndex: number;
    label: string;
    icon: string;
    colorHex: string;
    ctaKey: GarageCtaKey;
    ctaLabel: string;
    ctaIcon: string;
    ctaBadgeColor: string;
    state: 'idle' | 'visiting' | 'wrong' | 'right';
  }>;
  progress: number;
}

const TOTAL_ROUND_DURATION = Object.values(GARAGE_PHASE_DURATIONS).reduce((acc, v) => acc + v, 0);
const clamp01 = (v: number) => (v <= 0 ? 0 : v >= 1 ? 1 : v);

export function createGarageMatchMachine(roundCount: number): GarageMatchMachineState {
  return { roundIndex: 0, roundCount: Math.max(1, roundCount), phase: 'INTRO', phaseElapsed: 0, episodeElapsed: 0, lastCountdownTick: 0, paused: false };
}

export function startGarageMatchMachine(state: GarageMatchMachineState): { state: GarageMatchMachineState; events: GarageMatchEvent[] } {
  return {
    state: { ...state, roundIndex: 0, phase: 'INTRO', phaseElapsed: 0, episodeElapsed: 0, lastCountdownTick: 0 },
    events: [{ type: 'round_enter', roundIndex: 0 }],
  };
}

export function stepGarageMatchMachine(
  state: GarageMatchMachineState,
  round: GarageMatchRound | null,
  dt: number,
): { state: GarageMatchMachineState; events: GarageMatchEvent[] } {
  if (state.paused || state.phase === 'DONE' || dt <= 0 || !round) return { state, events: [] };
  const next: GarageMatchMachineState = { ...state, phaseElapsed: state.phaseElapsed + dt, episodeElapsed: state.episodeElapsed + dt };
  const events: GarageMatchEvent[] = [];

  if (next.phase === 'COUNTDOWN') {
    const p = clamp01(next.phaseElapsed / GARAGE_PHASE_DURATIONS.COUNTDOWN);
    const tick = (3 - Math.min(2, Math.floor(p * 3))) as 1 | 2 | 3;
    if (tick !== next.lastCountdownTick && p < 1) {
      next.lastCountdownTick = tick;
      events.push({ type: 'countdown_tick', roundIndex: next.roundIndex, value: tick });
    }
  }

  const dur = GARAGE_PHASE_DURATIONS[next.phase];
  if (next.phaseElapsed >= dur) {
    next.phaseElapsed -= dur;
    switch (next.phase) {
      case 'INTRO': next.phase = 'TRAVEL_0'; break;
      case 'TRAVEL_0': next.phase = 'INSPECT_0'; events.push({ type: 'cta_inspect', roundIndex: next.roundIndex, bayIndex: 0, ctaKey: round.bays[0].ctaKey }); break;
      case 'INSPECT_0': next.phase = 'TRAVEL_1'; break;
      case 'TRAVEL_1': next.phase = 'INSPECT_1'; events.push({ type: 'cta_inspect', roundIndex: next.roundIndex, bayIndex: 1, ctaKey: round.bays[1].ctaKey }); break;
      case 'INSPECT_1': next.phase = 'TRAVEL_2'; break;
      case 'TRAVEL_2': next.phase = 'INSPECT_2'; events.push({ type: 'cta_inspect', roundIndex: next.roundIndex, bayIndex: 2, ctaKey: round.bays[2].ctaKey }); break;
      case 'INSPECT_2': next.phase = 'COUNTDOWN'; next.lastCountdownTick = 3; events.push({ type: 'countdown_tick', roundIndex: next.roundIndex, value: 3 }); break;
      case 'COUNTDOWN': next.phase = 'TRAVEL_PARK'; next.lastCountdownTick = 0; events.push({ type: 'right_approach', roundIndex: next.roundIndex, bayIndex: round.correctBayIndex }); break;
      case 'TRAVEL_PARK': next.phase = 'PARK'; events.push({ type: 'park_success', roundIndex: next.roundIndex, bayIndex: round.correctBayIndex }); break;
      case 'PARK':
        next.phaseElapsed = 0;
        next.lastCountdownTick = 0;
        if (next.roundIndex + 1 < next.roundCount) {
          next.roundIndex += 1;
          next.phase = 'INTRO';
          events.push({ type: 'round_enter', roundIndex: next.roundIndex });
        } else {
          next.phase = 'DONE';
          events.push({ type: 'episode_done' });
        }
        break;
    }
  }
  return { state: next, events };
}

export function getGarageMatchEpisodeProgress(state: GarageMatchMachineState): number {
  return clamp01(state.episodeElapsed / Math.max(1, state.roundCount * TOTAL_ROUND_DURATION));
}

export function computeGarageMatchPose(round: GarageMatchRound, state: GarageMatchMachineState): GarageMatchPose {
  return computePoseImpl(round, state.phase, state.phaseElapsed);
}

export function buildGarageMatchHudSnapshot(
  plan: GarageMatchEpisodePlan,
  state: GarageMatchMachineState,
  round: GarageMatchRound,
  pose: GarageMatchPose,
): GarageMatchHudSnapshot {
  const isId = plan.lang === 'id';
  const visitingBay = pose.visitingBayIndex !== null ? round.bays[pose.visitingBayIndex] : null;
  const activeBay = round.bays[pose.baySuccessIndex ?? pose.visitingBayIndex ?? round.correctBayIndex] ?? round.bays[0];

  let headline = isId ? round.promptId : round.promptEn;
  if (pose.parked) headline = isId ? round.praiseId : round.praiseEn;
  else if (state.phase === 'COUNTDOWN') headline = isId ? 'Mana jawaban yang benar? 3 - 2 - 1!' : 'Which garage is right? 3 - 2 - 1!';
  else if (pose.inspecting && visitingBay) headline = isId ? visitingBay.ctaDisplayId : visitingBay.ctaDisplayEn;
  else if (pose.traveling && state.phase === 'TRAVEL_PARK') {
    const winBay = round.bays[round.correctBayIndex];
    headline = isId ? `Menuju ${winBay.ctaIcon} ${winBay.ctaLabel}!` : `Going to ${winBay.ctaIcon} ${winBay.ctaLabel}!`;
  } else if (pose.traveling && visitingBay) {
    headline = isId ? `Mencari ke lokasi ${visitingBay.ctaIcon} ${visitingBay.ctaLabel}...` : `Searching ${visitingBay.ctaIcon} ${visitingBay.ctaLabel} stop...`;
  }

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
    accentHex: pose.inspecting && visitingBay ? visitingBay.ctaBadgeColor : activeBay.colorHex,
    countdownValue: pose.countdownValue,
    activeCtaKey: pose.activeCtaKey,
    bays: round.bays.map((b) => ({
      bayIndex: b.bayIndex,
      label: isId ? b.labelId : b.labelEn,
      icon: b.icon,
      colorHex: b.colorHex,
      ctaKey: b.ctaKey,
      ctaLabel: b.ctaLabel,
      ctaIcon: b.ctaIcon,
      ctaBadgeColor: b.ctaBadgeColor,
      state: pose.bayAlertIndex === b.bayIndex ? 'wrong' : pose.baySuccessIndex === b.bayIndex ? 'right' : pose.visitingBayIndex === b.bayIndex ? 'visiting' : 'idle',
    })),
    progress: getGarageMatchEpisodeProgress(state),
  };
}
