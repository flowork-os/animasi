import {
  COLOR_SPLASH_HOLD_SEC,
  GARAGE_DONE_SEC,
  GARAGE_PROMPT_SEC,
  LIGHT_GREEN_HOLD_SEC,
  LIGHT_RED_SEC,
  QUIZ_COUNTDOWN_SEC,
  QUIZ_REVEAL_HOLD_SEC,
  SOUND_COUNTDOWN_SEC,
  SOUND_LISTEN_INTRO_SEC,
  type TourMomentEntryState,
  type TourMomentEvent,
  type TourMomentHudSnapshot,
  type TourMomentSpec,
} from './defs.ts';
import type { EpisodeLang } from '../eduAutoDirector.ts';

export interface Batch1StepOutput {
  handled: boolean;
  speedMult: number;
  active: boolean;
  hud: TourMomentHudSnapshot | null;
}

export function stepBatch1Moment(
  m: TourMomentSpec,
  e: TourMomentEntryState,
  lang: EpisodeLang,
  dist: number,
  inRouteWindow: boolean,
  dt: number,
  events: TourMomentEvent[],
): Batch1StepOutput {
  const isId = lang === 'id';

  if (m.kind === 'color_splash') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.triggerRadiusM + 1.4) {
      e.phase = 'color_splashing';
      e.phaseElapsed = 0;
      e.promptSpoken = true;
      events.push({ type: 'color_splash_enter', moment: m, colorHex: m.colorHex ?? '#fb7185' });
    }
    if (e.phase === 'color_splashing') {
      e.phaseElapsed += dt;
      const done = e.phaseElapsed >= COLOR_SPLASH_HOLD_SEC;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id,
        kind: m.kind,
        phase: e.phase,
        lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: done ? (isId ? m.doneId : m.doneEn) : (isId ? m.promptId : m.promptEn),
        progress: Math.min(1, e.phaseElapsed / COLOR_SPLASH_HOLD_SEC),
        accentColor: m.colorHex ?? m.accentColor,
        colorHex: m.colorHex,
      };
      if (done) {
        e.phase = 'idle';
        e.completed = true;
        e.doneSpoken = true;
        events.push({ type: 'color_splash_exit', moment: m });
      }
      return { handled: true, speedMult: 0.42, active: true, hud };
    }
    return { handled: true, speedMult: 1, active: false, hud: null };
  }

  if (m.kind === 'garage_match') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'garage_prompt';
      e.phaseElapsed = 0;
      e.promptSpoken = true;
      events.push({ type: 'garage_prompt', moment: m });
    }
    if (e.phase === 'garage_prompt') {
      e.phaseElapsed += dt;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id,
        kind: m.kind,
        phase: e.phase,
        lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: isId ? m.promptId : m.promptEn,
        progress: Math.min(1, e.phaseElapsed / GARAGE_PROMPT_SEC),
        accentColor: m.accentColor,
        choices: m.choices,
        colorHex: m.colorHex,
      };
      if (e.phaseElapsed >= GARAGE_PROMPT_SEC) {
        e.phase = 'garage_done';
        e.phaseElapsed = 0;
        e.doneSpoken = true;
        events.push({ type: 'garage_match_done', moment: m });
      }
      return { handled: true, speedMult: 0.0, active: true, hud };
    }
    if (e.phase === 'garage_done') {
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
        choices: m.choices,
        colorHex: m.colorHex,
        revealedLabel: isId ? m.colorNameId : m.colorNameEn,
      };
      if (e.phaseElapsed >= GARAGE_DONE_SEC) {
        e.phase = 'idle';
        e.completed = true;
      }
      return { handled: true, speedMult: 0.9, active: true, hud };
    }
    return { handled: true, speedMult: 1, active: false, hud: null };
  }

  if (m.kind === 'traffic_light') {
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = 'light_red';
      e.phaseElapsed = 0;
      e.countdownValue = 3;
      e.promptSpoken = true;
      events.push({ type: 'light_red', moment: m });
      events.push({ type: 'light_tick', moment: m, value: 3 });
    }
    if (e.phase === 'light_red') {
      e.phaseElapsed += dt;
      const rem = Math.max(1, Math.min(3, Math.ceil(LIGHT_RED_SEC - e.phaseElapsed))) as 1 | 2 | 3;
      if (rem < e.countdownValue) {
        e.countdownValue = rem;
        events.push({ type: 'light_tick', moment: m, value: rem });
      }
      const hud: TourMomentHudSnapshot = {
        momentId: m.id,
        kind: m.kind,
        phase: e.phase,
        lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: isId ? m.promptId : m.promptEn,
        progress: Math.min(1, e.phaseElapsed / LIGHT_RED_SEC),
        accentColor: rem === 1 ? '#facc15' : '#ef4444',
        countdown: rem,
      };
      if (e.phaseElapsed >= LIGHT_RED_SEC) {
        e.phase = 'light_green';
        e.phaseElapsed = 0;
        e.doneSpoken = true;
        events.push({ type: 'light_green', moment: m });
      }
      return { handled: true, speedMult: 0, active: true, hud };
    }
    if (e.phase === 'light_green') {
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
      if (e.phaseElapsed >= LIGHT_GREEN_HOLD_SEC) {
        e.phase = 'idle';
        e.completed = true;
      }
      return { handled: true, speedMult: 1.25, active: true, hud };
    }
    return { handled: true, speedMult: 1, active: false, hud: null };
  }

  if (m.kind === 'shadow_stop' || m.kind === 'sound_mystery') {
    const isShadow = m.kind === 'shadow_stop';
    const cdPhase = isShadow ? 'shadow_countdown' : 'sound_countdown';
    const rvPhase = isShadow ? 'shadow_reveal' : 'sound_reveal';
    const totalCdSec = isShadow ? QUIZ_COUNTDOWN_SEC : SOUND_COUNTDOWN_SEC;
    if (e.phase === 'idle' && !e.completed && inRouteWindow && dist <= m.approachRadiusM) {
      e.phase = cdPhase;
      e.phaseElapsed = 0;
      e.countdownValue = isShadow ? 3 : 0;
      e.promptSpoken = true;
      events.push({ type: isShadow ? 'shadow_start' : 'sound_start', moment: m });
      if (isShadow) events.push({ type: 'shadow_tick', moment: m, value: 3 });
    }
    if (e.phase === cdPhase) {
      e.phaseElapsed += dt;
      let displayCd = 0;
      if (isShadow) {
        const rem = Math.max(1, Math.min(3, Math.ceil((totalCdSec - e.phaseElapsed) / (totalCdSec / 3)))) as 1 | 2 | 3;
        if (rem < e.countdownValue) {
          e.countdownValue = rem;
          events.push({ type: 'shadow_tick', moment: m, value: rem });
        }
        displayCd = rem;
      } else if (e.phaseElapsed >= SOUND_LISTEN_INTRO_SEC) {
        const rem = Math.max(1, Math.min(3, Math.ceil(totalCdSec - e.phaseElapsed))) as 1 | 2 | 3;
        if (e.countdownValue === 0 || rem < e.countdownValue) {
          e.countdownValue = rem;
          events.push({ type: 'sound_tick', moment: m, value: rem });
        }
        displayCd = rem;
      }
      const revealedNow = e.phaseElapsed >= totalCdSec;
      const hud: TourMomentHudSnapshot = {
        momentId: m.id,
        kind: m.kind,
        phase: revealedNow ? rvPhase : e.phase,
        lang,
        title: isId ? m.titleId : m.titleEn,
        subtitle: revealedNow
          ? (isId ? m.doneId : m.doneEn)
          : !isShadow && displayCd === 0
            ? (isId ? 'DENGARKAN SUARANYA!' : 'LISTEN CLOSELY!')
            : (isId ? m.promptId : m.promptEn),
        progress: Math.min(1, e.phaseElapsed / totalCdSec),
        accentColor: revealedNow ? '#34d399' : m.accentColor,
        countdown: revealedNow ? 0 : displayCd,
        hint: revealedNow ? undefined : (isId ? m.hintId : m.hintEn),
        revealedLabel: revealedNow ? (isId ? m.targetLabelId : m.targetLabelEn) : undefined,
        revealedEmoji: revealedNow ? m.targetEmoji : undefined,
        choices: m.choices,
        customItemId: m.customItemId,
      };
      if (revealedNow) {
        e.phase = rvPhase;
        e.phaseElapsed = 0;
        e.doneSpoken = true;
        events.push({ type: isShadow ? 'shadow_reveal' : 'sound_reveal', moment: m });
      }
      return { handled: true, speedMult: 0, active: true, hud };
    }
    if (e.phase === rvPhase) {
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
        revealedLabel: isId ? m.targetLabelId : m.targetLabelEn,
        revealedEmoji: m.targetEmoji,
        choices: m.choices,
        customItemId: m.customItemId,
      };
      if (e.phaseElapsed >= QUIZ_REVEAL_HOLD_SEC) {
        e.phase = 'idle';
        e.completed = true;
      }
      return { handled: true, speedMult: 0, active: true, hud };
    }
    return { handled: true, speedMult: 1, active: false, hud: null };
  }

  return { handled: false, speedMult: 1, active: false, hud: null };
}
