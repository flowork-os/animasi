import { useCallback, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { buildPresetObjects, DEFAULT_VISUAL_SETTINGS, getPreset, TIME_OF_DAY_PRESETS } from '../../sim/catalog.ts';
import { createTerrainForPreset, resizeTerrain } from '../../sim/physics.ts';
import { applyVehicleRole } from '../../sim/traffic.ts';
import { isPrimaryRoleEligible, pickFallbackMainActor } from '../../sim/actorModes.ts';
import { buildBackupPayload, estimateStorageUsageBytes, listSavedMaps, parseBackupPayload, saveAutosave, upsertSavedMap } from '../../sim/storage.ts';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';
import type { MapPresetId, RunSettings, SavedMapSlot, SceneObject, SpellingSettings, TerrainState, VisualSettings } from '../../sim/types.ts';
import { pickRandomEligibleActor, pickRandomPresetId, type RandomModeKey } from '../defaults.ts';

interface UseTerrainAndMapsParams {
  mapName: string; setMapName: Dispatch<SetStateAction<string>>;
  terrain: TerrainState; setTerrain: Dispatch<SetStateAction<TerrainState>>;
  visual: VisualSettings; setVisual: Dispatch<SetStateAction<VisualSettings>>;
  objects: SceneObject[]; setObjects: Dispatch<SetStateAction<SceneObject[]>>;
  runSettings: RunSettings; setRunSettings: Dispatch<SetStateAction<RunSettings>>;
  setSpelling: Dispatch<SetStateAction<SpellingSettings>>;
  setSelectedId: Dispatch<SetStateAction<string | null>>;
  setSaveMapOpen: Dispatch<SetStateAction<boolean>>;
  mapSelection: 'random' | MapPresetId; setMapSelection: Dispatch<SetStateAction<'random' | MapPresetId>>;
  tourActorSelection: 'random' | string; battleHeroSelection: 'random' | string;
  viewportRef: RefObject<SimulatorViewportHandle | null>;
  showToast: (msg: string, durationMs?: number) => void;
}

export function useTerrainAndMaps(p: UseTerrainAndMapsParams) {
  const terrainUndoRef = useRef<TerrainState[]>([]);
  const [undoCount, setUndoCount] = useState(0);
  const [savedMaps, setSavedMaps] = useState<SavedMapSlot[]>(() => listSavedMaps());
  const [storageBytes, setStorageBytes] = useState(() => estimateStorageUsageBytes());

  const handleTerrainChange = useCallback((next: TerrainState) => {
    p.setTerrain((prev) => {
      if (terrainUndoRef.current.length === 0 || prev.heights !== next.heights) {
        if (terrainUndoRef.current.length > 18) terrainUndoRef.current.shift();
        terrainUndoRef.current.push(prev); setUndoCount(terrainUndoRef.current.length);
      }
      return next;
    });
  }, [p.setTerrain]);

  const handleUndoTerrain = useCallback(() => {
    const prev = terrainUndoRef.current.pop();
    if (prev) { p.setTerrain(prev); setUndoCount(terrainUndoRef.current.length); p.showToast('Perubahan tanah dibatalkan.'); }
  }, [p.setTerrain, p.showToast]);

  const handleResizeTerrain = useCallback((size: number, res: number) => {
    if (p.terrain.size === size && p.terrain.res === res) return;
    if (terrainUndoRef.current.length > 18) terrainUndoRef.current.shift();
    terrainUndoRef.current.push(p.terrain); setUndoCount(terrainUndoRef.current.length);
    p.setTerrain((prev) => resizeTerrain(prev, size, res));
    p.setVisual((prev) => { const minFog = Math.min(700, Math.round(size * 0.8)); return prev.fogDistance < minFog ? { ...prev, fogDistance: minFog } : prev; });
    p.showToast(`Ukuran peta diubah menjadi ${size}m × ${size}m.`);
  }, [p.terrain, p.setTerrain, p.setVisual, p.showToast]);

  const handleQuickSave = useCallback(() => {
    const snap = p.viewportRef.current?.getObjectsLiveSnapshot() ?? p.objects;
    const ok = saveAutosave(buildBackupPayload(p.mapName, p.terrain, p.visual, snap, p.runSettings.speed));
    setStorageBytes(estimateStorageUsageBytes());
    p.showToast(ok ? 'Peta tersimpan di penyimpanan lokal.' : 'Gagal menyimpan (memori penuh).');
  }, [p.mapName, p.terrain, p.visual, p.objects, p.runSettings.speed, p.viewportRef, p.showToast]);

  const handleSaveMapSlot = useCallback((name: string) => {
    const snap = p.viewportRef.current?.getObjectsLiveSnapshot() ?? p.objects;
    const thumb = p.viewportRef.current?.captureThumbnail();
    setSavedMaps(upsertSavedMap(name, buildBackupPayload(name, p.terrain, p.visual, snap, p.runSettings.speed), thumb));
    p.setMapName(name); p.setSaveMapOpen(false); setStorageBytes(estimateStorageUsageBytes());
    p.showToast(`Peta "${name}" disimpan ke daftar.`);
  }, [p.objects, p.terrain, p.visual, p.runSettings.speed, p.viewportRef, p.setMapName, p.setSaveMapOpen, p.showToast]);

  const focusTimersRef = useRef<number[]>([]);
  const clearFocusTimers = useCallback(() => {
    for (const id of focusTimersRef.current) window.clearTimeout(id);
    focusTimersRef.current = [];
  }, []);

  const focusActorSoon = useCallback((actorId: string | null | undefined, delayMs = 180) => {
    clearFocusTimers();
    if (!actorId) return;
    const t1 = window.setTimeout(() => {
      p.viewportRef.current?.switchActiveVehicle(actorId);
      p.viewportRef.current?.focusObject(actorId);
    }, delayMs);
    // Retry once after rig sync in case a newly loaded map mounted meshes slightly later
    const t2 = window.setTimeout(() => {
      p.viewportRef.current?.focusObject(actorId);
    }, delayMs + 220);
    focusTimersRef.current = [t1, t2];
  }, [p.viewportRef, clearFocusTimers]);

  const applyLoadedPreset = useCallback((id: MapPresetId, silent = false, opts?: { skipAutoFocus?: boolean }) => {
    const preset = getPreset(id); const nextTerrain = createTerrainForPreset(id); const nextObjects = buildPresetObjects(id);
    p.setTerrain(nextTerrain); p.setObjects(nextObjects);
    if (preset.defaultTimeOfDay) p.setVisual((v) => ({ ...v, timeOfDay: preset.defaultTimeOfDay!, ...TIME_OF_DAY_PRESETS[preset.defaultTimeOfDay!] }));
    else p.setVisual((v) => (v.timeOfDay === 'malam' ? { ...v, timeOfDay: DEFAULT_VISUAL_SETTINGS.timeOfDay, ...TIME_OF_DAY_PRESETS[DEFAULT_VISUAL_SETTINGS.timeOfDay] } : v));
    const mainActor = pickFallbackMainActor(nextObjects);
    p.setMapName(preset.name);
    p.setSelectedId(opts?.skipAutoFocus ? null : (mainActor?.id ?? null));
    p.setRunSettings((r) => ({ ...r, active: false, paused: false }));
    terrainUndoRef.current = []; setUndoCount(0);
    if (!opts?.skipAutoFocus && mainActor) {
      focusActorSoon(mainActor.id, 200);
    }
    if (!silent) p.showToast(`Peta "${preset.name}" dimuat.`);
    return { preset, nextTerrain, nextObjects };
  }, [p.setTerrain, p.setObjects, p.setVisual, p.setMapName, p.setSelectedId, p.setRunSettings, p.showToast, focusActorSoon]);

  const handleLoadPreset = useCallback((id: MapPresetId) => { p.setMapSelection(id); applyLoadedPreset(id); }, [p.setMapSelection, applyLoadedPreset]);

  const handleSelectMap = useCallback((choice: 'random' | MapPresetId) => {
    p.setMapSelection(choice);
    if (choice === 'random') { const { preset } = applyLoadedPreset(pickRandomPresetId(p.terrain.presetId), true); p.showToast(`Peta Acak: "${preset.name}"`); }
    else applyLoadedPreset(choice);
  }, [p.setMapSelection, applyLoadedPreset, p.terrain.presetId, p.showToast]);

  const prepareRandomMapAndActor = useCallback((subMode: RandomModeKey) => {
    let nextTerrain = p.terrain; let nextObjects = p.objects; let mapChanged = false;
    const modeNeedsCheck =
      (subMode === 'shapes' && nextObjects.filter((o) => o.assetId === 'shape_block').length < 2) ||
      (subMode === 'az' && nextObjects.filter((o) => o.assetId === 'letter_block').length < 2) ||
      (subMode === 'quiz' && !nextObjects.some((o) => o.assetId === 'letter_block' || o.assetId === 'number_block' || o.assetId === 'shape_block' || o.interaction === 'animal')) ||
      (subMode === 'battle' && !nextObjects.some((o) => o.interaction === 'character'));
    if (p.mapSelection === 'random' && (modeNeedsCheck || ['free', 'track', 'spell', 'battle', 'az', 'shapes', 'quiz'].includes(subMode))) {
      const loaded = applyLoadedPreset(pickRandomPresetId(p.terrain.presetId, subMode), true, { skipAutoFocus: true });
      nextTerrain = loaded.nextTerrain; nextObjects = loaded.nextObjects; mapChanged = true;
    }
    const actorKind = subMode === 'battle' ? 'character' : 'any';
    const sel = subMode === 'battle' ? p.battleHeroSelection : p.tourActorSelection;
    const pickedActor = sel === 'random'
      ? (pickRandomEligibleActor(nextObjects, actorKind) ?? pickFallbackMainActor(nextObjects))
      : (nextObjects.find((o) => o.id === sel) ?? pickRandomEligibleActor(nextObjects, actorKind) ?? pickFallbackMainActor(nextObjects));
    if (pickedActor) {
      if (subMode === 'battle') { if (pickedActor.interaction === 'character') { nextObjects = applyVehicleRole(nextObjects, pickedActor.id, 'primary'); p.setObjects(nextObjects); } }
      else { p.setSpelling((s) => ({ ...s, tourActorId: pickedActor.id })); if (isPrimaryRoleEligible(pickedActor)) { nextObjects = applyVehicleRole(nextObjects, pickedActor.id, 'primary'); p.setObjects(nextObjects); } }
      p.setSelectedId(pickedActor.id);
      focusActorSoon(pickedActor.id, mapChanged ? 200 : 80);
    }
    return { nextTerrain, nextObjects, pickedActor, mapChanged };
  }, [p.terrain, p.objects, p.mapSelection, p.battleHeroSelection, p.tourActorSelection, applyLoadedPreset, p.setObjects, p.setSpelling, p.setSelectedId, focusActorSoon]);

  const handleLoadSavedMap = useCallback((slot: SavedMapSlot) => {
    const mainActor = pickFallbackMainActor(slot.data.objects);
    p.setTerrain(slot.data.terrain); p.setVisual(slot.data.visual); p.setObjects(slot.data.objects);
    p.setMapName(slot.name); p.setSelectedId(mainActor?.id ?? null);
    p.setRunSettings((r) => ({ ...r, active: false, paused: false, speed: slot.data.runSpeed }));
    focusActorSoon(mainActor?.id, 200);
    p.showToast(`Peta "${slot.name}" dimuat.`);
  }, [p.setTerrain, p.setVisual, p.setObjects, p.setMapName, p.setSelectedId, p.setRunSettings, p.showToast, focusActorSoon]);

  const handleResetMap = useCallback(() => { applyLoadedPreset(p.terrain.presetId); }, [applyLoadedPreset, p.terrain.presetId]);

  const handleExportBackup = useCallback(() => {
    const snap = p.viewportRef.current?.getObjectsLiveSnapshot() ?? p.objects;
    const blob = new Blob([JSON.stringify(buildBackupPayload(p.mapName, p.terrain, p.visual, snap, p.runSettings.speed), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url;
    a.download = `${p.mapName.toLowerCase().replace(/\s+/g, '-')}-flow-animation.json`; a.click(); URL.revokeObjectURL(url);
    p.showToast('File cadangan JSON diunduh.');
  }, [p.mapName, p.terrain, p.visual, p.objects, p.runSettings.speed, p.viewportRef, p.showToast]);

  const handleImportBackup = useCallback(async (file: File) => {
    const parsed = parseBackupPayload(await file.text());
    if (!parsed) { p.showToast('File JSON cadangan tidak valid.'); return; }
    const mainActor = pickFallbackMainActor(parsed.objects);
    p.setTerrain(parsed.terrain); p.setVisual(parsed.visual); p.setObjects(parsed.objects);
    p.setMapName(parsed.name); p.setRunSettings((r) => ({ ...r, speed: parsed.runSpeed, active: false })); p.setSelectedId(mainActor?.id ?? null);
    focusActorSoon(mainActor?.id, 200);
    p.showToast(`Cadangan "${parsed.name}" dipulihkan.`);
  }, [p.setTerrain, p.setVisual, p.setObjects, p.setMapName, p.setRunSettings, p.setSelectedId, p.showToast, focusActorSoon]);

  return {
    undoCount, savedMaps, storageBytes, handleTerrainChange, handleUndoTerrain, handleResizeTerrain,
    handleQuickSave, handleSaveMapSlot, applyLoadedPreset, handleLoadPreset, handleSelectMap,
    prepareRandomMapAndActor, handleLoadSavedMap, handleResetMap, handleExportBackup, handleImportBackup,
  };
}
