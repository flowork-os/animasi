import type { EpisodeLang } from '../eduAutoDirector.ts';
import {
  BALL_PIT_HOLD_SEC,
  PEEK_COUNTDOWN_SEC,
  PEEK_REVEAL_SEC,
  SIZE_GATE_DONE_SEC,
  SIZE_GATE_PROMPT_SEC,
} from './batch3bPayloads.ts';
import type {
  TourMomentEntryState,
  TourMomentEvent,
  TourMomentHudSnapshot,
  TourMomentSpec,
} from './defs.ts';

export interface Batch3bStepOutput {
  handled: boolean;
  speedMult: number;
  active: boolean;
  hud: TourMomentHudSnapshot | null;
}

export function stepBatch3bMoment(
  m: TourMomentSpec,
  e: TourMomentEntryState,
  lang: EpisodeLang,
  dist: number,
  inRouteWindow: boolean,
  dt: number,
  events: TourMomentEvent[],
): Batch3bStepOutput {
  const isId = lang === 'id';
  const none: Batch3bStepOutput = { handled: true, speedMult: 1, active: false, hud: null };

  if (m.kind === 'hide_and_seek_peek') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'peek_countdown'; e.phaseElapsed = 0; e.countdownValue = 0; e.promptSpoken = true;
      events.push({ type: 'peek_start', moment: m });
    }
    if (e.phase === 'peek_countdown') {
      e.phaseElapsed += dt;
      const prog = Math.min(1, e.phaseElapsed / PEEK_COUNTDOWN_SEC);
      const countLeft = Math.max(1, Math.min(3, Math.ceil((1 - prog) * 3))) as 1 | 2 | 3;
      if (prog > 0.14 && countLeft !== e.countdownValue && e.countdownValue !== 1) {
        if (e.countdownValue === 0 || countLeft < e.countdownValue) {
          e.countdownValue = countLeft;
          events.push({ type: 'peek_tick', moment: m, value: countLeft });
        }
      }
      const reveal = e.phaseElapsed >= PEEK_COUNTDOWN_SEC;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: reveal ? 'peek_reveal' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: reveal ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: prog, accentColor: reveal ? '#34d399' : '#10b981',
        countdown: reveal ? 0 : countLeft, choices: m.choices,
        revealedLabel: reveal ? (isId ? m.targetLabelId : m.targetLabelEn) : undefined,
        revealedEmoji: reveal ? m.targetEmoji : undefined,
      };
      if (reveal) {
        e.phase = 'peek_reveal'; e.phaseElapsed = 0; e.doneSpoken = true;
        events.push({ type: 'peek_reveal', moment: m });
      }
      return { handled: true, speedMult: reveal ? 1.12 : 0, active: true, hud };
    }
    if (e.phase === 'peek_reveal') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: '#34d399', choices: m.choices,
        revealedLabel: isId ? m.targetLabelId : m.targetLabelEn, revealedEmoji: m.targetEmoji,
      };
      if (e.phaseElapsed >= PEEK_REVEAL_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.15, active: true, hud };
    }
    return none;
  }

  if (m.kind === 'size_gate') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'size_prompt'; e.phaseElapsed = 0; e.promptSpoken = true;
      events.push({ type: 'size_gate_prompt', moment: m });
    }
    if (e.phase === 'size_prompt') {
      e.phaseElapsed += dt;
      const ready = e.phaseElapsed >= SIZE_GATE_PROMPT_SEC || dist <= m.triggerRadiusM * 0.72;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: ready ? 'size_done' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: ready ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: Math.min(1, e.phaseElapsed / SIZE_GATE_PROMPT_SEC),
        accentColor: ready ? '#34d399' : '#8b5cf6', choices: m.choices,
      };
      if (ready) {
        e.phase = 'size_done'; e.phaseElapsed = 0; e.doneSpoken = true;
        events.push({ type: 'size_gate_pass', moment: m });
      }
      return { handled: true, speedMult: ready ? 1.25 : 0.45, active: true, hud };
    }
    if (e.phase === 'size_done') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: '#34d399', choices: m.choices,
      };
      if (e.phaseElapsed >= SIZE_GATE_DONE_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.22, active: true, hud };
    }
    return none;
  }

  if (m.kind === 'ball_pit_drop') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.triggerRadiusM + 1.4) {
      e.phase = 'ball_splashing'; e.phaseElapsed = 0; e.promptSpoken = true;
      events.push({ type: 'ball_pit_enter', moment: m });
    }
    if (e.phase === 'ball_splashing') {
      e.phaseElapsed += dt;
      const done = e.phaseElapsed >= BALL_PIT_HOLD_SEC;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: done ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: Math.min(1, e.phaseElapsed / BALL_PIT_HOLD_SEC),
        accentColor: m.colorHex ?? '#ec4899', colorHex: m.colorHex,
      };
      if (done) {
        e.phase = 'idle'; e.completed = true; e.doneSpoken = true;
        events.push({ type: 'ball_pit_exit', moment: m });
      }
      return { handled: true, speedMult: 0.56, active: true, hud };
    }
    return none;
  }

  return { handled: false, speedMult: 1, active: false, hud: null };
}
