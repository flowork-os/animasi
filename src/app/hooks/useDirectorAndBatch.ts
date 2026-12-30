import { useCallback, useEffect, useRef, useState, type Dispatch, type MutableRefObject, type RefObject, type SetStateAction } from 'react';
import {
  buildBatchShortsQueue,
  serializeDirectorScript,
  validateDirectorScript,
  type BatchShortItem,
  type BirthdaySettings,
  type DirectorKeyframe,
  type DirectorScript,
  type GlobalLangCode,
  type SceneThemeEffect,
} from '../../sim/studioPro.ts';
import type { ModeId } from '../../sim/modeSandbox.ts';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';
import type { AppMode, RunSettings, SpellingSettings } from '../../sim/types.ts';

interface UseDirectorAndBatchParams {
  audioEngine: StudioAudioEngine;
  viewportRef: RefObject<SimulatorViewportHandle | null>;
  spelling: SpellingSettings;
  setSpelling: Dispatch<SetStateAction<SpellingSettings>>;
  setMode: Dispatch<SetStateAction<AppMode>>;
  setRunSettings: Dispatch<SetStateAction<RunSettings>>;
  setProOpen: Dispatch<SetStateAction<boolean>>;
  setGlobalLang: Dispatch<SetStateAction<GlobalLangCode>>;
  setThemeEffect: Dispatch<SetStateAction<SceneThemeEffect>>;
  setRescueModeActive: Dispatch<SetStateAction<boolean>>;
  setBirthdaySettings: Dispatch<SetStateAction<BirthdaySettings>>;
  globalLangRef: MutableRefObject<GlobalLangCode>;
  battleRecordFormatRef: MutableRefObject<'mp4' | 'webm'>;
  ensureMusicPlayingForRecordingRef: MutableRefObject<() => void>;
  recordKeyframeRef: MutableRefObject<((event: DirectorKeyframe['event'], value: string) => void) | null>;
  showToastRef: MutableRefObject<(msg: string, durationMs?: number) => void>;
  deactivateAllModesExcept: (keep: ModeId | 'none') => void;
  showEduPopup: (tag: string, big: string, label: string, color: string) => void;
}

