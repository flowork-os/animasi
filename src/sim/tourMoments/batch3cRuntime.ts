import type { EpisodeLang } from '../eduAutoDirector.ts';
import {
  BUMP_DONE_SEC,
  BUMP_INTERVAL_SEC,
  DRAWBRIDGE_OPEN_SEC,
  DRAWBRIDGE_READY_SEC,
  ICE_DONE_SEC,
  ICE_DRIFT_SEC,
} from './batch3cPayloads.ts';
import type {
  TourMomentEntryState,
  TourMomentEvent,
  TourMomentHudSnapshot,
  TourMomentSpec,
} from './defs.ts';

export interface Batch3cStepOutput {
  handled: boolean;
  speedMult: number;
  active: boolean;
  wiggle: number;
  jumpY: number;
  hud: TourMomentHudSnapshot | null;
}

export function stepBatch3cMoment(
  m: TourMomentSpec,
  e: TourMomentEntryState,
  lang: EpisodeLang,
  dist: number,
  inRouteWindow: boolean,
  dt: number,
  events: TourMomentEvent[],
): Batch3cStepOutput {
  const isId = lang === 'id';
  const none: Batch3cStepOutput = { handled: true, speedMult: 1, active: false, wiggle: 0, jumpY: 0, hud: null };

  if (m.kind === 'drawbridge_boat') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'drawbridge_open'; e.phaseElapsed = 0; e.countdownValue = 0; e.promptSpoken = true;
      events.push({ type: 'drawbridge_raise', moment: m });
    }
    if (e.phase === 'drawbridge_open') {
      e.phaseElapsed += dt;
      if (e.countdownValue === 0 && e.phaseElapsed >= DRAWBRIDGE_OPEN_SEC * 0.42) {
        e.countdownValue = 1;
        events.push({ type: 'drawbridge_horn', moment: m });
      }
      const ready = e.phaseElapsed >= DRAWBRIDGE_OPEN_SEC;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: ready ? 'drawbridge_ready' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: ready ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: Math.min(1, e.phaseElapsed / DRAWBRIDGE_OPEN_SEC),
        accentColor: ready ? '#34d399' : (m.accentColor ?? '#0284c7'),
      };
      if (ready) {
        e.phase = 'drawbridge_ready'; e.phaseElapsed = 0; e.doneSpoken = true;
        events.push({ type: 'drawbridge_lower', moment: m });
      }
      return { handled: true, speedMult: ready ? 1.15 : 0, active: true, wiggle: 0, jumpY: 0, hud };
    }
    if (e.phase === 'drawbridge_ready') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: '#34d399',
      };
      if (e.phaseElapsed >= DRAWBRIDGE_READY_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.15, active: true, wiggle: 0, jumpY: 0, hud };
    }
    return none;
  }

  if (m.kind === 'speed_bump_bounce') {
    const total = m.plankCount ?? 4;
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.triggerRadiusM + 1.8) {
      e.phase = 'bump_bouncing'; e.phaseElapsed = 0; e.planksPlaced = 0; e.lastPlankDropAt = -10; e.promptSpoken = true;
      events.push({ type: 'bump_enter', moment: m });
    }
    if (e.phase === 'bump_bouncing') {
      e.phaseElapsed += dt;
      const dueAt = 0.25 + e.planksPlaced * BUMP_INTERVAL_SEC;
      if (e.planksPlaced < total && e.phaseElapsed >= dueAt) {
        e.planksPlaced += 1;
        e.lastPlankDropAt = e.phaseElapsed;
        events.push({ type: 'bump_hop', moment: m, count: e.planksPlaced, total });
      }
      // Bouncy parabolic hop arc for each rainbow bump
      const localT = e.planksPlaced > 0 ? Math.min(1, Math.max(0, (e.phaseElapsed - e.lastPlankDropAt) / (BUMP_INTERVAL_SEC * 0.85))) : 0;
      const jumpY = e.planksPlaced > 0 ? Math.sin(localT * Math.PI) * 1.45 : 0;
      const done = e.planksPlaced >= total && e.phaseElapsed - e.lastPlankDropAt >= BUMP_INTERVAL_SEC * 0.85;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: done ? 'bump_done' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: done ? (isId ? m.doneId : m.doneEn) : (isId ? `Boing! ${e.planksPlaced} / ${total}` : `Boing! ${e.planksPlaced} / ${total}`),
        progress: e.planksPlaced / total, accentColor: done ? '#34d399' : '#f97316',
        planksPlaced: e.planksPlaced, plankTotal: total,
      };
      if (done) {
        e.phase = 'bump_done'; e.phaseElapsed = 0; e.doneSpoken = true;
        events.push({ type: 'bump_exit', moment: m });
      }
      return { handled: true, speedMult: 0.72, active: true, wiggle: 0, jumpY, hud };
    }
    if (e.phase === 'bump_done') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: '#34d399', planksPlaced: total, plankTotal: total,
      };
      if (e.phaseElapsed >= BUMP_DONE_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.12, active: true, wiggle: 0, jumpY: 0, hud };
    }
    return none;
  }

  if (m.kind === 'ice_slide_drift') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.triggerRadiusM + 1.8) {
      e.phase = 'ice_drifting'; e.phaseElapsed = 0; e.countdownValue = 0; e.promptSpoken = true;
      events.push({ type: 'ice_enter', moment: m });
    }
    if (e.phase === 'ice_drifting') {
      e.phaseElapsed += dt;
      const prog = Math.min(1, e.phaseElapsed / ICE_DRIFT_SEC);
      if (e.countdownValue === 0 && prog >= 0.58) {
        e.countdownValue = 1;
        events.push({ type: 'ice_strike', moment: m });
      }
      const wiggle = Math.sin(prog * Math.PI * 3.5) * 0.95;
      const done = e.phaseElapsed >= ICE_DRIFT_SEC;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: done ? 'ice_done' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: done ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: prog, accentColor: done ? '#34d399' : '#38bdf8',
      };
      if (done) {
        e.phase = 'ice_done'; e.phaseElapsed = 0; e.doneSpoken = true;
        events.push({ type: 'ice_exit', moment: m });
      }
      return { handled: true, speedMult: 0.68, active: true, wiggle, jumpY: 0, hud };
    }
    if (e.phase === 'ice_done') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: '#34d399',
      };
      if (e.phaseElapsed >= ICE_DONE_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.18, active: true, wiggle: 0, jumpY: 0, hud };
    }
    return none;
  }

  return { handled: false, speedMult: 1, active: false, wiggle: 0, jumpY: 0, hud: null };
}
