import type { EpisodeLang } from '../eduAutoDirector.ts';
import {
  DOMINO_COUNT,
  DOMINO_FINALE_HOLD_SEC,
  DOMINO_TOPPLE_INTERVAL_SEC,
  FRAGILE_DONE_HOLD_SEC,
  FRAGILE_PLANK_COUNT,
  FRAGILE_PLANK_INTERVAL_SEC,
  SQUEEZE_COUNTDOWN_SEC,
  SQUEEZE_PASS_HOLD_SEC,
} from './batch3ePayloads.ts';
import type {
  TourMomentEntryState,
  TourMomentEvent,
  TourMomentHudSnapshot,
  TourMomentSpec,
} from './defs.ts';

export interface Batch3eStepOutput {
  handled: boolean;
  speedMult: number;
  active: boolean;
  wiggle: number;
  hud: TourMomentHudSnapshot | null;
}

export function stepBatch3eMoment(
  m: TourMomentSpec,
  e: TourMomentEntryState,
  lang: EpisodeLang,
  dist: number,
  inRouteWindow: boolean,
  dt: number,
  events: TourMomentEvent[],
): Batch3eStepOutput {
  const isId = lang === 'id';
  const none: Batch3eStepOutput = { handled: true, speedMult: 1, active: false, wiggle: 0, hud: null };

  if (m.kind === 'squeeze_gate') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'squeeze_countdown';
      e.phaseElapsed = 0;
      e.countdownValue = 0;
      e.promptSpoken = true;
      events.push({ type: 'squeeze_start', moment: m });
    }
    if (e.phase === 'squeeze_countdown') {
      e.phaseElapsed += dt;
      const prog = Math.min(1, e.phaseElapsed / SQUEEZE_COUNTDOWN_SEC);
      const left = Math.max(1, Math.min(3, Math.ceil((1 - prog) * 3))) as 1 | 2 | 3;
      if (left !== e.countdownValue && (e.countdownValue === 0 || left < e.countdownValue)) {
        e.countdownValue = left;
        events.push({ type: 'squeeze_tick', moment: m, value: left });
      }
      const openNow = e.phaseElapsed >= SQUEEZE_COUNTDOWN_SEC;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id,
        kind: m.kind,
        phase: openNow ? 'squeeze_pass' : e.phase,
        lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: openNow ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: prog,
        accentColor: openNow ? '#34d399' : '#06b6d4',
        countdown: openNow ? 0 : left,
      };
      if (openNow) {
        e.phase = 'squeeze_pass';
        e.phaseElapsed = 0;
        e.doneSpoken = true;
        events.push({ type: 'squeeze_pass', moment: m });
      }
      return { handled: true, speedMult: openNow ? 0.85 : 0, active: true, wiggle: 0, hud };
    }
    if (e.phase === 'squeeze_pass') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id,
        kind: m.kind,
        phase: e.phase,
        lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: isId ? m.doneId : m.doneEn,
        progress: 1,
        accentColor: '#34d399',
        countdown: 0,
      };
      if (e.phaseElapsed >= SQUEEZE_PASS_HOLD_SEC) {
        e.phase = 'idle';
        e.completed = true;
      }
      return { handled: true, speedMult: 1.15, active: true, wiggle: 0, hud };
    }
    return none;
  }

  if (m.kind === 'domino_chain') {
    const total = m.plankCount ?? DOMINO_COUNT;
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'domino_cascading';
      e.phaseElapsed = 0;
      e.planksPlaced = 0;
      e.lastPlankDropAt = -10;
      e.promptSpoken = true;
      events.push({ type: 'domino_start', moment: m });
    }
    if (e.phase === 'domino_cascading') {
      e.phaseElapsed += dt;
      if (e.planksPlaced < total && e.phaseElapsed >= 0.2 + e.planksPlaced * DOMINO_TOPPLE_INTERVAL_SEC) {
        e.planksPlaced += 1;
        e.lastPlankDropAt = e.phaseElapsed;
        events.push({ type: 'domino_topple', moment: m, count: e.planksPlaced, total });
      }
      const finished = e.planksPlaced >= total && e.phaseElapsed - e.lastPlankDropAt >= 0.35;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id,
        kind: m.kind,
        phase: finished ? 'domino_done' : e.phase,
        lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: finished
          ? (isId ? m.doneId : m.doneEn)
          : (isId ? `Domino ${e.planksPlaced} / ${total}` : `Domino ${e.planksPlaced} / ${total}`),
        progress: e.planksPlaced / total,
        accentColor: finished ? '#34d399' : '#f59e0b',
        planksPlaced: e.planksPlaced,
        plankTotal: total,
      };
      if (finished) {
        e.phase = 'domino_done';
        e.phaseElapsed = 0;
        e.doneSpoken = true;
        events.push({ type: 'domino_finale', moment: m });
      }
      return { handled: true, speedMult: 0.62, active: true, wiggle: 0, hud };
    }
    if (e.phase === 'domino_done') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id,
        kind: m.kind,
        phase: e.phase,
        lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: isId ? m.doneId : m.doneEn,
        progress: 1,
        accentColor: '#34d399',
        planksPlaced: total,
        plankTotal: total,
      };
      if (e.phaseElapsed >= DOMINO_FINALE_HOLD_SEC) {
        e.phase = 'idle';
        e.completed = true;
      }
      return { handled: true, speedMult: 1.18, active: true, wiggle: 0, hud };
    }
    return none;
  }

  if (m.kind === 'fragile_bridge') {
    const total = m.plankCount ?? FRAGILE_PLANK_COUNT;
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'fragile_crossing';
      e.phaseElapsed = 0;
      e.planksPlaced = 0;
      e.lastPlankDropAt = -10;
      e.promptSpoken = true;
      events.push({ type: 'fragile_start', moment: m });
    }
    if (e.phase === 'fragile_crossing') {
      e.phaseElapsed += dt;
      if (e.planksPlaced < total && e.phaseElapsed >= 0.22 + e.planksPlaced * FRAGILE_PLANK_INTERVAL_SEC) {
        e.planksPlaced += 1;
        e.lastPlankDropAt = e.phaseElapsed;
        events.push({ type: 'fragile_plank_drop', moment: m, count: e.planksPlaced, total });
      }
      const finished = e.planksPlaced >= total && e.phaseElapsed - e.lastPlankDropAt >= 0.35;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id,
        kind: m.kind,
        phase: finished ? 'fragile_done' : e.phase,
        lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: finished
          ? (isId ? m.doneId : m.doneEn)
          : (isId ? `Papan ${e.planksPlaced} / ${total}` : `Plank ${e.planksPlaced} / ${total}`),
        progress: e.planksPlaced / total,
        accentColor: finished ? '#34d399' : '#14b8a6',
        planksPlaced: e.planksPlaced,
        plankTotal: total,
      };
      if (finished) {
        e.phase = 'fragile_done';
        e.phaseElapsed = 0;
        e.doneSpoken = true;
        events.push({ type: 'fragile_done', moment: m });
      }
      return { handled: true, speedMult: 0.72, active: true, wiggle: 0.22, hud };
    }
    if (e.phase === 'fragile_done') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id,
        kind: m.kind,
        phase: e.phase,
        lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: isId ? m.doneId : m.doneEn,
        progress: 1,
        accentColor: '#34d399',
        planksPlaced: total,
        plankTotal: total,
      };
      if (e.phaseElapsed >= FRAGILE_DONE_HOLD_SEC) {
        e.phase = 'idle';
        e.completed = true;
      }
      return { handled: true, speedMult: 1.16, active: true, wiggle: 0, hud };
    }
    return none;
  }

  return { handled: false, speedMult: 1, active: false, wiggle: 0, hud: null };
}
