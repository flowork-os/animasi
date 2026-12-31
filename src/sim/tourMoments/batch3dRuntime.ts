import type { EpisodeLang } from '../eduAutoDirector.ts';
import {
  BILLBOARD_FLY_SEC,
  BOULDER_DONE_SEC,
  BOULDER_ROLL_SEC,
  DELIVERY_DONE_SEC,
  DELIVERY_STOP_SEC,
  MAGNET_DONE_SEC,
  MAGNET_INTERVAL_SEC,
  ROCKET_COUNT_SEC,
  ROCKET_LAUNCH_SEC,
} from './batch3dPayloads.ts';
import type {
  TourMomentEntryState,
  TourMomentEvent,
  TourMomentHudSnapshot,
  TourMomentSpec,
} from './defs.ts';

export interface Batch3dStepOutput {
  handled: boolean;
  speedMult: number;
  active: boolean;
  wiggle: number;
  hud: TourMomentHudSnapshot | null;
}

export function stepBatch3dMoment(
  m: TourMomentSpec,
  e: TourMomentEntryState,
  lang: EpisodeLang,
  dist: number,
  inRouteWindow: boolean,
  dt: number,
  events: TourMomentEvent[],
): Batch3dStepOutput {
  const isId = lang === 'id';
  const none: Batch3dStepOutput = { handled: true, speedMult: 1, active: false, wiggle: 0, hud: null };

  if (m.kind === 'magnet_collect') {
    const total = m.plankCount ?? 5;
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.triggerRadiusM + 1.5) {
      e.phase = 'magnet_active'; e.phaseElapsed = 0; e.planksPlaced = 0; e.lastPlankDropAt = -10; e.promptSpoken = true;
      events.push({ type: 'magnet_start', moment: m });
    }
    if (e.phase === 'magnet_active') {
      e.phaseElapsed += dt;
      if (e.planksPlaced < total && e.phaseElapsed >= 0.25 + e.planksPlaced * MAGNET_INTERVAL_SEC) {
        e.planksPlaced += 1; e.lastPlankDropAt = e.phaseElapsed;
        events.push({ type: 'magnet_pull', moment: m, count: e.planksPlaced, total });
      }
      const done = e.planksPlaced >= total && e.phaseElapsed - e.lastPlankDropAt >= 0.45;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: done ? 'magnet_done' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: done ? (isId ? m.doneId : m.doneEn) : `⭐ ${e.planksPlaced} / ${total}`,
        progress: e.planksPlaced / total, accentColor: done ? '#34d399' : '#eab308',
        planksPlaced: e.planksPlaced, plankTotal: total,
      };
      if (done) { e.phase = 'magnet_done'; e.phaseElapsed = 0; e.doneSpoken = true; events.push({ type: 'magnet_done', moment: m }); }
      return { handled: true, speedMult: 0.78, active: true, wiggle: 0, hud };
    }
    if (e.phase === 'magnet_done') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: '#34d399', planksPlaced: total, plankTotal: total,
      };
      if (e.phaseElapsed >= MAGNET_DONE_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.15, active: true, wiggle: 0, hud };
    }
    return none;
  }

  if (m.kind === 'falling_boulder_dodge') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'boulder_rolling'; e.phaseElapsed = 0; e.promptSpoken = true;
      events.push({ type: 'boulder_start', moment: m });
    }
    if (e.phase === 'boulder_rolling') {
      e.phaseElapsed += dt;
      const prog = Math.min(1, e.phaseElapsed / BOULDER_ROLL_SEC);
      const done = e.phaseElapsed >= BOULDER_ROLL_SEC;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: done ? 'boulder_done' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: done ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: prog, accentColor: done ? '#34d399' : '#78716c',
      };
      if (done) { e.phase = 'boulder_done'; e.phaseElapsed = 0; e.doneSpoken = true; events.push({ type: 'boulder_dodged', moment: m }); }
      return { handled: true, speedMult: 0.48, active: true, wiggle: Math.sin(prog * Math.PI) * 0.85, hud };
    }
    if (e.phase === 'boulder_done') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: '#34d399',
      };
      if (e.phaseElapsed >= BOULDER_DONE_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.2, active: true, wiggle: 0, hud };
    }
    return none;
  }

  if (m.kind === 'rocket_countdown') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'rocket_counting'; e.phaseElapsed = 0; e.countdownValue = 0; e.promptSpoken = true;
      events.push({ type: 'rocket_start', moment: m });
    }
    if (e.phase === 'rocket_counting') {
      e.phaseElapsed += dt;
      const prog = Math.min(1, e.phaseElapsed / ROCKET_COUNT_SEC);
      const left = Math.max(1, Math.min(5, Math.ceil((1 - prog) * 5)));
      if (prog > 0.08 && left !== e.countdownValue && (e.countdownValue === 0 || left < e.countdownValue)) {
        e.countdownValue = left;
        events.push({ type: 'rocket_tick', moment: m, value: left });
      }
      const launch = e.phaseElapsed >= ROCKET_COUNT_SEC;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: launch ? 'rocket_launched' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: launch ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: prog, accentColor: launch ? '#facc15' : '#ef4444', countdown: launch ? 0 : left,
      };
      if (launch) { e.phase = 'rocket_launched'; e.phaseElapsed = 0; e.doneSpoken = true; events.push({ type: 'rocket_launch', moment: m }); }
      return { handled: true, speedMult: launch ? 1.2 : 0, active: true, wiggle: 0, hud };
    }
    if (e.phase === 'rocket_launched') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: '#facc15',
      };
      if (e.phaseElapsed >= ROCKET_LAUNCH_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.22, active: true, wiggle: 0, hud };
    }
    return none;
  }

  if (m.kind === 'delivery_dropoff') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'delivery_dropping'; e.phaseElapsed = 0; e.promptSpoken = true;
      events.push({ type: 'delivery_arrive', moment: m });
    }
    if (e.phase === 'delivery_dropping') {
      e.phaseElapsed += dt;
      const done = e.phaseElapsed >= DELIVERY_STOP_SEC;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: done ? 'delivery_done' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: done ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: Math.min(1, e.phaseElapsed / DELIVERY_STOP_SEC), accentColor: done ? '#34d399' : '#14b8a6',
      };
      if (done) { e.phase = 'delivery_done'; e.phaseElapsed = 0; e.doneSpoken = true; events.push({ type: 'delivery_done', moment: m }); }
      return { handled: true, speedMult: done ? 1.15 : 0, active: true, wiggle: 0, hud };
    }
    if (e.phase === 'delivery_done') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: '#34d399',
      };
      if (e.phaseElapsed >= DELIVERY_DONE_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.15, active: true, wiggle: 0, hud };
    }
    return none;
  }

  if (m.kind === 'billboard_flythrough') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'billboard_flying'; e.phaseElapsed = 0; e.promptSpoken = true;
      events.push({ type: 'billboard_enter', moment: m });
    }
    if (e.phase === 'billboard_flying') {
      e.phaseElapsed += dt;
      const done = e.phaseElapsed >= BILLBOARD_FLY_SEC;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: done ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: Math.min(1, e.phaseElapsed / BILLBOARD_FLY_SEC), accentColor: '#6366f1',
      };
      if (done) { e.phase = 'idle'; e.completed = true; e.doneSpoken = true; events.push({ type: 'billboard_exit', moment: m }); }
      return { handled: true, speedMult: 0.72, active: true, wiggle: 0, hud };
    }
    return none;
  }

  return { handled: false, speedMult: 1, active: false, wiggle: 0, hud: null };
}
