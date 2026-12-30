import { useCallback, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { TIME_OF_DAY_PRESETS } from '../../sim/catalog.ts';
import { EpisodeHistoryLedger, generateUniqueEpisodeSpec, type EpisodeFormatPreset, type EpisodeLang } from '../../sim/eduAutoDirector.ts';
import { buildGuessSoundEpisodePlan, getGuessSoundLaneLabel, type GuessSoundEpisodePlan, type GuessSoundHudSnapshot, type SoundQuizTheme } from '../../sim/eduModes/guessSound.ts';
import { getModeProfile, type ModeId } from '../../sim/modeSandbox.ts';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { AppMode, MapPresetId, MusicTrackItem, RunSettings, TerrainState, VisualSettings } from '../../sim/types.ts';

interface UseGuessSoundParams {
  musicTracks: MusicTrackItem[];
  audioEngine: StudioAudioEngine;
  setVisual: Dispatch<SetStateAction<VisualSettings>>;
  setRunSettings: Dispatch<SetStateAction<RunSettings>>;
  setRecordAspect: Dispatch<SetStateAction<'16:9' | '9:16'>>;
  setMode: Dispatch<SetStateAction<AppMode>>;
  applyLoadedPreset: (id: MapPresetId, silent?: boolean, opts?: { skipAutoFocus?: boolean }) => { nextTerrain: TerrainState };
  deactivateAllModesExcept: (keep: ModeId | 'none') => void;
  showToast: (msg: string, durationMs?: number) => void;
}

export function useGuessSound(p: UseGuessSoundParams) {
  const ledgerRef = useRef<EpisodeHistoryLedger | null>(null);
  if (!ledgerRef.current) ledgerRef.current = new EpisodeHistoryLedger().load();
  const [guessSoundLang, setGuessSoundLang] = useState<EpisodeLang>('id');
  const [guessSoundFormat, setGuessSoundFormat] = useState<EpisodeFormatPreset>('short_9_16');
  const [guessSoundTheme, setGuessSoundTheme] = useState<SoundQuizTheme>('mixed');
  const [guessSoundPlan, setGuessSoundPlan] = useState<GuessSoundEpisodePlan | null>(null);
  const [guessSoundRunSeq, setGuessSoundRunSeq] = useState<number>(0);
  const [guessSoundHud, setGuessSoundHud] = useState<GuessSoundHudSnapshot | null>(null);
  const [guessSoundHistoryCount, setGuessSoundHistoryCount] = useState<number>(() => ledgerRef.current?.count() ?? 0);
  const [guessSoundLastSeedCode, setGuessSoundLastSeedCode] = useState<string | null>(null);
  const [guessSoundLastTitle, setGuessSoundLastTitle] = useState<string | null>(null);

  const handleStopGuessSound = useCallback(() => {
    p.audioEngine.stopGuessSoundAudio();
    setGuessSoundPlan(null);
    setGuessSoundHud(null);
    p.setRunSettings((r) => ({ ...r, paused: false }));
    p.showToast('Tebak Suara! dihentikan.');
  }, [p]);

  const handleResetGuessSoundHistory = useCallback(() => {
    ledgerRef.current?.clear(true);
    setGuessSoundHistoryCount(0);
    setGuessSoundLastSeedCode(null);
    setGuessSoundLastTitle(null);
    p.showToast('Riwayat episode anti-duplikat direset.');
  }, [p]);

  const handleStartGuessSound = useCallback(() => {
    p.audioEngine.unlock();
    const ledger = ledgerRef.current ?? new EpisodeHistoryLedger().load();
    ledgerRef.current = ledger;
    const spec = generateUniqueEpisodeSpec({
      mode: 'guess_sound', format: guessSoundFormat, lang: guessSoundLang,
      history: ledger.getAll(), availableMusicTrackIds: p.musicTracks.map((t) => t.id),
    });
    ledger.record(spec.fingerprint, true);
    setGuessSoundHistoryCount(ledger.count());
    setGuessSoundLastSeedCode(spec.seedCode);
    setGuessSoundLastTitle(spec.title);
    const loaded = p.applyLoadedPreset(spec.mapId, true, { skipAutoFocus: true });
    const plan = buildGuessSoundEpisodePlan({
      seed: spec.seed,
      lang: guessSoundLang,
      format: guessSoundFormat,
      theme: guessSoundTheme,
      mapSize: loaded.nextTerrain.size,
      mapId: spec.mapId,
      hostActorId: spec.actorId,
      cameraStyle: spec.cameraStyle,
      answerSlots: spec.answerSlots,
    });
    p.setVisual((v) => ({ ...v, timeOfDay: spec.timeOfDay, weather: spec.weather, ...TIME_OF_DAY_PRESETS[spec.timeOfDay] }));
    p.deactivateAllModesExcept('edu_guess_sound');
    p.audioEngine.setSandboxScope('play_guess_sound');
    p.audioEngine.applyModeAudioPolicy(getModeProfile('edu_guess_sound').audio);
    p.setRecordAspect(guessSoundFormat === 'short_9_16' ? '9:16' : '16:9');
    setGuessSoundPlan(plan);
    setGuessSoundRunSeq((n) => n + 1);
    p.setMode('play');
    p.showToast(`Tebak Suara! (${spec.seedCode}) di ${spec.mapId} • ${getGuessSoundLaneLabel(plan.lanePreset, guessSoundLang)}`);
  }, [guessSoundFormat, guessSoundLang, guessSoundTheme, p]);

  return {
    guessSoundLang, setGuessSoundLang, guessSoundFormat, setGuessSoundFormat,
    guessSoundTheme, setGuessSoundTheme, guessSoundPlan, setGuessSoundPlan,
    guessSoundRunSeq, guessSoundHud, setGuessSoundHud, guessSoundHistoryCount,
    guessSoundLastSeedCode, guessSoundLastTitle, handleStartGuessSound,
    handleStopGuessSound, handleResetGuessSoundHistory,
  };
}