export function useDirectorAndBatch({
  audioEngine,
  viewportRef,
  spelling,
  setSpelling,
  setMode,
  setRunSettings,
  setProOpen,
  setGlobalLang,
  setThemeEffect,
  setRescueModeActive,
  setBirthdaySettings,
  globalLangRef,
  battleRecordFormatRef,
  ensureMusicPlayingForRecordingRef,
  recordKeyframeRef,
  showToastRef,
  deactivateAllModesExcept,
  showEduPopup,
}: UseDirectorAndBatchParams) {
  const batchQueueRef = useRef<BatchShortItem[]>([]);
  const batchTimerRef = useRef<number | null>(null);
  const [batchStatus, setBatchStatus] = useState({ running: false, currentWord: '', index: 0, total: 0 });

  const [directorRecording, setDirectorRecording] = useState(false);
  const [directorPlaying, setDirectorPlaying] = useState(false);
  const directorStartRef = useRef<number>(0);
  const directorFramesRef = useRef<DirectorKeyframe[]>([]);
  const [directorKeyframeCount, setDirectorKeyframeCount] = useState(0);
  const [loadedScript, setLoadedScript] = useState<DirectorScript | null>(null);
  const directorTimersRef = useRef<number[]>([]);

  useEffect(() => {
    recordKeyframeRef.current = (event, value) => {
      if (!directorRecording) return;
      const t = Number(((Date.now() - directorStartRef.current) / 1000).toFixed(2));
      directorFramesRef.current.push({ t, event, value });
      setDirectorKeyframeCount(directorFramesRef.current.length);
    };
  }, [directorRecording, recordKeyframeRef]);

  const stopBatchShorts = useCallback(() => {
    if (batchTimerRef.current) {
      window.clearTimeout(batchTimerRef.current);
      batchTimerRef.current = null;
    }
    batchQueueRef.current = [];
    viewportRef.current?.stopVideoRecording();
    setBatchStatus({ running: false, currentWord: '', index: 0, total: 0 });
  }, [viewportRef]);

  const runNextBatchItem = useCallback(
    (items: BatchShortItem[], idx: number) => {
      if (idx >= items.length) {
        stopBatchShorts();
        showToastRef.current('Batch Shorts selesai! Cek daftar klip video untuk mengunduh.');
        return;
      }
      const item = items[idx];
      deactivateAllModesExcept('edu_spelling');
      setBatchStatus({ running: true, currentWord: item.word, index: idx + 1, total: items.length });
      setSpelling((prev) => ({
        ...prev,
        active: true,
        rawInput: item.word,
        wordIndex: 0,
        voiceLang: globalLangRef.current === 'id' ? 'id' : 'en',
      }));
      setMode('play');
      setRunSettings((r) => ({ ...r, active: false, paused: false, autoTraffic: false }));
      ensureMusicPlayingForRecordingRef.current();
      viewportRef.current?.startVideoRecording('9:16', '1080p', item.filename, battleRecordFormatRef.current);
      batchTimerRef.current = window.setTimeout(() => {
        viewportRef.current?.stopVideoRecording();
        batchTimerRef.current = window.setTimeout(() => {
          runNextBatchItem(items, idx + 1);
        }, 700);
      }, Math.round(item.durationSec * 1000));
    },
    [stopBatchShorts, deactivateAllModesExcept, setSpelling, setMode, setRunSettings, viewportRef, globalLangRef, ensureMusicPlayingForRecordingRef, battleRecordFormatRef, showToastRef],
  );

  const handleStartBatchShorts = useCallback(
    (rawWords: string) => {
      const items = buildBatchShortsQueue(rawWords, spelling.secondsPerLetter, spelling.celebrateSec);
      if (items.length === 0) {
        showToastRef.current('Masukkan minimal satu kata aman anak.');
        return;
      }
      audioEngine.unlock();
      batchQueueRef.current = items;
      setProOpen(false);
      runNextBatchItem(items, 0);
    },
    [audioEngine, runNextBatchItem, spelling.celebrateSec, spelling.secondsPerLetter, setProOpen, showToastRef],
  );

  const handleToggleDirectorRecord = useCallback(() => {
    if (directorRecording) {
      setDirectorRecording(false);
      const dur = Math.max(1, Number(((Date.now() - directorStartRef.current) / 1000).toFixed(1)));
      const script: DirectorScript = {
        version: 1,
        title: `Script ${new Date().toLocaleTimeString('id-ID')}`,
        createdAt: new Date().toISOString(),
        lang: globalLangRef.current,
        durationSec: dur,
        keyframes: [...directorFramesRef.current],
      };
      setLoadedScript(script);
      showToastRef.current(`Director Script disimpan (${script.keyframes.length} keyframe).`);
    } else {
      directorFramesRef.current = [];
      directorStartRef.current = Date.now();
      setDirectorKeyframeCount(0);
      setDirectorRecording(true);
      showToastRef.current('Merekam keyframe Director Script...');
    }
  }, [directorRecording, globalLangRef, showToastRef]);

  const handleExportDirectorScript = useCallback(() => {
    const script: DirectorScript = loadedScript ?? {
      version: 1,
      title: `FLOW Script ${new Date().toLocaleTimeString('id-ID')}`,
      createdAt: new Date().toISOString(),
      lang: globalLangRef.current,
      durationSec: directorFramesRef.current.length > 0 ? directorFramesRef.current[directorFramesRef.current.length - 1].t : 0,
      keyframes: [...directorFramesRef.current],
    };
    const blob = new Blob([serializeDirectorScript(script)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `flow-director-script-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    showToastRef.current('Director Script (.json) diunduh.');
  }, [loadedScript, globalLangRef, showToastRef]);

  const handleImportDirectorScript = useCallback(
    async (file: File) => {
      try {
        const parsed = validateDirectorScript(JSON.parse(await file.text()));
        if (!parsed) {
          showToastRef.current('File Director Script tidak valid.');
          return;
        }
        setLoadedScript(parsed);
        setDirectorKeyframeCount(parsed.keyframes.length);
        showToastRef.current(`Script "${parsed.title}" dimuat (${parsed.keyframes.length} keyframe).`);
      } catch {
        showToastRef.current('Gagal membaca file .json script.');
      }
    },
    [showToastRef],
  );

  const handlePlayDirectorScript = useCallback(() => {
    if (!loadedScript || loadedScript.keyframes.length === 0) return;
    directorTimersRef.current.forEach((id) => window.clearTimeout(id));
    directorTimersRef.current = [];
    setDirectorPlaying(true);
    setGlobalLang(loadedScript.lang);
    loadedScript.keyframes.forEach((kf) => {
      const id = window.setTimeout(() => {
        if (kf.event === 'theme') setThemeEffect(kf.value as SceneThemeEffect);
        else if (kf.event === 'word') setSpelling((s) => ({ ...s, active: true, rawInput: kf.value, wordIndex: 0 }));
        else if (kf.event === 'rescue') setRescueModeActive(kf.value === 'on');
        else if (kf.event === 'birthday') setBirthdaySettings((b) => ({ ...b, active: kf.value === 'on' }));
        else if (kf.event === 'letter') showEduPopup('SCRIPT', kf.value, kf.value, '#f59e0b');
      }, Math.max(0, Math.round(kf.t * 1000)));
      directorTimersRef.current.push(id);
    });
    const endId = window.setTimeout(() => {
      setDirectorPlaying(false);
      showToastRef.current('Replay Director Script selesai.');
    }, Math.round((loadedScript.durationSec + 1.5) * 1000));
    directorTimersRef.current.push(endId);
    setProOpen(false);
    showToastRef.current(`Memutar Director Script "${loadedScript.title}"...`);
  }, [loadedScript, setGlobalLang, setThemeEffect, setSpelling, setRescueModeActive, setBirthdaySettings, showEduPopup, setProOpen, showToastRef]);

  return {
    batchStatus,
    stopBatchShorts,
    handleStartBatchShorts,
    directorRecording,
    directorPlaying,
    directorKeyframeCount,
    loadedScript,
    handleToggleDirectorRecord,
    handleExportDirectorScript,
    handleImportDirectorScript,
    handlePlayDirectorScript,
  };
}
