import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import { getCachedCustomQuizItems, loadCustomQuizItems } from '../../engine/customQuizStore.ts';
import { filterCustomItemsForMode } from '../../sim/customQuiz/index.ts';
import type { EpisodeFormatPreset } from '../../sim/eduAutoDirector.ts';
import { getModeProfile, type ModeId } from '../../sim/modeSandbox.ts';
import {
  buildShadowQuizEpisodePlan,
  type ShadowQuizEpisodePlan,
  type ShadowQuizHudSnapshot,
  type ShadowQuizLang,
  type ShadowQuizTheme,
} from '../../sim/shadowQuiz/index.ts';
import type { AppMode, CameraMode, SceneObject, TerrainState } from '../../sim/types.ts';
import type { RandomModeKey } from '../defaults.ts';

interface UseShadowQuizParams {
  audioEngine: StudioAudioEngine;
  terrain: TerrainState;
  objects: SceneObject[];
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
    async (opts: { nextTheme: ShadowQuizTheme; nextLang: ShadowQuizLang; nextFormat: EpisodeFormatPreset; shuffleMap: boolean }) => {
      p.audioEngine.unlock();
      const loaded = await loadCustomQuizItems();
      const customItems = filterCustomItemsForMode(loaded.length ? loaded : getCachedCustomQuizItems(), 'shadow');
      const mapPrep = opts.shuffleMap ? p.prepareRandomMapAndActor('quiz') : null;
      const targetTerrain = mapPrep ? mapPrep.nextTerrain : p.terrain;
      const targetObjects = mapPrep ? mapPrep.nextObjects : p.objects;
      const obstacles = targetObjects
        .filter((o) => o.visible !== false && o.interaction !== 'vehicle' && o.interaction !== 'character')
        .map((o) => ({
          x: o.position.x,
          z: o.position.z,
          radius: Math.max(10, Math.hypot(o.halfExtents?.x ?? 2, o.halfExtents?.z ?? 2) * (o.scale ?? 1) + 9),
        }));
      p.deactivateAllModesExcept('edu_shadow_quiz');
      p.audioEngine.applyModeAudioPolicy(getModeProfile('edu_shadow_quiz').audio);
      const roundCount = opts.nextFormat === 'short_9_16' ? 3 : 6;
      const nextPlan = buildShadowQuizEpisodePlan({
        theme: opts.nextTheme,
        lang: opts.nextLang,
        roundCount,
        loop: false,
        seed: Date.now() ^ Math.floor(Math.random() * 0xffffffff),
        mapSize: targetTerrain.size,
        mapId: targetTerrain.presetId,
        hostActorId: mapPrep?.pickedActor?.assetId,
        hostColor: mapPrep?.pickedActor?.color,
        recentWinnerIds: recentWinnersRef.current,
        customItems,
        obstacles,
      });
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
    void launchEpisode({ nextTheme: theme, nextLang: lang, nextFormat: format, shuffleMap: true });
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
    void launchEpisode({ nextTheme: theme, nextLang: lang, nextFormat: format, shuffleMap: false });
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
