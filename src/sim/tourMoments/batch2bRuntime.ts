import type { EpisodeLang } from '../eduAutoDirector.ts';
import {
  CRANE_DROP_SEC,
  CRANE_LANDED_HOLD_SEC,
  PIT_STOP_READY_HOLD_SEC,
  PIT_STOP_STEP_INTERVAL_SEC,
  TUNNEL_EXIT_HOLD_SEC,
  TUNNEL_SURPRISE_SEC,
} from './constants.ts';
import type {
  TourMomentEntryState,
  TourMomentEvent,
  TourMomentHudSnapshot,
  TourMomentSpec,
} from './defs.ts';

export interface Batch2bStepOutput {
  handled: boolean;
  speedMult: number;
  active: boolean;
  wiggle: number;
  hud: TourMomentHudSnapshot | null;
}

export function stepBatch2bMoment(
  m: TourMomentSpec,
  e: TourMomentEntryState,
  lang: EpisodeLang,
  dist: number,
  inRouteWindow: boolean,
  dt: number,
  events: TourMomentEvent[],
): Batch2bStepOutput {
  const isId = lang === 'id';
  const none: Batch2bStepOutput = { handled: true, speedMult: 1, active: false, wiggle: 0, hud: null };

  if (m.kind === 'crane_drop') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'crane_dropping'; e.phaseElapsed = 0; e.countdownValue = 0; e.promptSpoken = true;
      events.push({ type: 'crane_drop_start', moment: m });
    }
    if (e.phase === 'crane_dropping') {
      e.phaseElapsed += dt;
      const prog = Math.min(1, e.phaseElapsed / CRANE_DROP_SEC);
      const countLeft = Math.max(1, Math.min(3, Math.ceil((1 - prog) * 3))) as 1 | 2 | 3;
      if (prog > 0.12 && countLeft !== e.countdownValue && e.countdownValue !== 1) {
        if (e.countdownValue === 0 || countLeft < e.countdownValue) {
          e.countdownValue = countLeft;
          events.push({ type: 'crane_drop_tick', moment: m, value: countLeft });
        }
      }
      const landed = e.phaseElapsed >= CRANE_DROP_SEC;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: landed ? 'crane_landed' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: landed ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: prog, accentColor: landed ? '#34d399' : m.accentColor,
        colorHex: m.colorHex, countdown: landed ? 0 : countLeft,
      };
      if (landed) {
        e.phase = 'crane_landed'; e.phaseElapsed = 0; e.doneSpoken = true;
        events.push({ type: 'crane_drop_land', moment: m });
      }
      return { handled: true, speedMult: landed ? 1.05 : 0, active: true, wiggle: 0, hud };
    }
    if (e.phase === 'crane_landed') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: '#34d399', colorHex: m.colorHex,
      };
      if (e.phaseElapsed >= CRANE_LANDED_HOLD_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.15, active: true, wiggle: 0, hud };
    }
    return none;
  }

  if (m.kind === 'pit_stop_refuel') {
    const total = Math.max(2, Math.min(3, m.coinCount ?? 3));
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'pit_servicing'; e.phaseElapsed = 0; e.planksPlaced = 0; e.lastPlankDropAt = -1; e.promptSpoken = true;
      events.push({ type: 'pit_stop_enter', moment: m });
    }
    if (e.phase === 'pit_servicing') {
      e.phaseElapsed += dt;
      const nextDue = 0.4 + e.planksPlaced * PIT_STOP_STEP_INTERVAL_SEC;
      if (e.planksPlaced < total && e.phaseElapsed >= nextDue) {
        e.planksPlaced += 1; e.lastPlankDropAt = e.phaseElapsed;
        events.push({ type: 'pit_stop_step', moment: m, count: e.planksPlaced, total });
      }
      const ready = e.planksPlaced >= total && e.phaseElapsed - e.lastPlankDropAt >= 0.55;
      const stepNamesId = ['Ban', 'Energi', 'Turbo'];
      const stepNamesEn = ['Tires', 'Energy', 'Turbo'];
      const label = e.planksPlaced > 0 ? (isId ? stepNamesId[e.planksPlaced - 1] : stepNamesEn[e.planksPlaced - 1]) : (isId ? 'Mulai' : 'Ready');
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: ready ? 'pit_ready' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: ready ? (isId ? m.doneId : m.doneEn) : `${label} (${e.planksPlaced}/${total})`,
        progress: ready ? 1 : e.planksPlaced / total,
        accentColor: ready ? '#34d399' : '#22c55e',
        planksPlaced: e.planksPlaced, plankTotal: total,
      };
      if (ready) {
        e.phase = 'pit_ready'; e.phaseElapsed = 0; e.doneSpoken = true;
        events.push({ type: 'pit_stop_ready', moment: m });
      }
      return { handled: true, speedMult: ready ? 1.35 : 0, active: true, wiggle: Math.sin(e.phaseElapsed * 14) * 0.45, hud };
    }
    if (e.phase === 'pit_ready') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: '#34d399', planksPlaced: total, plankTotal: total,
      };
      if (e.phaseElapsed >= PIT_STOP_READY_HOLD_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.35, active: true, wiggle: 0, hud };
    }
    return none;
  }

  if (m.kind === 'tunnel_surprise') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.triggerRadiusM + 1.4) {
      e.phase = 'tunnel_inside'; e.phaseElapsed = 0; e.promptSpoken = true;
      events.push({ type: 'tunnel_enter', moment: m });
    }
    if (e.phase === 'tunnel_inside') {
      e.phaseElapsed += dt;
      const prog = Math.min(1, e.phaseElapsed / TUNNEL_SURPRISE_SEC);
      const exiting = e.phaseElapsed >= TUNNEL_SURPRISE_SEC;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: exiting ? 'tunnel_reveal' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: exiting ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: prog, accentColor: exiting ? (m.colorHex ?? '#a855f7') : '#a855f7',
        colorHex: exiting ? m.colorHex : undefined,
      };
      if (exiting) {
        e.phase = 'tunnel_reveal'; e.phaseElapsed = 0; e.doneSpoken = true;
        events.push({ type: 'tunnel_reveal', moment: m, colorHex: m.colorHex ?? '#a855f7' });
      }
      return { handled: true, speedMult: 0.44, active: true, wiggle: Math.sin(prog * Math.PI) * 0.6, hud };
    }
    if (e.phase === 'tunnel_reveal') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: m.colorHex ?? '#34d399', colorHex: m.colorHex,
      };
      if (e.phaseElapsed >= TUNNEL_EXIT_HOLD_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.22, active: true, wiggle: 0, hud };
    }
    return none;
  }

  return { handled: false, speedMult: 1, active: false, wiggle: 0, hud: null };
}
