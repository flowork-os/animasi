import { useCallback, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { createObjectId, createSceneObjectFromCatalog } from '../../sim/catalog.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import { computeHotSwapPatch } from '../../sim/pluggable.ts';
import { applyVehicleRole } from '../../sim/traffic.ts';
import { formatActorDisplayName, isPrimaryRoleEligible } from '../../sim/actorModes.ts';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';
import type { AssetCatalogItem, LibraryItemMeta, SceneObject, TerrainState } from '../../sim/types.ts';
import { findClearSpawnPos } from '../defaults.ts';

interface UseSceneObjectsParams {
  objects: SceneObject[]; setObjects: Dispatch<SetStateAction<SceneObject[]>>;
  selectedId: string | null; setSelectedId: Dispatch<SetStateAction<string | null>>;
  trackTargetObj: SceneObject | null; terrain: TerrainState;
  audioEngine: StudioAudioEngine; viewportRef: RefObject<SimulatorViewportHandle | null>;
  showToast: (msg: string, durationMs?: number) => void;
}

export function useSceneObjects(p: UseSceneObjectsParams) {
  const handleSetVehicleRole = useCallback((id: string, role: 'primary' | 'secondary') => {
    const target = p.objects.find((o) => o.id === id);
    if (target && !isPrimaryRoleEligible(target)) {
      p.showToast('Objek Utama harus Karakter. Dekati kendaraan lalu tekan [F] untuk naik.');
      return;
    }
    p.setObjects((prev) => applyVehicleRole(prev, id, role));
    if (role === 'primary') {
      p.setSelectedId(id);
      window.setTimeout(() => { p.viewportRef.current?.switchActiveVehicle(id); p.viewportRef.current?.focusObject(id); }, 60);
    }
    p.showToast(`${target ? formatActorDisplayName(target) : 'Karakter'} dijadikan ${role === 'primary' ? 'Objek Utama' : 'Objek Ke-2'}.`);
  }, [p.objects, p.setObjects, p.setSelectedId, p.viewportRef, p.showToast]);

  const handleSpawnAsset = useCallback((item: AssetCatalogItem, role?: 'primary' | 'secondary') => {
    p.audioEngine.unlock(); p.audioEngine.playUiClick();
    const { x, z } = findClearSpawnPos(p.objects, item.halfExtents);
    const y = item.id === 'hot_air_balloon' ? 18 : item.id === 'ring_gate' ? 10 : sampleTerrainHeight(p.terrain, x, z);
    const created = createSceneObjectFromCatalog(item.id, { x, y, z });
    p.setObjects((prev) => (role ? applyVehicleRole([...prev, created], created.id, role) : [...prev, created]));
    p.setSelectedId(created.id);
    if (role === 'primary' || created.interaction === 'vehicle' || created.interaction === 'aircraft' || created.interaction === 'character') {
      const targetId = created.id;
      window.setTimeout(() => {
        if (role === 'primary') p.viewportRef.current?.switchActiveVehicle(targetId);
        p.viewportRef.current?.focusObject(targetId);
      }, 120);
    }
    p.showToast(role === 'primary' ? `${item.name} ditambahkan sebagai Objek Utama!` : role === 'secondary' ? `${item.name} ditambahkan sebagai Objek Ke-2!` : `${item.name} ditambahkan ke peta.`);
  }, [p.objects, p.terrain, p.audioEngine, p.setObjects, p.setSelectedId, p.viewportRef, p.showToast]);

  const handleUpdateObject = useCallback((id: string, patch: Partial<SceneObject>) => {
    p.setObjects((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  }, [p.setObjects]);

  const handleHotSwapBuiltin = useCallback((targetId: string, item: AssetCatalogItem) => {
    p.setObjects((prev) => prev.map((o) => (o.id === targetId ? { ...o, ...computeHotSwapPatch(o, { name: item.name, assetId: item.id, customModelKey: undefined, halfExtents: item.halfExtents, color: item.defaultColor, soundClass: item.soundClass }) } : o)));
    p.showToast(`Model ditukar ke ${item.name} (rute tetap aman).`);
  }, [p.setObjects, p.showToast]);

  const handleHotSwapCustom = useCallback((targetId: string, item: LibraryItemMeta) => {
    p.setObjects((prev) => prev.map((o) => (o.id === targetId ? { ...o, ...computeHotSwapPatch(o, { name: item.name, customModelKey: item.key, halfExtents: item.halfExtents, forwardYawDeg: item.forwardYawDeg, eduColorName: item.eduColorName, eduLabelEn: item.eduLabelEn, color: item.color, soundClass: item.soundClass }) } : o)));
    p.showToast(`Model ditukar ke "${item.name}" (rute tetap aman).`);
  }, [p.setObjects, p.showToast]);

  const handleObjectTransform = useCallback((id: string, pos: { x: number; y: number; z: number }, rotY: number) => {
    p.setObjects((prev) => prev.map((o) => (o.id === id ? { ...o, position: pos, rotationY: rotY } : o)));
  }, [p.setObjects]);

  const handleAddWaypoint = useCallback((targetId: string, point: { x: number; y: number; z: number }) => {
    p.setObjects((prev) => prev.map((o) => (o.id === targetId ? { ...o, waypoints: [...o.waypoints, point] } : o)));
    p.audioEngine.playUiClick();
  }, [p.setObjects, p.audioEngine]);

  const handleUndoTrackPoint = useCallback(() => {
    if (p.trackTargetObj) p.setObjects((prev) => prev.map((o) => (o.id === p.trackTargetObj!.id ? { ...o, waypoints: o.waypoints.slice(0, -1) } : o)));
  }, [p.trackTargetObj, p.setObjects]);

  const handleClearTrack = useCallback(() => {
    if (!p.trackTargetObj) return;
    p.setObjects((prev) => prev.map((o) => (o.id === p.trackTargetObj!.id ? { ...o, waypoints: [] } : o)));
    p.showToast('Lintasan dihapus.');
  }, [p.trackTargetObj, p.setObjects, p.showToast]);

  const handleChangeWeaponForObject = useCallback((objectId: string, weaponId: string) => {
    p.setObjects((prev) => prev.map((o) => (o.id === objectId ? { ...o, weaponOverride: weaponId === 'default' ? undefined : weaponId } : o)));
  }, [p.setObjects]);

  const handleDuplicateObj = useCallback((id: string) => {
    const src = p.objects.find((o) => o.id === id); if (!src) return;
    const copy: SceneObject = { ...src, id: createObjectId(src.assetId), name: `${src.name} (Salinan)`, isMainVehicle: false, position: { ...src.position, x: src.position.x + 3.2, z: src.position.z + 1.5 }, waypoints: [] };
    p.setObjects((prev) => [...prev, copy]); p.setSelectedId(copy.id);
  }, [p.objects, p.setObjects, p.setSelectedId]);

  const handleArrayDuplicate = useCallback((id: string) => {
    const src = p.objects.find((o) => o.id === id); if (!src) return;
    const copies: SceneObject[] = [1, 2, 3].map((i) => {
      const nx = src.position.x + i * Math.max(2.2, src.halfExtents.x * 2.4 * src.scale);
      return { ...src, id: createObjectId(src.assetId), name: `${src.name} #${i + 1}`, isMainVehicle: false, position: { x: nx, y: sampleTerrainHeight(p.terrain, nx, src.position.z), z: src.position.z }, waypoints: [] };
    });
    p.setObjects((prev) => [...prev, ...copies]); p.showToast('3 salinan berjejer ditambahkan.');
  }, [p.objects, p.terrain, p.setObjects, p.showToast]);

  const handleDeleteObj = useCallback((id: string) => {
    p.setObjects((prev) => prev.filter((o) => o.id !== id));
    if (p.selectedId === id) p.setSelectedId(null);
  }, [p.selectedId, p.setObjects, p.setSelectedId]);

  return {
    handleSetVehicleRole, handleSpawnAsset, handleUpdateObject, handleHotSwapBuiltin, handleHotSwapCustom,
    handleObjectTransform, handleAddWaypoint, handleUndoTrackPoint, handleClearTrack,
    handleChangeWeaponForObject, handleDuplicateObj, handleArrayDuplicate, handleDeleteObj,
  };
}
