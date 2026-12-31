import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { EpisodeFormatPreset } from '../../sim/eduAutoDirector.ts';
import { getModeProfile, type ModeId } from '../../sim/modeSandbox.ts';
import {
  buildShadowQuizEpisodePlan,
  type ShadowQuizEpisodePlan,
  type ShadowQuizHudSnapshot,
  type ShadowQuizLang,
  type ShadowQuizTheme,
} from '../../sim/shadowQuiz/index.ts';
import type { AppMode, CameraMode } from '../../sim/types.ts';

interface UseShadowQuizParams {
  audioEngine: StudioAudioEngine;
  setMode: Dispatch<SetStateAction<AppMode>>;
  setCameraMode: Dispatch<SetStateAction<CameraMode>>;
  deactivateAllModesExcept: (keep: ModeId | 'none') => void;
  showToast: (msg: string, durationMs?: number) => void;
}

export function useShadowQuiz(p: UseShadowQuizParams) {
  const [theme, setTheme] = useState<ShadowQuizTheme>('mixed');
  const [lang, setLang] = useState<ShadowQuizLang>('id');
  const [format, setFormat] = useState<EpisodeFormatPreset>('short_9_16');
  const [autoLoop, setAutoLoop] = useState(true);
  const [plan, setPlan] = useState<ShadowQuizEpisodePlan | null>(null);
  const [hud, setHud] = useState<ShadowQuizHudSnapshot | null>(null);
  const [runSeq, setRunSeq] = useState(0);

  const seqRef = useRef(0);
  const recentWinnersRef = useRef<string[]>([]);
  const autoLoopRef = useRef(autoLoop);
  autoLoopRef.current = autoLoop;

  const launchEpisode = useCallback(
    (nextTheme: ShadowQuizTheme, nextLang: ShadowQuizLang, nextFormat: EpisodeFormatPreset) => {
      p.audioEngine.unlock();
      p.deactivateAllModesExcept('edu_shadow_quiz');
      p.audioEngine.applyModeAudioPolicy(getModeProfile('edu_shadow_quiz').audio);
      const roundCount = nextFormat === 'short_9_16' ? 3 : 6;
      const nextPlan = buildShadowQuizEpisodePlan({
        theme: nextTheme,
        lang: nextLang,
        roundCount,
        loop: false,
        seed: Date.now() ^ Math.floor(Math.random() * 0xffffffff),
        recentWinnerIds: recentWinnersRef.current,
      });
      // Remember recent winners so back-to-back episodes never repeat silhouettes
      recentWinnersRef.current = [
        ...nextPlan.rounds.map((r) => r.winner.assetId),
        ...recentWinnersRef.current,
      ].slice(0, 14);

      seqRef.current += 1;
      setRunSeq(seqRef.current);
      setPlan(nextPlan);
      setHud(null);
      p.setCameraMode('cinematic');
      p.setMode('play');
    },
    [p],
  );

  const handleStartShadowQuiz = useCallback(() => {
    launchEpisode(theme, lang, format);
    p.showToast(`Tebak Bayangan 3D dimulai (${format === 'short_9_16' ? '3 ronde' : '6 ronde'})!`);
  }, [format, lang, launchEpisode, p, theme]);

  const handleStopShadowQuiz = useCallback(() => {
    p.audioEngine.flushAllTransientAudio();
    setPlan(null);
    setHud(null);
    p.setMode('editor');
  }, [p]);

  const handleShadowQuizLoopNext = useCallback(() => {
    if (!autoLoopRef.current) {
      p.showToast('Semua ronde Tebak Bayangan 3D selesai!');
      setPlan(null);
      setHud(null);
      p.setMode('editor');
      return;
    }
    launchEpisode(theme, lang, format);
  }, [format, lang, launchEpisode, p, theme]);

  return {
    theme, setTheme,
    lang, setLang,
    format, setFormat,
    autoLoop, setAutoLoop,
    plan, setPlan,
    hud, setHud,
    runSeq,
    handleStartShadowQuiz,
    handleStopShadowQuiz,
    handleShadowQuizLoopNext,
  };
}
