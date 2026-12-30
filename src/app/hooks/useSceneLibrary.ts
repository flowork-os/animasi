import { useCallback, useEffect, useMemo, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { createObjectId } from '../../sim/catalog.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import { loadCustomModelFromBuffer, removeCachedCustomModel } from '../../engine/modelLoader.ts';
import {
  deleteLibraryItem, estimateLibraryBytes, exportLibraryPackZip, getLibraryItemBlob,
  inspectUploadedManifest, listLibraryItems, saveLibraryItem, updateLibraryItemMeta,
} from '../../engine/assetLibrary.ts';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';
import type { ImportWizardResult } from '../../components/ImportWizardModal.tsx';
import type { DockTab, LibraryItemMeta, ObjectCategory, PluggableManifest, SceneObject, TerrainState } from '../../sim/types.ts';
import { findClearSpawnPos } from '../defaults.ts';

interface WizardState {
  file: File; defaultKind: 'object' | 'map'; defaultCategory: ObjectCategory;
  manifest: PluggableManifest | null; busy: boolean; errorText: string | null;
}

interface UseSceneLibraryParams {
  objects: SceneObject[]; setObjects: Dispatch<SetStateAction<SceneObject[]>>;
  terrain: TerrainState; setTerrain: Dispatch<SetStateAction<TerrainState>>;
  setMapName: Dispatch<SetStateAction<string>>; setSelectedId: Dispatch<SetStateAction<string | null>>;
  setActiveTab: Dispatch<SetStateAction<DockTab>>; viewportRef: RefObject<SimulatorViewportHandle | null>;
  showToast: (msg: string, durationMs?: number) => void;
}

export function useSceneLibrary(p: UseSceneLibraryParams) {
  const [libraryItems, setLibraryItems] = useState<LibraryItemMeta[]>([]);
  const [libraryVersion, setLibraryVersion] = useState(0);
  const libraryBytes = useMemo(() => estimateLibraryBytes(libraryItems), [libraryItems]);
  const libraryObjects = useMemo(() => libraryItems.filter((it) => it.kind === 'object'), [libraryItems]);
  const [wizardState, setWizardState] = useState<WizardState | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const items = await listLibraryItems();
      if (cancelled) return;
      setLibraryItems(items);
      for (const item of items) {
        const buf = await getLibraryItemBlob(item.key);
        if (buf && !cancelled) {
          try { await loadCustomModelFromBuffer(item.fileName, buf, { key: item.key, targetMaxDim: item.targetSize, forwardYawDeg: item.forwardYawDeg }); } catch { /* skip */ }
        }
      }
      if (!cancelled && items.length > 0) setLibraryVersion((v) => v + 1);
    })();
    return () => { cancelled = true; };
  }, []);

  const handleUploadCustomModel = useCallback(async (file: File, category: ObjectCategory | 'map') => {
    const manifest = await inspectUploadedManifest(file);
    setWizardState({ file, defaultKind: category === 'map' ? 'map' : 'object', defaultCategory: category === 'map' ? 'dekorasi' : category, manifest, busy: false, errorText: null });
  }, []);

  const handleApplyLibraryMap = useCallback((item: LibraryItemMeta) => {
    p.setTerrain((prev) => ({ ...prev, size: Math.max(prev.size, item.targetSize), customMapKey: item.key, customMapName: item.name, customMapWaterLevel: item.waterLevel ?? null, customMapSkyHex: item.skyHorizon }));
    p.setMapName(item.name); setLibraryVersion((v) => v + 1);
    window.setTimeout(() => p.viewportRef.current?.snapAllObjectsToGround(), 180);
    p.showToast(`Map kustom "${item.name}" aktif (collision raycast aktif).`, 3200);
  }, [p.setTerrain, p.setMapName, p.viewportRef, p.showToast]);

  const handleSpawnLibraryItem = useCallback((item: LibraryItemMeta) => {
    const spawn = findClearSpawnPos(p.objects, item.halfExtents);
    const created: SceneObject = {
      id: createObjectId('custom'), name: item.name, assetId: 'suv_offroad', category: item.category,
      interaction: item.interaction, position: { x: spawn.x, y: sampleTerrainHeight(p.terrain, spawn.x, spawn.z), z: spawn.z },
      rotationY: 0, scale: 1, color: item.color, visible: true, customModelKey: item.key,
      forwardYawDeg: item.forwardYawDeg, eduColorName: item.eduColorName, eduLabelEn: item.eduLabelEn,
      waypoints: [], halfExtents: { ...item.halfExtents }, mass: 2000, maxSpeed: item.maxSpeed, soundClass: item.soundClass,
    };
    p.setObjects((prev) => [...prev, created]); p.setSelectedId(created.id);
    p.showToast(`"${item.name}" ditambahkan dari Koleksi.`);
  }, [p.objects, p.terrain, p.setObjects, p.setSelectedId, p.showToast]);

  const handleConfirmImportWizard = useCallback(async (res: ImportWizardResult) => {
    if (!wizardState) return;
    setWizardState((w) => (w ? { ...w, busy: true, errorText: null } : null));
    try {
      const buffer = await wizardState.file.arrayBuffer();
      const key = `lib_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
      const loaded = await loadCustomModelFromBuffer(wizardState.file.name, buffer, { key, targetMaxDim: res.targetSize, forwardYawDeg: res.forwardYawDeg });
      const meta: LibraryItemMeta = {
        key, kind: res.kind, name: res.name, format: loaded.format, fileName: wizardState.file.name,
        mimeType: wizardState.file.type || 'application/octet-stream', sizeBytes: buffer.byteLength,
        category: res.category, interaction: res.interaction, forwardYawDeg: res.forwardYawDeg,
        targetSize: res.targetSize, maxSpeed: res.maxSpeed, soundClass: res.soundClass, color: res.color,
        eduColorName: res.eduColorName || undefined, eduLabelEn: res.eduLabelEn || undefined,
        waterLevel: res.kind === 'map' ? res.waterLevel : undefined, skyHorizon: res.kind === 'map' ? res.skyHorizon : undefined,
        halfExtents: loaded.halfExtents, animationCount: loaded.animations.length, socketSummary: loaded.socketSummary,
        thumbnail: p.viewportRef.current?.renderPreviewThumbnail(key), createdAt: new Date().toISOString(),
      };
      await saveLibraryItem(meta, buffer);
      setLibraryItems((prev) => [meta, ...prev]); setLibraryVersion((v) => v + 1); setWizardState(null);
      if (res.kind === 'map') handleApplyLibraryMap(meta); else handleSpawnLibraryItem(meta);
      p.setActiveTab('koleksi');
    } catch (err) {
      setWizardState((w) => (w ? { ...w, busy: false, errorText: err instanceof Error ? err.message : 'Gagal memuat file 3D.' } : null));
    }
  }, [wizardState, p.viewportRef, handleApplyLibraryMap, handleSpawnLibraryItem, p.setActiveTab]);

  const handleExportLibraryZip = useCallback(async (item: LibraryItemMeta) => {
    try {
      p.showToast(`Mengemas paket "${item.name}.zip"...`);
      const blob = await exportLibraryPackZip(item);
      const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url;
      a.download = `${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${item.kind}-pack.zip`; a.click(); URL.revokeObjectURL(url);
      p.showToast(`Paket "${item.name}.zip" diunduh (lengkap dengan manifest JSON).`);
    } catch (err) { p.showToast(err instanceof Error ? err.message : 'Gagal mengekspor paket ZIP.', 4500); }
  }, [p.showToast]);

  const handleUpdateLibraryItem = useCallback(async (key: string, patch: Partial<LibraryItemMeta>) => {
    try {
      const updated = await updateLibraryItemMeta(key, patch); if (!updated) return;
      setLibraryItems((prev) => prev.map((it) => (it.key === key ? updated : it))); setLibraryVersion((v) => v + 1);
      p.showToast(`Info "${updated.name}" diperbarui.`);
    } catch { p.showToast('Gagal menyimpan perubahan metadata ke IndexedDB.'); }
  }, [p.showToast]);

  const handleDeleteLibraryItem = useCallback(async (key: string) => {
    try {
      await deleteLibraryItem(key); removeCachedCustomModel(key);
      setLibraryItems((prev) => prev.filter((it) => it.key !== key));
      if (p.terrain.customMapKey === key) p.setTerrain((prev) => ({ ...prev, customMapKey: undefined, customMapName: undefined }));
      setLibraryVersion((v) => v + 1); p.showToast('Aset dihapus dari Koleksi lokal.');
    } catch { p.showToast('Gagal menghapus aset dari IndexedDB.'); }
  }, [p.terrain.customMapKey, p.setTerrain, p.showToast]);

  return {
    libraryItems, libraryVersion, libraryBytes, libraryObjects, wizardState, setWizardState,
    handleUploadCustomModel, handleApplyLibraryMap, handleSpawnLibraryItem, handleConfirmImportWizard,
    handleExportLibraryZip, handleUpdateLibraryItem, handleDeleteLibraryItem,
  };
}
