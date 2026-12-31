import { useCallback, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { BattleHudState, BattleSettings } from '../../sim/battle.ts';
import type { BirthdaySettings } from '../../sim/studioPro.ts';
import type { ModeId } from '../../sim/modeSandbox.ts';
import type { BrushSettings, QuizState, RunSettings, SpellingSettings } from '../../sim/types.ts';
import type { SpellingHudState } from '../../components/SpellingPanel.tsx';
import type { GuessSoundEpisodePlan, GuessSoundHudSnapshot } from '../../sim/eduModes/guessSound.ts';
import type { ColorEpisodePlan, ColorModeHudSnapshot } from '../../sim/colorMode/index.ts';
import type { GarageMatchEpisodePlan, GarageMatchHudSnapshot } from '../../sim/garageMatch/index.ts';
import type { ConvoyOrderEpisodePlan, ConvoyOrderHudSnapshot } from '../../sim/convoyOrder/index.ts';
import type { TourMomentHudSnapshot, TourMomentsPlan } from '../../sim/tourMoments/index.ts';
import type { ShadowQuizEpisodePlan, ShadowQuizHudSnapshot } from '../../sim/shadowQuiz/index.ts';
import type { CrashRaceHudSnapshot, CrashRacePlan } from '../../sim/crashRace/index.ts';
import type { EscapeRunHudSnapshot, EscapeRunPlan } from '../../sim/escapeRun/index.ts';
import type { TugHudSnapshot, TugPlan } from '../../sim/tugOfWar/index.ts';
import type { DominoHudSnapshot, DominoPlan } from '../../sim/dominoChain/index.ts';
import type { SqueezeGateHudSnapshot, SqueezeGatePlan } from '../../sim/squeezeGate/index.ts';
import type { FragileBridgeHudSnapshot, FragileBridgePlan } from '../../sim/fragileBridge/index.ts';
import type { RescueTeamHudSnapshot, RescueTeamPlan } from '../../sim/rescueTeam/index.ts';

interface UseStudioDeactivateParams {
  audioEngine: StudioAudioEngine;
  quizNextTimerRef: MutableRefObject<number | null>;
  setSpelling: Dispatch<SetStateAction<SpellingSettings>>;
  setSpellingHud: Dispatch<SetStateAction<SpellingHudState | null>>;
  setQuiz: Dispatch<SetStateAction<QuizState>>;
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
  setGuessSoundPlan: Dispatch<SetStateAction<GuessSoundEpisodePlan | null>>;
  setGuessSoundHud: Dispatch<SetStateAction<GuessSoundHudSnapshot | null>>;
  setColorModePlan: Dispatch<SetStateAction<ColorEpisodePlan | null>>;
  setColorModeHud: Dispatch<SetStateAction<ColorModeHudSnapshot | null>>;
  setGarageMatchPlan: Dispatch<SetStateAction<GarageMatchEpisodePlan | null>>;
  setGarageMatchHud: Dispatch<SetStateAction<GarageMatchHudSnapshot | null>>;
  setConvoyOrderPlan: Dispatch<SetStateAction<ConvoyOrderEpisodePlan | null>>;
  setConvoyOrderHud: Dispatch<SetStateAction<ConvoyOrderHudSnapshot | null>>;
  setTourMomentsPlan: Dispatch<SetStateAction<TourMomentsPlan | null>>;
  setTourMomentHud: Dispatch<SetStateAction<TourMomentHudSnapshot | null>>;
  setShadowQuizPlan: Dispatch<SetStateAction<ShadowQuizEpisodePlan | null>>;
  setShadowQuizHud: Dispatch<SetStateAction<ShadowQuizHudSnapshot | null>>;
  setCrashRacePlan: Dispatch<SetStateAction<CrashRacePlan | null>>;
  setCrashRaceHud: Dispatch<SetStateAction<CrashRaceHudSnapshot | null>>;
  setCrashRacePaused: Dispatch<SetStateAction<boolean>>;
  setEscapeRunPlan: Dispatch<SetStateAction<EscapeRunPlan | null>>;
  setEscapeRunHud: Dispatch<SetStateAction<EscapeRunHudSnapshot | null>>;
  setEscapeRunPaused: Dispatch<SetStateAction<boolean>>;
  setTugOfWarPlan: Dispatch<SetStateAction<TugPlan | null>>;
  setTugOfWarHud: Dispatch<SetStateAction<TugHudSnapshot | null>>;
  setTugOfWarPaused: Dispatch<SetStateAction<boolean>>;
  setDominoChainPlan: Dispatch<SetStateAction<DominoPlan | null>>;
  setDominoChainHud: Dispatch<SetStateAction<DominoHudSnapshot | null>>;
  setDominoChainPaused: Dispatch<SetStateAction<boolean>>;
  setSqueezeGatePlan: Dispatch<SetStateAction<SqueezeGatePlan | null>>;
  setSqueezeGateHud: Dispatch<SetStateAction<SqueezeGateHudSnapshot | null>>;
  setSqueezeGatePaused: Dispatch<SetStateAction<boolean>>;
  setFragileBridgePlan: Dispatch<SetStateAction<FragileBridgePlan | null>>;
  setFragileBridgeHud: Dispatch<SetStateAction<FragileBridgeHudSnapshot | null>>;
  setFragileBridgePaused: Dispatch<SetStateAction<boolean>>;
  setRescueTeamPlan: Dispatch<SetStateAction<RescueTeamPlan | null>>;
  setRescueTeamHud: Dispatch<SetStateAction<RescueTeamHudSnapshot | null>>;
  setRescueTeamPaused: Dispatch<SetStateAction<boolean>>;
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
      if (keep !== 'battle') { p.setBattleSettings((b) => (b.active ? { ...b, active: false } : b)); p.setBattleHud(null); p.setHeroHitMarker(null); }
      if (keep !== 'edu_counting_drop') p.setCountingDropActive(false);
      if (keep !== 'edu_rescue') { p.setRescueModeActive(false); p.setRescueSubtitle(null); }
      if (keep !== 'edu_guess_sound') { p.audioEngine.stopGuessSoundAudio(); p.setGuessSoundPlan(null); p.setGuessSoundHud(null); }
      if (keep !== 'edu_shadow_quiz') { p.setShadowQuizPlan(null); p.setShadowQuizHud(null); }
      if (keep !== 'edu_colors') { p.setColorModePlan(null); p.setColorModeHud(null); }
      if (keep !== 'edu_garage_match') { p.setGarageMatchPlan(null); p.setGarageMatchHud(null); }
      if (keep !== 'edu_convoy_order') { p.setConvoyOrderPlan(null); p.setConvoyOrderHud(null); }
      if (keep !== 'challenge_crash_race') { p.setCrashRacePlan(null); p.setCrashRaceHud(null); p.setCrashRacePaused(false); }
      if (keep !== 'challenge_escape_run') { p.setEscapeRunPlan(null); p.setEscapeRunHud(null); p.setEscapeRunPaused(false); }
      if (keep !== 'challenge_tug_of_war') { p.setTugOfWarPlan(null); p.setTugOfWarHud(null); p.setTugOfWarPaused(false); }
      if (keep !== 'challenge_domino_chain') { p.setDominoChainPlan(null); p.setDominoChainHud(null); p.setDominoChainPaused(false); }
      if (keep !== 'challenge_squeeze_gate') { p.setSqueezeGatePlan(null); p.setSqueezeGateHud(null); p.setSqueezeGatePaused(false); }
      if (keep !== 'challenge_fragile_bridge') { p.setFragileBridgePlan(null); p.setFragileBridgeHud(null); p.setFragileBridgePaused(false); }
      if (keep !== 'challenge_rescue_team') { p.setRescueTeamPlan(null); p.setRescueTeamHud(null); p.setRescueTeamPaused(false); }
      if (!opts?.keepBirthday && keep !== 'edu_spelling') p.setBirthdaySettings((b) => (b.active ? { ...b, active: false } : b));
      p.setElimRace((e) => (e.active ? { ...e, active: false, racerIds: [] } : e));
      p.setBrush((b) => (b.tool !== 'none' ? { ...b, tool: 'none' } : b));
      if (keep !== 'play_auto_run') {
        p.setTourMomentsPlan(null);
        p.setTourMomentHud(null);
        p.setRunSettings((r) => ({ ...r, active: false, paused: false, drawingTrack: false, ...(opts?.keepAutoTraffic ? {} : { autoTraffic: keep === 'play_free' }) }));
      }
    },
    [p],
  );
}
