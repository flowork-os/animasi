import { useCallback, useEffect, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { createSceneObjectFromCatalog } from '../../sim/catalog.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import { buildPlaygroundShowcase } from '../../sim/playground.ts';
import { parseBackupPayload } from '../../sim/storage.ts';
import { GARAGE_COLOR_PALETTE, type SceneThemeEffect, type ThemePackDef, type ThemePackId } from '../../sim/studioPro.ts';
import { exportThemePackZip, parseThemePackZip } from '../../sim/themePackZip.ts';
import { downloadRuntimePluginFile, fetchRuntimePluginIndex, type RuntimePluginEntry, type RuntimePluginIndex } from '../../sim/runtimePlugins.ts';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';
import type { ObjectCategory, SceneObject, SpellingSettings, TerrainState, VisualSettings } from '../../sim/types.ts';

interface UseThemeAndPluginsParams {
  objects: SceneObject[];
  setObjects: Dispatch<SetStateAction<SceneObject[]>>;
  terrain: TerrainState;
  setTerrain: Dispatch<SetStateAction<TerrainState>>;
  setVisual: Dispatch<SetStateAction<VisualSettings>>;
  setMapName: Dispatch<SetStateAction<string>>;
  setSpelling: Dispatch<SetStateAction<SpellingSettings>>;
  setThemeEffect: Dispatch<SetStateAction<SceneThemeEffect>>;
  setProOpen: Dispatch<SetStateAction<boolean>>;
  viewportRef: RefObject<SimulatorViewportHandle | null>;
  showToastRef: React.MutableRefObject<(msg: string, durationMs?: number) => void>;
  handleUploadCustomModel: (file: File, category: ObjectCategory | 'map') => Promise<void>;
}

export function useThemeAndPlugins(p: UseThemeAndPluginsParams) {
  const [runtimePlugins, setRuntimePlugins] = useState<RuntimePluginIndex>({ objects: [], maps: [] });
  useEffect(() => { void fetchRuntimePluginIndex().then(setRuntimePlugins); }, []);

  const handleSpawnGarageSet = useCallback(() => {
    const garages = GARAGE_COLOR_PALETTE.map((col, idx) => {
      const gx = -26 + idx * 10.4;
      const gz = -18;
      return { ...createSceneObjectFromCatalog('color_garage', { x: gx, y: sampleTerrainHeight(p.terrain, gx, gz), z: gz }), color: col.hex, name: `Garasi ${col.key.toUpperCase()}` };
    });
    p.setObjects((prev) => [...prev, ...garages]);
    p.showToastRef.current('6 Garasi Sortir Warna ditambahkan ke peta!');
  }, [p]);

  const handleSpawnPlaygroundSet = useCallback(() => {
    const main = p.objects.find((o) => o.isMainVehicle) ?? p.objects[0];
    const center = main ? { x: main.position.x + 26, z: main.position.z - 28 } : { x: 24, z: -26 };
    const spawned = buildPlaygroundShowcase(center, (x, z) => sampleTerrainHeight(p.terrain, x, z), (id, pos) => createSceneObjectFromCatalog(id, pos), 'FLOWKIDS');
    p.setObjects((prev) => [...prev, ...spawned]);
    p.setProOpen(false);
    if (spawned[1]) window.setTimeout(() => p.viewportRef.current?.focusObject(spawned[1].id), 120);
    p.showToastRef.current('Physics Playground ditambahkan (Jembatan Goyang, Pintu Ayun, Trampolin, Cuci Mobil Berbusa, & 8 Domino)!');
  }, [p]);

  const handleApplyThemePack = useCallback((pack: ThemePackDef) => {
    p.setThemeEffect(pack.weatherEffect);
    p.setSpelling((s) => ({ ...s, rawInput: pack.words, wordIndex: 0 }));
    p.setVisual((v) => ({ ...v, skyTop: pack.skyTop, skyHorizon: pack.skyHorizon }));
    const spawned: SceneObject[] = [];
    pack.props.forEach((grp, gi) => {
      for (let i = 0; i < grp.count; i++) {
        const ang = (i / Math.max(1, grp.count)) * Math.PI * 2 + gi * 0.6;
        const rad = 16 + gi * 9;
        const px = Number((Math.cos(ang) * rad).toFixed(1));
        const pz = Number((Math.sin(ang) * rad).toFixed(1));
        spawned.push({ ...createSceneObjectFromCatalog(grp.assetId, { x: px, y: sampleTerrainHeight(p.terrain, px, pz), z: pz }), color: grp.color });
      }
    });
    p.setObjects((prev) => [...prev.slice(0, 6), ...spawned]);
    p.showToastRef.current(`Theme Pack "${pack.name}" diterapkan!`);
    p.setProOpen(false);
  }, [p]);

  const handleExportThemePackZip = useCallback(async (packId: ThemePackId) => {
    const blob = await exportThemePackZip(packId);
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `flow-theme-${packId}.zip`; a.click(); URL.revokeObjectURL(a.href);
    p.showToastRef.current(`Theme Pack "${packId}" (.zip) diunduh!`);
  }, [p]);

  const handleImportThemePackZip = useCallback(async (file: File) => {
    try { handleApplyThemePack(await parseThemePackZip(file)); }
    catch (err) { p.showToastRef.current(err instanceof Error ? err.message : 'Gagal membaca Theme Pack .zip'); }
  }, [handleApplyThemePack, p]);

  const handleRefreshRuntimePlugins = useCallback(async () => {
    const idx = await fetchRuntimePluginIndex();
    setRuntimePlugins(idx);
    p.showToastRef.current(`Index plugin dimuat (${idx.objects.length} objek, ${idx.maps.length} peta).`);
  }, [p]);

  const handleLoadRuntimePlugin = useCallback(async (entry: RuntimePluginEntry) => {
    try {
      const file = await downloadRuntimePluginFile(entry);
      if (entry.kind === 'map' && entry.ext === '.json') {
        const payload = parseBackupPayload(await file.text());
        if (payload && payload.terrain && payload.objects) {
          p.setTerrain(payload.terrain); p.setObjects(payload.objects); p.setMapName(payload.name);
          p.showToastRef.current(`Peta runtime "${payload.name}" dimuat!`); p.setProOpen(false); return;
        }
        p.showToastRef.current('Format peta JSON tidak dikenal.'); return;
      }
      await p.handleUploadCustomModel(file, entry.kind === 'map' ? 'map' : 'dekorasi');
      p.setProOpen(false);
    } catch (err) { p.showToastRef.current(err instanceof Error ? err.message : 'Gagal memuat plugin runtime.'); }
  }, [p]);

  return {
    runtimePlugins, handleSpawnGarageSet, handleSpawnPlaygroundSet, handleApplyThemePack,
    handleExportThemePackZip, handleImportThemePackZip, handleRefreshRuntimePlugins, handleLoadRuntimePlugin,
  };
}
