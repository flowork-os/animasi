import type { EpisodeLang } from '../eduAutoDirector.ts';
import {
  DRIVE_THRU_ITEM_INTERVAL_SEC,
  DRIVE_THRU_READY_HOLD_SEC,
  IMPOSTOR_COUNTDOWN_SEC,
  IMPOSTOR_REVEAL_SEC,
  MYSTERY_BOX_HOLD_SEC,
  MYSTERY_BOX_REVEAL_SEC,
} from './batch3aPayloads.ts';
import type {
  TourMomentEntryState,
  TourMomentEvent,
  TourMomentHudSnapshot,
  TourMomentSpec,
} from './defs.ts';

export interface Batch3aStepOutput {
  handled: boolean;
  speedMult: number;
  active: boolean;
  hud: TourMomentHudSnapshot | null;
}

export function stepBatch3aMoment(
  m: TourMomentSpec,
  e: TourMomentEntryState,
  lang: EpisodeLang,
  dist: number,
  inRouteWindow: boolean,
  dt: number,
  events: TourMomentEvent[],
): Batch3aStepOutput {
  const isId = lang === 'id';
  const none: Batch3aStepOutput = { handled: true, speedMult: 1, active: false, hud: null };

  if (m.kind === 'mystery_box_smash') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'mbox_approach'; e.phaseElapsed = 0; e.promptSpoken = true;
      events.push({ type: 'mystery_box_prompt', moment: m });
    }
    if (e.phase === 'mbox_approach') {
      e.phaseElapsed += dt;
      const hit = dist <= m.triggerRadiusM * 0.85 || e.phaseElapsed >= MYSTERY_BOX_HOLD_SEC;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: hit ? 'mbox_reveal' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: hit ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: Math.min(1, e.phaseElapsed / MYSTERY_BOX_HOLD_SEC),
        accentColor: hit ? (m.colorHex ?? '#facc15') : m.accentColor,
        choices: m.choices, revealedEmoji: hit ? m.targetEmoji : undefined,
      };
      if (hit) {
        e.phase = 'mbox_reveal'; e.phaseElapsed = 0; e.doneSpoken = true;
        events.push({ type: 'mystery_box_smash', moment: m, rewardEmoji: m.targetEmoji ?? '⭐' });
      }
      return { handled: true, speedMult: hit ? 1.25 : 0.72, active: true, hud };
    }
    if (e.phase === 'mbox_reveal') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: m.colorHex ?? '#facc15',
        choices: m.choices, revealedEmoji: m.targetEmoji,
      };
      if (e.phaseElapsed >= MYSTERY_BOX_REVEAL_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.18, active: true, hud };
    }
    return none;
  }

  if (m.kind === 'spot_the_impostor') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'impostor_countdown'; e.phaseElapsed = 0; e.countdownValue = 0; e.promptSpoken = true;
      events.push({ type: 'impostor_start', moment: m });
    }
    if (e.phase === 'impostor_countdown') {
      e.phaseElapsed += dt;
      const prog = Math.min(1, e.phaseElapsed / IMPOSTOR_COUNTDOWN_SEC);
      const countLeft = Math.max(1, Math.min(3, Math.ceil((1 - prog) * 3))) as 1 | 2 | 3;
      if (prog > 0.14 && countLeft !== e.countdownValue && e.countdownValue !== 1) {
        if (e.countdownValue === 0 || countLeft < e.countdownValue) {
          e.countdownValue = countLeft;
          events.push({ type: 'impostor_tick', moment: m, value: countLeft });
        }
      }
      const reveal = e.phaseElapsed >= IMPOSTOR_COUNTDOWN_SEC;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: reveal ? 'impostor_reveal' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: reveal ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: prog, accentColor: reveal ? '#34d399' : '#06b6d4',
        countdown: reveal ? 0 : countLeft, choices: m.choices,
        revealedLabel: reveal ? (isId ? m.targetLabelId : m.targetLabelEn) : undefined,
        revealedEmoji: reveal ? m.targetEmoji : undefined,
      };
      if (reveal) {
        e.phase = 'impostor_reveal'; e.phaseElapsed = 0; e.doneSpoken = true;
        events.push({ type: 'impostor_reveal', moment: m });
      }
      return { handled: true, speedMult: reveal ? 1.1 : 0, active: true, hud };
    }
    if (e.phase === 'impostor_reveal') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: '#34d399', choices: m.choices,
        revealedLabel: isId ? m.targetLabelId : m.targetLabelEn,
        revealedEmoji: m.targetEmoji,
      };
      if (e.phaseElapsed >= IMPOSTOR_REVEAL_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.15, active: true, hud };
    }
    return none;
  }

  if (m.kind === 'drive_thru_order') {
    const total = Math.max(2, Math.min(3, m.coinCount ?? 3));
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'drive_thru_ordering'; e.phaseElapsed = 0; e.planksPlaced = 0; e.lastPlankDropAt = -1; e.promptSpoken = true;
      events.push({ type: 'drive_thru_arrive', moment: m });
    }
    if (e.phase === 'drive_thru_ordering') {
      e.phaseElapsed += dt;
      const nextDue = 0.4 + e.planksPlaced * DRIVE_THRU_ITEM_INTERVAL_SEC;
      if (e.planksPlaced < total && e.phaseElapsed >= nextDue) {
        e.planksPlaced += 1; e.lastPlankDropAt = e.phaseElapsed;
        events.push({ type: 'drive_thru_item', moment: m, count: e.planksPlaced, total });
      }
      const ready = e.planksPlaced >= total && e.phaseElapsed - e.lastPlankDropAt >= 0.55;
      const itemLabel = isId ? (m.targetLabelId ?? 'Item') : (m.targetLabelEn ?? 'Item');
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: ready ? 'drive_thru_done' : e.phase, lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: ready ? (isId ? m.doneId : m.doneEn) : `${m.targetEmoji ?? '🍔'} ${itemLabel} ${e.planksPlaced} / ${total}`,
        progress: ready ? 1 : e.planksPlaced / total,
        accentColor: ready ? '#34d399' : '#fb923c',
        planksPlaced: e.planksPlaced, plankTotal: total,
      };
      if (ready) {
        e.phase = 'drive_thru_done'; e.phaseElapsed = 0; e.doneSpoken = true;
        events.push({ type: 'drive_thru_ready', moment: m });
      }
      return { handled: true, speedMult: ready ? 1.15 : 0, active: true, hud };
    }
    if (e.phase === 'drive_thru_done') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id, kind: m.kind, phase: e.phase, lang,
        title: isId ? m.titleId : m.titleEn, subtitle: isId ? m.doneId : m.doneEn,
        progress: 1, accentColor: '#34d399', planksPlaced: total, plankTotal: total,
      };
      if (e.phaseElapsed >= DRIVE_THRU_READY_HOLD_SEC) { e.phase = 'idle'; e.completed = true; }
      return { handled: true, speedMult: 1.2, active: true, hud };
    }
    return none;
  }

  return { handled: false, speedMult: 1, active: false, hud: null };
}
