import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import {
  buildConvoyOrderEpisodePlan,
  parseCustomConvoyList,
  type ConvoyOrderEpisodePlan,
  type ConvoyOrderHudSnapshot,
  type ConvoySequenceMode,
} from '../../sim/convoyOrder/index.ts';
import type { EpisodeFormatPreset, EpisodeLang } from '../../sim/eduAutoDirector.ts';
import { getModeProfile, type ModeId } from '../../sim/modeSandbox.ts';
import type { AppMode, CameraMode, SceneObject, TerrainState } from '../../sim/types.ts';
import type { RandomModeKey } from '../defaults.ts';

interface UseConvoyOrderParams {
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

export function useConvoyOrder(p: UseConvoyOrderParams) {
  const [sequenceMode, setSequenceMode] = useState<ConvoySequenceMode>('numbers_10');
  const [customText, setCustomText] = useState<string>('jeruk,angur,durian');
  const [lang, setLang] = useState<EpisodeLang>('id');
  const [format, setFormat] = useState<EpisodeFormatPreset>('short_9_16');
  const [autoLoop, setAutoLoop] = useState(true);
  const [plan, setPlan] = useState<ConvoyOrderEpisodePlan | null>(null);
  const [hud, setHud] = useState<ConvoyOrderHudSnapshot | null>(null);
  const [runSeq, setRunSeq] = useState(0);
  const seqRef = useRef(0);
  const prevLeaderRef = useRef<string | null>(null);
  const customIndexRef = useRef(0);
  const autoLoopRef = useRef(autoLoop);
  autoLoopRef.current = autoLoop;
  const sequenceModeRef = useRef(sequenceMode);
  sequenceModeRef.current = sequenceMode;
  const customTextRef = useRef(customText);
  customTextRef.current = customText;

  const launchEpisode = useCallback(
    (opts: {
      nextSeqMode: ConvoySequenceMode;
      nextCustomList: string[];
      nextCustomIndex: number;
      nextLang: EpisodeLang;
      nextFormat: EpisodeFormatPreset;
      shuffleMap: boolean;
    }) => {
      p.audioEngine.unlock();
      const mapPrep = opts.shuffleMap ? p.prepareRandomMapAndActor('quiz') : null;
      const terrainSize = mapPrep?.nextTerrain.size ?? p.terrain.size;
      p.deactivateAllModesExcept('edu_convoy_order');
      p.audioEngine.applyModeAudioPolicy(getModeProfile('edu_convoy_order').audio);
      const isCustom = opts.nextSeqMode === 'custom';
      const safeIdx = opts.nextCustomList.length > 0 ? opts.nextCustomIndex % opts.nextCustomList.length : 0;
      const word = isCustom ? opts.nextCustomList[safeIdx] : undefined;
      customIndexRef.current = safeIdx;
      const nextPlan = buildConvoyOrderEpisodePlan({
        seed: (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0,
        sequenceMode: opts.nextSeqMode,
        customText: word,
        customQueueIndex: isCustom ? safeIdx : undefined,
        customQueueTotal: isCustom ? opts.nextCustomList.length : undefined,
        lang: opts.nextLang,
        format: opts.nextFormat,
        terrainSize,
        prevLeaderAssetId: prevLeaderRef.current,
      });
      prevLeaderRef.current = nextPlan.leader.assetId;
      seqRef.current += 1;
      setRunSeq(seqRef.current);
      setPlan(nextPlan);
      setHud(null);
      p.setCameraMode('cinematic');
      p.setMode('play');
    },
    [p],
  );

  const handleStartConvoyOrder = useCallback(() => {
    const activeMode = sequenceModeRef.current;
    const list = parseCustomConvoyList(customTextRef.current);
    launchEpisode({
      nextSeqMode: activeMode,
      nextCustomList: list,
      nextCustomIndex: 0,
      nextLang: lang,
      nextFormat: format,
      shuffleMap: true,
    });
    p.showToast(
      activeMode === 'custom' && list.length > 1
        ? `Konvoi Rakit dimulai! (${list.length} kata)`
        : 'Konvoi Rakit dimulai!',
    );
  }, [format, lang, launchEpisode, p]);

  const handleStopConvoyOrder = useCallback(() => {
    p.audioEngine.flushAllTransientAudio();
    setPlan(null);
    setHud(null);
    p.setMode('editor');
  }, [p]);

  const handleConvoyOrderLoopNext = useCallback(() => {
    const activeMode = sequenceModeRef.current;
    const list = parseCustomConvoyList(customTextRef.current);
    const hasNextInQueue = activeMode === 'custom' && customIndexRef.current + 1 < list.length;

    if (!hasNextInQueue && !autoLoopRef.current) {
      p.showToast(activeMode === 'custom' && list.length > 1 ? 'Semua kata selesai dirakit!' : 'Konvoi Rakit selesai!');
      setPlan(null);
      setHud(null);
      p.setMode('editor');
      return;
    }

    const nextIdx = activeMode === 'custom' ? (customIndexRef.current + 1) % list.length : 0;
    launchEpisode({
      nextSeqMode: activeMode,
      nextCustomList: list,
      nextCustomIndex: nextIdx,
      nextLang: lang,
      nextFormat: format,
      shuffleMap: true,
    });
  }, [format, lang, launchEpisode, p]);

  return {
    sequenceMode, setSequenceMode,
    customText, setCustomText,
    lang, setLang,
    format, setFormat,
    autoLoop, setAutoLoop,
    plan, setPlan, hud, setHud, runSeq,
    handleStartConvoyOrder, handleStopConvoyOrder, handleConvoyOrderLoopNext,
  };
}
