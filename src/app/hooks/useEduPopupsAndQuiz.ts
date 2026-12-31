import { useCallback, useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import {
  buildAutoTourWaypoints, filterKidsSafeWords, getAnimalEduInfo,
  getNumberWordEn, getNumberWordId, loadWordPlaylists, saveWordPlaylists,
} from '../../sim/edu.ts';
import type { AdBillboardsConfig } from '../../sim/adBillboards.ts';
import { formatActorDisplayName, pickFallbackMainActor, resolveTourMainActor } from '../../sim/actorModes.ts';
import { getPhonicsInfo, type DirectorKeyframe } from '../../sim/studioPro.ts';
import type { ModeId } from '../../sim/modeSandbox.ts';
import type { AutoViewMode } from '../../components/RunPanel.tsx';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { AppMode, CameraMode, RunSettings, SceneObject, SpellingSettings, TerrainState, WordPlaylist } from '../../sim/types.ts';
import { getShapeSymbol, type RandomModeKey } from '../defaults.ts';
import { buildTourMomentsPlan, type TourMomentHudSnapshot, type TourMomentsPlan } from '../../sim/tourMoments/index.ts';
import { getCachedCustomQuizItems } from '../../engine/customQuizStore.ts';
import { sampleTerrainHeight } from '../../sim/physics/terrain.ts';
import { useQuizMode } from './useQuizMode.ts';

const SCENE_HIST_KEY = 'flow_scene_director_hist_v1';

function readRecentOpeningIds(): string[] {
  try {
    const raw = window.localStorage.getItem(SCENE_HIST_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string').slice(-5) : [];
  } catch {
    return [];
  }
}

function pushRecentOpeningId(id: string | undefined): void {
  if (!id) return;
  try {
    const next = [...readRecentOpeningIds().filter((x) => x !== id), id].slice(-5);
    window.localStorage.setItem(SCENE_HIST_KEY, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
}

export interface EduPopupState { tag: string; big: string; label: string; color: string; seq: number; }

interface UseEduPopupsAndQuizParams {
  objects: SceneObject[];
  setObjects: Dispatch<SetStateAction<SceneObject[]>>;
  trackTargetObj: SceneObject | null;
  terrain: TerrainState;
  spelling: SpellingSettings;
  setSpelling: Dispatch<SetStateAction<SpellingSettings>>;
  setRunSettings: Dispatch<SetStateAction<RunSettings>>;
  setCameraMode: Dispatch<SetStateAction<CameraMode>>;
  setMode: Dispatch<SetStateAction<AppMode>>;
  tourActorSelection: 'random' | string;
  autoView: AutoViewMode;
  adBillboardsConfig: AdBillboardsConfig;
  audioEngine: StudioAudioEngine;
  battleActiveRef: MutableRefObject<boolean>;
  phonicsModeRef: MutableRefObject<boolean>;
  recordKeyframeRef: MutableRefObject<((event: DirectorKeyframe['event'], value: string) => void) | null>;
  deactivateAllModesExcept: (keep: ModeId | 'none', opts?: { keepBirthday?: boolean; keepAutoTraffic?: boolean }) => void;
  prepareRandomMapAndActor: (subMode: RandomModeKey) => { nextTerrain: TerrainState; nextObjects: SceneObject[]; pickedActor: SceneObject | null; mapChanged: boolean };
  showToast: (msg: string, durationMs?: number) => void;
}

export function useEduPopupsAndQuiz(p: UseEduPopupsAndQuizParams) {
  const eduPopupTimerRef = useRef<number | null>(null);
  const quizNextTimerRef = useRef<number | null>(null);
  const tourMomentsSeqRef = useRef(0);
  const [eduPopup, setEduPopup] = useState<EduPopupState | null>(null);
  const [tourMomentsPlan, setTourMomentsPlan] = useState<TourMomentsPlan | null>(null);
  const [tourMomentHud, setTourMomentHud] = useState<TourMomentHudSnapshot | null>(null);
  const [wordPlaylists, setWordPlaylists] = useState<WordPlaylist[]>(() => loadWordPlaylists());

  const showEduPopup = useCallback((tag: string, big: string, label: string, color: string) => {
    if (p.battleActiveRef.current) return;
    setEduPopup((prev) => ({ tag, big, label, color, seq: (prev?.seq ?? 0) + 1 }));
    if (eduPopupTimerRef.current !== null) window.clearTimeout(eduPopupTimerRef.current);
    eduPopupTimerRef.current = window.setTimeout(() => { setEduPopup(null); eduPopupTimerRef.current = null; }, 1750);
  }, [p.battleActiveRef]);

  const clearEduTimers = useCallback(() => {
    if (eduPopupTimerRef.current !== null) { window.clearTimeout(eduPopupTimerRef.current); eduPopupTimerRef.current = null; }
    if (quizNextTimerRef.current !== null) { window.clearTimeout(quizNextTimerRef.current); quizNextTimerRef.current = null; }
  }, []);

  const quizState = useQuizMode({
    objects: p.objects, trackTargetObj: p.trackTargetObj, terrain: p.terrain, spelling: p.spelling,
    setSpelling: p.setSpelling, setCameraMode: p.setCameraMode, setMode: p.setMode, autoView: p.autoView,
    adBillboardsConfig: p.adBillboardsConfig, audioEngine: p.audioEngine, quizNextTimerRef,
    deactivateAllModesExcept: p.deactivateAllModesExcept, prepareRandomMapAndActor: p.prepareRandomMapAndActor,
    showEduPopup, showToast: p.showToast,
  });

  const handleLetterHit = useCallback((letter: string, color: string) => {
    if (p.phonicsModeRef.current) {
      const info = getPhonicsInfo(letter);
      showEduPopup(`PHONICS ${info.phonetic}`, info.emoji, `${info.letter} - ${info.word}`.toUpperCase(), info.color);
    } else showEduPopup('LETTER', letter, letter, color);
    p.recordKeyframeRef.current?.('letter', letter);
  }, [p.phonicsModeRef, p.recordKeyframeRef, showEduPopup]);

  const handleShapeHit = useCallback((shapeLabel: string, color: string) => {
    showEduPopup('SHAPE', getShapeSymbol(shapeLabel), shapeLabel.toUpperCase(), color);
  }, [showEduPopup]);

  const handleNumberHit = useCallback((num: number, color: string) => {
    showEduPopup('NUMBER', String(num), `${getNumberWordEn(num)} / ${getNumberWordId(num)}`.toUpperCase(), color);
  }, [showEduPopup]);

  const handleAnimalHit = useCallback((assetId: string) => {
    const info = getAnimalEduInfo(assetId);
    if (info) showEduPopup('ANIMAL', info.labelEn.slice(0, 3).toUpperCase(), info.voiceLineEn.toUpperCase(), info.badgeColor);
  }, [showEduPopup]);

  const handleColorWash = useCallback((objectId: string, newColorHex: string, phrase: string) => {
    p.setObjects((prev) => prev.map((o) => (o.id === objectId ? { ...o, color: newColorHex } : o)));
    showEduPopup('COLOR', '★', phrase.toUpperCase(), newColorHex);
  }, [p.setObjects, showEduPopup]);

  const customAzInputRef = useRef(p.spelling.customAzInput ?? '');
  customAzInputRef.current = p.spelling.customAzInput ?? '';

  const handleStartAutoTour = useCallback((kind: 'az' | 'shapes') => {
    p.audioEngine.unlock();
    const rawCustomAz = kind === 'az' ? customAzInputRef.current.trim() : '';
    let safeCustomAz = '';
    if (rawCustomAz) {
      const safe = filterKidsSafeWords(rawCustomAz);
      if (safe.blocked.length > 0) p.showToast(`Filter Anak melewati kata: ${safe.blocked.join(', ')}`);
      safeCustomAz = safe.safeRaw;
    }
    const { nextTerrain, nextObjects, pickedActor } = p.prepareRandomMapAndActor(kind);
    const tourRunner = pickedActor ?? resolveTourMainActor(nextObjects, p.tourActorSelection === 'random' ? null : p.spelling.tourActorId) ?? pickFallbackMainActor(nextObjects);
    if (!tourRunner) { p.showToast('Tambahkan kendaraan terlebih dahulu.'); return; }
    const safeHalfM = Math.max(52, Math.min(132, (nextTerrain?.size ?? p.terrain.size) * 0.36));
    const res = buildAutoTourWaypoints(
      nextObjects,
      kind,
      { x: tourRunner.position.x, z: tourRunner.position.z },
      kind === 'az' ? safeCustomAz : undefined,
      safeHalfM,
    );
    if (res.waypoints.length < 2) {
      p.showToast(kind === 'az' ? 'Balok huruf A–Z tidak cukup di peta ini.' : 'Bentuk 3D tidak cukup di peta ini.');
      return;
    }
    tourMomentsSeqRef.current += 1;
    const recentOpeningIds = readRecentOpeningIds();
    const customItems = getCachedCustomQuizItems();
    const targetTerrain = nextTerrain ?? p.terrain;
    const plan = buildTourMomentsPlan({
      kind,
      lang: p.spelling.voiceLang === 'id' ? 'id' : 'en',
      runnerId: tourRunner.id,
      waypoints: res.waypoints,
      customAzInput: kind === 'az' ? safeCustomAz : undefined,
      customWords: res.customWords,
      wordRoutes: res.wordRoutes,
      letterWaypoints: res.letterWaypoints,
      loopClosed: true,
      seed: Date.now() & 0xfffffff,
      seq: tourMomentsSeqRef.current,
      recentOpeningIds,
      customItems,
      sampleHeight: (x, z) => sampleTerrainHeight(targetTerrain, x, z),
    });
    pushRecentOpeningId(plan.moments.find((m) => m.kind !== 'word_complete')?.kind);
    p.setObjects(nextObjects.map((o) => (o.id === tourRunner.id ? { ...o, waypoints: res.waypoints } : o)));
    p.deactivateAllModesExcept('play_auto_run');
    setTourMomentHud(null);
    setTourMomentsPlan(plan);
    p.setSpelling((s) => ({ ...s, tourActorId: tourRunner.id, tourMode: kind, ...(kind === 'az' ? { customAzInput: safeCustomAz } : {}) }));
    p.setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false, loop: true }));
    p.setCameraMode(p.autoView === 'top' ? 'top' : p.autoView === 'follow' ? 'follow' : 'cinematic');
    p.setMode('play');
    const momentTag = res.wordRoutes?.length
      ? ' + Subtitle Kata, Cuci Mobil & Jembatan!'
      : ` (${plan.moments.length} adegan acak)`;
    const azLabel = res.customWords && res.customWords.length > 0 ? res.customWords.join(' · ') : `${res.visitedLabels.length} huruf`;
    p.showToast(
      kind === 'az'
        ? `Auto A→Z (${formatActorDisplayName(tourRunner)}): ${azLabel}${momentTag}`
        : `Shape Tour (${formatActorDisplayName(tourRunner)}): ${res.visitedLabels.length} bentuk${momentTag}`,
      3600,
    );
  }, [p]);

  const handleSavePlaylist = useCallback((name: string, rawInput: string) => {
    const safe = filterKidsSafeWords(rawInput);
    if (safe.words.length === 0) { p.showToast('Tidak ada kata aman yang valid untuk disimpan.'); return; }
    const nextItem: WordPlaylist = { id: `pl_${Date.now().toString(36)}`, name: name.slice(0, 18), words: safe.words, rawInput: safe.safeRaw, builtIn: false };
    setWordPlaylists((prev) => { const updated = [...prev, nextItem]; saveWordPlaylists(updated); return updated; });
    p.showToast(`Playlist "${nextItem.name}" tersimpan!`);
  }, [p.showToast]);

  const handleDeletePlaylist = useCallback((id: string) => {
    setWordPlaylists((prev) => { const updated = prev.filter((item) => item.id !== id || item.builtIn); saveWordPlaylists(updated); return updated; });
    p.showToast('Playlist dihapus.');
  }, [p.showToast]);

  return {
    eduPopup, setEduPopup, showEduPopup, clearEduTimers, eduPopupTimerRef, quizNextTimerRef,
    tourMomentsPlan, setTourMomentsPlan, tourMomentHud, setTourMomentHud,
    wordPlaylists, ...quizState, handleLetterHit, handleShapeHit, handleNumberHit,
    handleAnimalHit, handleColorWash, handleStartAutoTour, handleSavePlaylist, handleDeletePlaylist,
  };
}
