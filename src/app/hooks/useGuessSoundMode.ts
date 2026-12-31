import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import { getCachedCustomQuizItems, loadCustomQuizItems } from '../../engine/customQuizStore.ts';
import { filterCustomItemsForMode } from '../../sim/customQuiz/index.ts';
import type { EpisodeFormatPreset, EpisodeLang } from '../../sim/eduAutoDirector.ts';
import {
  buildGuessSoundEpisodePlan,
  type GuessSoundEpisodePlan,
  type GuessSoundHudSnapshot,
  type SoundQuizTheme,
} from '../../sim/eduModes/guessSound.ts';
import { getModeProfile, type ModeId } from '../../sim/modeSandbox.ts';
import type { AppMode, CameraMode, SceneObject, TerrainState } from '../../sim/types.ts';
import type { RandomModeKey } from '../defaults.ts';

interface UseGuessSoundModeParams {
  audioEngine: StudioAudioEngine;
  terrain: TerrainState;
  setMode: Dispatch<SetStateAction<AppMode>>;
  setCameraMode: Dispatch<SetStateAction<CameraMode>>;
  deactivateAllModesExcept: (keep: ModeId | 'none') => void;
  prepareRandomMapAndActor: (subMode: RandomModeKey) => {
    nextTerrain: TerrainState;
    nextObjects: SceneObject[];
    pickedActor: SceneObject | null;
    mapChanged: boolean;
  };
  showToast: (msg: string, durationMs?: number) => void;
}

export function useGuessSoundMode(p: UseGuessSoundModeParams) {
  const [theme, setTheme] = useState<SoundQuizTheme>('mixed');
  const [lang, setLang] = useState<EpisodeLang>('id');
  const [format, setFormat] = useState<EpisodeFormatPreset>('short_9_16');
  const [autoLoop, setAutoLoop] = useState(true);
  const [plan, setPlan] = useState<GuessSoundEpisodePlan | null>(null);
  const [hud, setHud] = useState<GuessSoundHudSnapshot | null>(null);
  const [runSeq, setRunSeq] = useState(0);
  const seqRef = useRef(0);
  const autoLoopRef = useRef(autoLoop);
  autoLoopRef.current = autoLoop;

  const launchEpisode = useCallback(
    async (opts: { nextTheme: SoundQuizTheme; nextLang: EpisodeLang; nextFormat: EpisodeFormatPreset; shuffleMap: boolean }) => {
      p.audioEngine.unlock();
      const loaded = await loadCustomQuizItems();
      const customItems = filterCustomItemsForMode(loaded.length ? loaded : getCachedCustomQuizItems(), 'sound');
      const mapPrep = opts.shuffleMap ? p.prepareRandomMapAndActor('quiz') : null;
      const targetTerrain = mapPrep ? mapPrep.nextTerrain : p.terrain;
      p.deactivateAllModesExcept('edu_guess_sound');
      p.audioEngine.applyModeAudioPolicy(getModeProfile('edu_guess_sound').audio);
      const nextPlan = buildGuessSoundEpisodePlan({
        seed: Date.now() ^ Math.floor(Math.random() * 0xffffffff),
        lang: opts.nextLang,
        format: opts.nextFormat,
        theme: opts.nextTheme,
        roundCount: opts.nextFormat === 'short_9_16' ? 4 : 8,
        mapSize: targetTerrain.size,
        mapId: targetTerrain.presetId,
        hostActorId: mapPrep?.pickedActor?.assetId,
        hostColor: mapPrep?.pickedActor?.color,
        customItems,
      });
      seqRef.current += 1;
      setRunSeq(seqRef.current);
      setPlan(nextPlan);
      setHud(null);
      p.setCameraMode('cinematic');
      p.setMode('play');
    },
    [p],
  );

  const handleStartGuessSound = useCallback(() => {
    void launchEpisode({ nextTheme: theme, nextLang: lang, nextFormat: format, shuffleMap: true });
    p.showToast(`Tebak Suara dimulai (${format === 'short_9_16' ? '4 ronde' : '8 ronde'})!`);
  }, [format, lang, launchEpisode, p, theme]);

  const handleStopGuessSound = useCallback(() => {
    p.audioEngine.stopGuessSoundAudio();
    p.audioEngine.flushAllTransientAudio();
    setPlan(null);
    setHud(null);
    p.setMode('editor');
  }, [p]);

  const handleGuessSoundLoopNext = useCallback(() => {
    if (!autoLoopRef.current) {
      p.showToast('Semua ronde Tebak Suara selesai!');
      p.audioEngine.stopGuessSoundAudio();
      setPlan(null);
      setHud(null);
      p.setMode('editor');
      return;
    }
    void launchEpisode({ nextTheme: theme, nextLang: lang, nextFormat: format, shuffleMap: false });
  }, [format, lang, launchEpisode, p, theme]);

  return {
    theme,
    setTheme,
    lang,
    setLang,
    format,
    setFormat,
    autoLoop,
    setAutoLoop,
    plan,
    setPlan,
    hud,
    setHud,
    runSeq,
    handleStartGuessSound,
    handleStopGuessSound,
    handleGuessSoundLoopNext,
  };
}
