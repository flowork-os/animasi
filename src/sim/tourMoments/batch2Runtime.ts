import type { EpisodeLang } from '../eduAutoDirector.ts';
import {
  ANIMAL_CLEAR_HOLD_SEC,
  ANIMAL_CROSS_INTERVAL_SEC,
  JUMP_AIR_SEC,
  JUMP_LAND_HOLD_SEC,
  MUD_PIT_HOLD_SEC,
  RAIL_CLEAR_HOLD_SEC,
  RAIL_WAGON_INTERVAL_SEC,
  TOLL_COIN_INTERVAL_SEC,
  TOLL_OPEN_HOLD_SEC,
  type TourMomentEntryState,
  type TourMomentEvent,
  type TourMomentHudSnapshot,
  type TourMomentSpec,
} from './defs.ts';

export interface Batch2StepOutput {
  handled: boolean;
  speedMult: number;
  active: boolean;
  mudWiggle: number;
  jumpY: number;
  hud: TourMomentHudSnapshot | null;
}

export function stepBatch2Moment(
  m: TourMomentSpec,
  e: TourMomentEntryState,
  lang: EpisodeLang,
  dist: number,
  inRouteWindow: boolean,
  dt: number,
  events: TourMomentEvent[],
): Batch2StepOutput {
  const isId = lang === 'id';
  const none: Batch2StepOutput = { handled: true, speedMult: 1, active: false, mudWiggle: 0, jumpY: 0, hud: null };

  if (m.kind === 'mud_pit') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.triggerRadiusM + 1.5) {
      e.phase = 'mud_splashing'; e.phaseElapsed = 0; e.promptSpoken = true;
      events.push({ type: 'mud_enter', moment: m });
    }
    if (e.phase === 'mud_splashing') {
      e.phaseElapsed += dt;
      const prog = Math.min(1, e.phaseElapsed / MUD_PIT_HOLD_SEC);
      const done = e.phaseElapsed >= MUD_PIT_HOLD_SEC;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: done ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: prog, accentColor: '#b45309',
      };
      if (done) {
        e.phase = 'idle'; e.completed = true; e.doneSpoken = true;
        events.push({ type: 'mud_exit', moment: m });
      }
      return { handled: true, speedMult: 0.36, active: true, mudWiggle: Math.sin(prog * Math.PI) * 1.15, jumpY: 0, hud };
    }
    return none;
  }

  if (m.kind === 'animal_crossing' || m.kind === 'rail_crossing' || m.kind === 'toll_gate_count') {
    const isAnimal = m.kind === 'animal_crossing';
    const isRail = m.kind === 'rail_crossing';
    const total = isAnimal ? (m.crossingCount ?? 3) : isRail ? (m.wagonCount ?? 5) : (m.coinCount ?? 3);
    const interval = isAnimal ? ANIMAL_CROSS_INTERVAL_SEC : isRail ? RAIL_WAGON_INTERVAL_SEC : TOLL_COIN_INTERVAL_SEC;
    const clearHold = isAnimal ? ANIMAL_CLEAR_HOLD_SEC : isRail ? RAIL_CLEAR_HOLD_SEC : TOLL_OPEN_HOLD_SEC;
    const waitPhase = isAnimal ? 'animal_waiting' : isRail ? 'rail_passing' : 'toll_counting';
    const donePhase = isAnimal ? 'animal_clear' : isRail ? 'rail_clear' : 'toll_open';

    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = waitPhase; e.phaseElapsed = 0; e.planksPlaced = 0; e.lastPlankDropAt = -1; e.promptSpoken = true;
      events.push({ type: isAnimal ? 'animal_cross_start' : isRail ? 'rail_gate_down' : 'toll_arrive', moment: m });
    }
    if (e.phase === waitPhase) {
      e.phaseElapsed += dt;
      const nextDue = 0.45 + e.planksPlaced * interval;
      if (e.planksPlaced < total && e.phaseElapsed >= nextDue) {
        e.planksPlaced += 1; e.lastPlankDropAt = e.phaseElapsed;
        events.push({
          type: isAnimal ? 'animal_cross_count' : isRail ? 'rail_wagon_count' : 'toll_coin_count',
          moment: m, count: e.planksPlaced, total,
        });
      }
      const ready = e.planksPlaced >= total && e.phaseElapsed - e.lastPlankDropAt >= 0.65;
      const labelUnit = isAnimal
        ? (isId ? (m.targetLabelId ?? 'Hewan') : (m.targetLabelEn ?? 'Animal'))
        : isRail ? (isId ? 'Gerbong' : 'Car') : (isId ? 'Koin' : 'Coin');
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: ready ? donePhase : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: ready ? (isId ? m.doneId : m.doneEn) : `${labelUnit} ${e.planksPlaced} / ${total}`,
        progress: ready ? 1 : e.planksPlaced / total,
        accentColor: ready ? '#34d399' : m.accentColor,
        planksPlaced: e.planksPlaced, plankTotal: total,
      };
      if (ready) {
        e.phase = donePhase; e.phaseElapsed = 0; e.doneSpoken = true;
        events.push({ type: isAnimal ? 'animal_cross_done' : isRail ? 'rail_gate_up' : 'toll_gate_open', moment: m });
      }
      return { handled: true, speedMult: ready ? 1.1 : 0, active: true, mudWiggle: 0, jumpY: 0, hud };
    }
    if (e.phase === donePhase) {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: '#34d399', planksPlaced: total, plankTotal: total,
      };
      if (e.phaseElapsed >= clearHold) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.15, active: true, mudWiggle: 0, jumpY: 0, hud };
    }
    return none;
  }

  if (m.kind === 'jump_ramp_ring') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM * 0.72) {
      e.phase = 'jump_airborne'; e.phaseElapsed = 0; e.countdownValue = 0; e.promptSpoken = true;
      events.push({ type: 'jump_launch', moment: m });
    }
    if (e.phase === 'jump_airborne') {
      e.phaseElapsed += dt;
      const t = Math.min(1, e.phaseElapsed / JUMP_AIR_SEC);
      const arc = Math.sin(t * Math.PI);
      const jumpY = arc * 3.85;
      // Dramatic brief slow-mo right at the apex through the glowing ring!
      const speedMult = t > 0.34 && t < 0.66 ? 0.58 : 1.38;
      if (t >= 0.48 && e.countdownValue === 0) {
        e.countdownValue = 1;
        events.push({ type: 'jump_ring_pass', moment: m });
      }
      const landed = t >= 1;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: landed ? 'jump_landed' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: landed ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: t, accentColor: landed ? '#34d399' : '#f59e0b',
      };
      if (landed) { e.phase = 'jump_landed'; e.phaseElapsed = 0; e.doneSpoken = true; }
      return { handled: true, speedMult, active: true, mudWiggle: 0, jumpY, hud };
    }
    if (e.phase === 'jump_landed') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: '#34d399',
      };
      if (e.phaseElapsed >= JUMP_LAND_HOLD_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.3, active: true, mudWiggle: 0, jumpY: 0, hud };
    }
    return none;
  }

  return { handled: false, speedMult: 1, active: false, mudWiggle: 0, jumpY: 0, hud: null };
}
