import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { ColorTunnelSettings } from '../../sim/colorTunnel.ts';
import type { GuessSoundEpisodePlan, GuessSoundHudSnapshot } from '../../sim/eduModes/guessSound.ts';
import type { BattleHudState, BattleSettings } from '../../sim/battle.ts';
import type { BirthdaySettings } from '../../sim/studioPro.ts';
import type { ModeId } from '../../sim/modeSandbox.ts';
import type { BrushSettings, QuizState, RunSettings, SpellingSettings } from '../../sim/types.ts';
import type { SpellingHudState } from '../../components/SpellingPanel.tsx';

interface UseStudioDeactivateParams {
  audioEngine: StudioAudioEngine;
  quizNextTimerRef: MutableRefObject<number | null>;
  setSpelling: Dispatch<SetStateAction<SpellingSettings>>;
  setSpellingHud: Dispatch<SetStateAction<SpellingHudState | null>>;
  setQuiz: Dispatch<SetStateAction<QuizState>>;
  setColorTunnelSettings: Dispatch<SetStateAction<ColorTunnelSettings>>;
  setGuessSoundPlan: Dispatch<SetStateAction<GuessSoundEpisodePlan | null>>;
  setGuessSoundHud: Dispatch<SetStateAction<GuessSoundHudSnapshot | null>>;
  setBattleSettings: Dispatch<SetStateAction<BattleSettings>>;
  setBattleHud: Dispatch<SetStateAction<BattleHudState | null>>;
  setHeroHitMarker: Dispatch<SetStateAction<{ kind: 'hit' | 'kill'; seq: number } | null>>;
  setCountingDropActive: Dispatch<SetStateAction<boolean>>;
  setRescueModeActive: Dispatch<SetStateAction<boolean>>;
  setRescueSubtitle: Dispatch<SetStateAction<string | null>>;
  setBirthdaySettings: Dispatch<SetStateAction<BirthdaySettings>>;
  setElimRace: Dispatch<SetStateAction<{ active: boolean; racerIds: string[]; headingYaw: number; secLeft: number }>>;
  setBrush: Dispatch<SetStateAction<BrushSettings>>;
  setRunSettings: Dispatch<SetStateAction<RunSettings>>;
}

export function useStudioDeactivate(p: UseStudioDeactivateParams) {
  return useCallback(
    (keep: ModeId | 'none', opts?: { keepBirthday?: boolean; keepAutoTraffic?: boolean }) => {
      p.audioEngine.flushAllTransientAudio();
      if (p.quizNextTimerRef.current !== null) {
        window.clearTimeout(p.quizNextTimerRef.current);
        p.quizNextTimerRef.current = null;
      }
      if (keep !== 'edu_spelling') { p.setSpelling((s) => (s.active ? { ...s, active: false } : s)); p.setSpellingHud(null); }
      if (keep !== 'edu_quiz') p.setQuiz((q) => (q.active || q.targetObjectId ? { ...q, active: false, targetObjectId: null } : q));
      if (keep !== 'edu_color_tunnel') p.setColorTunnelSettings((c) => (c.active ? { ...c, active: false } : c));
      if (keep !== 'edu_guess_sound') { p.setGuessSoundPlan(null); p.setGuessSoundHud(null); }
      if (keep !== 'battle') { p.setBattleSettings((b) => (b.active ? { ...b, active: false } : b)); p.setBattleHud(null); p.setHeroHitMarker(null); }
      if (keep !== 'edu_counting_drop') p.setCountingDropActive(false);
      if (keep !== 'edu_rescue') { p.setRescueModeActive(false); p.setRescueSubtitle(null); }
      if (!opts?.keepBirthday && keep !== 'edu_spelling') p.setBirthdaySettings((b) => (b.active ? { ...b, active: false } : b));
      p.setElimRace((e) => (e.active ? { ...e, active: false, racerIds: [] } : e));
      p.setBrush((b) => (b.tool !== 'none' ? { ...b, tool: 'none' } : b));
      if (keep !== 'play_auto_run' && keep !== 'edu_color_tunnel') {
        p.setRunSettings((r) => ({ ...r, active: false, paused: false, drawingTrack: false, ...(opts?.keepAutoTraffic ? {} : { autoTraffic: keep === 'play_free' }) }));
      }
    },
    [p],
  );
}
