import { useCallback, useEffect, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { createObjectId, createSceneObjectFromCatalog, MAP_PRESETS } from '../../sim/catalog.ts';
import { resizeTerrain, sampleTerrainHeight } from '../../sim/physics.ts';
import { applyVehicleRole } from '../../sim/traffic.ts';
import {
  DEFAULT_COLOR_TUNNEL_SETTINGS, buildColorTunnelBadgeLabel, buildColorTunnelLayout,
  isPaintTunnelObject, isPointNearCorridor, loadColorTunnelSettings,
  pickSafeColorTunnelMap, saveColorTunnelSettings, type ColorTunnelSettings, type PaintTunnelSpec,
} from '../../sim/colorTunnel.ts';
import type { ModeId } from '../../sim/modeSandbox.ts';
import type { AutoViewMode } from '../../components/RunPanel.tsx';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';
import type { AppMode, CameraMode, MapPresetId, RunSettings, SceneObject, SpellingSettings, TerrainState, VisualSettings } from '../../sim/types.ts';

interface UseColorTunnelParams {
  terrain: TerrainState;
  setTerrain: Dispatch<SetStateAction<TerrainState>>;
  objects: SceneObject[];
  setObjects: Dispatch<SetStateAction<SceneObject[]>>;
  setVisual: Dispatch<SetStateAction<VisualSettings>>;
  setSelectedId: Dispatch<SetStateAction<string | null>>;
  setSpelling: Dispatch<SetStateAction<SpellingSettings>>;
  setRunSettings: Dispatch<SetStateAction<RunSettings>>;
  setCameraMode: Dispatch<SetStateAction<CameraMode>>;
  setMode: Dispatch<SetStateAction<AppMode>>;
  mapSelection: 'random' | MapPresetId;
  autoView: AutoViewMode;
  audioEngine: StudioAudioEngine;
  viewportRef: RefObject<SimulatorViewportHandle | null>;
  applyLoadedPreset: (id: MapPresetId, silent?: boolean, opts?: { skipAutoFocus?: boolean }) => { nextTerrain: TerrainState; nextObjects: SceneObject[] };
  deactivateAllModesExcept: (keep: ModeId | 'none') => void;
  showEduPopup: (tag: string, big: string, label: string, color: string) => void;
  showToast: (msg: string, durationMs?: number) => void;
}

export function useColorTunnel(p: UseColorTunnelParams) {
  const [colorTunnelSettings, setColorTunnelSettings] = useState<ColorTunnelSettings>(loadColorTunnelSettings);
  useEffect(() => { saveColorTunnelSettings(colorTunnelSettings); }, [colorTunnelSettings]);

  const handleColorTunnelUpdate = useCallback((patch: Partial<ColorTunnelSettings>) => {
    setColorTunnelSettings((prev) => {
      const next = { ...prev, ...patch };
      if (prev.active && (patch.speed !== undefined || patch.loop !== undefined)) {
        p.setRunSettings((r) => ({ ...r, ...(patch.speed !== undefined ? { speed: patch.speed } : {}), ...(patch.loop !== undefined ? { loop: patch.loop } : {}) }));
      }
      return next;
    });
  }, [p]);

  const handlePaintTunnelExit = useCallback((actorId: string, spec: PaintTunnelSpec) => {
    p.setObjects((prev) => prev.map((o) => (o.id === actorId ? { ...o, color: spec.hex } : o)));
    p.showEduPopup('COLOR', '●', buildColorTunnelBadgeLabel(spec, colorTunnelSettings.voiceLang), spec.hex);
  }, [colorTunnelSettings.voiceLang, p]);

  const handleStopColorTunnel = useCallback(() => {
    p.audioEngine.stopEduVoice();
    setColorTunnelSettings((prev) => ({ ...prev, active: false }));
    p.setRunSettings((r) => ({ ...r, active: false, paused: false }));
    p.showToast('Belajar Warna dihentikan.');
  }, [p]);

  const handleStartColorTunnel = useCallback(() => {
    p.audioEngine.unlock();
    let activeTerrain = p.terrain;
    let baseObjects = p.objects;
    let mapChanged = false;
    if (p.mapSelection === 'random') {
      const pickedId = pickSafeColorTunnelMap(MAP_PRESETS.map((m) => m.id), p.terrain.presetId);
      const loaded = p.applyLoadedPreset(pickedId, true, { skipAutoFocus: true });
      activeTerrain = loaded.nextTerrain; baseObjects = loaded.nextObjects; mapChanged = true;
    }
    if (activeTerrain.size < 720) {
      activeTerrain = resizeTerrain(activeTerrain, 720, Math.max(activeTerrain.res, 81));
      p.setTerrain(activeTerrain);
      p.setVisual((prev) => ({ ...prev, fogDistance: Math.max(prev.fogDistance, Math.min(900, Math.round(720 * 1.15))) }));
      mapChanged = true;
    }
    const effectiveSettings: ColorTunnelSettings =
      colorTunnelSettings.selectedColorIds.length >= 2
        ? colorTunnelSettings
        : { ...colorTunnelSettings, selectedColorIds: [...DEFAULT_COLOR_TUNNEL_SETTINGS.selectedColorIds] };
    const layout = buildColorTunnelLayout(effectiveSettings, activeTerrain.size, (x, z) => sampleTerrainHeight(activeTerrain, x, z));
    if (effectiveSettings !== colorTunnelSettings) {
      setColorTunnelSettings((prev) => ({ ...prev, selectedColorIds: [...DEFAULT_COLOR_TUNNEL_SETTINGS.selectedColorIds] }));
    }
    const startColor = (layout.tunnels[0]?.colorOpt.hex.toLowerCase() ?? '#ef4444') === '#f8fafc' ? '#64748b' : '#f8fafc';
    const cleaned = baseObjects.filter((o) => {
      if (isPaintTunnelObject(o) || o.assetId === 'color_tunnel') return false;
      if (!colorTunnelSettings.cleanCorridor) return true;
      if (o.assetId === colorTunnelSettings.vehicleAssetId && o.isMainVehicle) return true;
      if (layout.tunnels.some((t) => Math.hypot(o.position.x - t.x, o.position.z - t.z) < 11.5)) return false;
      return !isPointNearCorridor(o.position.x, o.position.z, layout.waypoints, 8.5);
    });
    let runner = cleaned.find((o) => o.interaction === 'vehicle' && o.assetId === colorTunnelSettings.vehicleAssetId);
    if (!runner) {
      const spawned = createSceneObjectFromCatalog(colorTunnelSettings.vehicleAssetId, { ...layout.startPos });
      if (!spawned) { p.showToast('Jenis kendaraan tidak ditemukan.'); return; }
      runner = { ...spawned, id: createObjectId('paint_car'), color: startColor, rotationY: layout.startPos.rotationY, isParked: false, waypoints: layout.waypoints };
      cleaned.push(runner);
    } else {
      const tpl = createSceneObjectFromCatalog(colorTunnelSettings.vehicleAssetId, layout.startPos);
      runner = { ...runner, name: tpl?.name ?? runner.name, color: startColor, position: { ...layout.startPos }, rotationY: layout.startPos.rotationY, isParked: false, visible: true, waypoints: layout.waypoints };
      const idx = cleaned.findIndex((o) => o.id === runner!.id);
      if (idx >= 0) cleaned[idx] = runner;
    }
    const tunnelObjs: SceneObject[] = [];
    layout.tunnels.forEach((t, idx) => {
      const base = createSceneObjectFromCatalog('color_tunnel', { x: t.x, y: t.y, z: t.z });
      if (base) tunnelObjs.push({ ...base, id: createObjectId(`paint_tunnel_${idx}`), name: `Terowongan ${t.colorOpt.nameId}`, color: t.colorOpt.hex, rotationY: t.rotationY, scale: 1, decalText: t.decalText, visible: true });
    });
    p.setObjects(applyVehicleRole([...cleaned, ...tunnelObjs], runner.id, 'primary'));
    p.setSelectedId(runner.id);
    p.deactivateAllModesExcept('edu_color_tunnel');
    p.setSpelling((s) => ({ ...s, active: false, tourActorId: runner!.id }));
    setColorTunnelSettings((prev) => ({ ...prev, active: true }));
    p.setRunSettings((r) => ({ ...r, active: true, paused: false, drawingTrack: false, speed: colorTunnelSettings.speed, loop: colorTunnelSettings.loop, autoTraffic: false }));
    p.setCameraMode(p.autoView === 'top' ? 'top' : p.autoView === 'follow' ? 'follow' : 'cinematic');
    p.setMode('play');
    const focusId = runner.id;
    window.setTimeout(() => { p.viewportRef.current?.switchActiveVehicle(focusId); p.viewportRef.current?.focusObject(focusId); }, mapChanged ? 180 : 80);
    const presetName = MAP_PRESETS.find((m) => m.id === activeTerrain.presetId)?.name ?? activeTerrain.presetId;
    const intervalInfo = colorTunnelSettings.randomInterval ? `${colorTunnelSettings.intervalMinSec}–${colorTunnelSettings.intervalMaxSec} dtk acak` : `${colorTunnelSettings.intervalSec} dtk`;
    const modeLabel = layout.layoutMode === 'single' ? `1 pencucian keliling (${intervalInfo})` : `${tunnelObjs.length} terowongan tersebar (${intervalInfo})`;
    p.showToast(`Belajar Warna (${activeTerrain.size}m): ${modeLabel} di ${presetName}!`, 3600);
  }, [colorTunnelSettings, p]);

  return { colorTunnelSettings, setColorTunnelSettings, handleColorTunnelUpdate, handlePaintTunnelExit, handleStartColorTunnel, handleStopColorTunnel };
}
