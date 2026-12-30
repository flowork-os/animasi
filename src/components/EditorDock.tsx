import { useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { DockTab, ObjectCategory } from '../sim/types.ts';
import { ASSET_CATALOG } from '../sim/catalog.ts';
import { TABS, type EditorDockProps } from './editorDock/types.ts';
import { BackupTab } from './editorDock/BackupTab.tsx';
import { PetaTab } from './editorDock/PetaTab.tsx';
import { KoleksiTab } from './editorDock/KoleksiTab.tsx';
import { CatalogTab } from './editorDock/CatalogTab.tsx';
import { ObjekTab } from './editorDock/ObjekTab.tsx';
import { LanskapTab, SketchTab } from './editorDock/TerrainTabs.tsx';

export function EditorDock({
  activeTab,
  onTabChange,
  terrain,
  objects,
  selectedId,
  savedMaps,
  storageBytes,
  visual,
  brush,
  onLoadPreset,
  onResizeTerrain,
  onLoadSavedMap,
  onDeleteSavedMap,
  onDuplicateSavedMap,
  onSpawnAsset,
  onSetVehicleRole,
  onUploadCustomModel,
  onSelectObject,
  onFocusObject,
  onToggleObjVisible,
  onDuplicateObj,
  onDeleteObj,
  onUpdateVisual,
  onSetTimeOfDay,
  onUpdateBrush,
  onChangeGroundTint,
  onExportBackup,
  onImportBackup,
  onUndoTerrain,
  canUndoTerrain,
  libraryItems,
  libraryBytes,
  onSpawnLibraryItem,
  onApplyLibraryMap,
  onExportLibraryZip,
  onUpdateLibraryItem,
  onDeleteLibraryItem,
  onClearCustomMap,
}: EditorDockProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [query, setQuery] = useState('');
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const modelInputRef = useRef<HTMLInputElement | null>(null);
  const uploadCatRef = useRef<ObjectCategory | 'map'>('kendaraan');

  const filteredCatalog = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ASSET_CATALOG.filter((item) => {
      if (item.category !== activeTab) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.tags.some((t) => t.includes(q)) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [activeTab, query]);

  const triggerModelUpload = (cat: ObjectCategory | 'map') => {
    uploadCatRef.current = cat;
    modelInputRef.current?.click();
  };

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-25 flex flex-col pointer-events-none"
      aria-label="Dock Editor Peta"
    >
      <input
        ref={backupInputRef}
        type="file"
        accept=".json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onImportBackup(f);
          e.target.value = '';
        }}
      />
      <input
        ref={modelInputRef}
        type="file"
        accept=".glb,.gltf,.obj,.fbx,.zip,.GLB,.GLTF,.OBJ,.FBX,.ZIP"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) onUploadCustomModel(f, uploadCatRef.current);
          e.target.value = '';
        }}
      />

      <div className="flex items-center justify-between px-3 gap-2 pointer-events-auto">
        <div className="flex items-center gap-1 overflow-x-auto studio-scroll bg-[#0d131c]/94 border border-b-0 border-slate-500/25 rounded-t-lg p-1 shadow-xl">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id && !collapsed;
            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  if (activeTab === id && !collapsed) {
                    setCollapsed(true);
                  } else {
                    setCollapsed(false);
                    if (activeTab !== id) setQuery('');
                    onTabChange(id);
                    if (id !== 'sketch' && brush.tool !== 'none') {
                      onUpdateBrush({ tool: 'none' });
                    }
                  }
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
                  active
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-700/60 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setCollapsed((c) => !c)}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-t-lg bg-[#0d131c]/94 border border-b-0 border-slate-500/25 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer shrink-0 whitespace-nowrap"
          aria-label={collapsed ? 'Buka menu bawah' : 'Tutup menu bawah'}
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          <span className="hidden sm:inline">{collapsed ? 'Buka menu' : 'Tutup menu'}</span>
        </button>
      </div>

      {!collapsed && (
        <div className="bg-[#0d131c]/95 border-t border-slate-500/25 px-3 py-2.5 h-[142px] overflow-x-auto overflow-y-hidden studio-scroll pointer-events-auto">
          {activeTab === 'backup' && (
            <BackupTab
              storageBytes={storageBytes}
              onExportBackup={onExportBackup}
              onTriggerImport={() => backupInputRef.current?.click()}
            />
          )}

          {activeTab === 'peta' && (
            <PetaTab
              terrain={terrain}
              savedMaps={savedMaps}
              onLoadPreset={onLoadPreset}
              onResizeTerrain={onResizeTerrain}
              onLoadSavedMap={onLoadSavedMap}
              onDeleteSavedMap={onDeleteSavedMap}
              onDuplicateSavedMap={onDuplicateSavedMap}
              onClearCustomMap={onClearCustomMap}
              onTriggerMapUpload={() => triggerModelUpload('map')}
            />
          )}

          {activeTab === 'koleksi' && (
            <KoleksiTab
              libraryItems={libraryItems}
              libraryBytes={libraryBytes}
              onSpawnLibraryItem={onSpawnLibraryItem}
              onApplyLibraryMap={onApplyLibraryMap}
              onExportLibraryZip={onExportLibraryZip}
              onUpdateLibraryItem={onUpdateLibraryItem}
              onDeleteLibraryItem={onDeleteLibraryItem}
              onTriggerModelUpload={triggerModelUpload}
            />
          )}

          {(['kendaraan', 'pesawat', 'tractor', 'karakter', 'animal', 'dekorasi'] as DockTab[]).includes(
            activeTab,
          ) && (
            <CatalogTab
              activeTab={activeTab}
              query={query}
              items={filteredCatalog}
              onQueryChange={setQuery}
              onSpawnAsset={onSpawnAsset}
              onTriggerModelUpload={triggerModelUpload}
            />
          )}

          {activeTab === 'objek' && (
            <ObjekTab
              objects={objects}
              selectedId={selectedId}
              onSelectObject={onSelectObject}
              onFocusObject={onFocusObject}
              onToggleObjVisible={onToggleObjVisible}
              onDuplicateObj={onDuplicateObj}
              onDeleteObj={onDeleteObj}
              onSetVehicleRole={onSetVehicleRole}
            />
          )}

          {activeTab === 'lanskap' && (
            <LanskapTab
              terrain={terrain}
              visual={visual}
              onSetTimeOfDay={onSetTimeOfDay}
              onUpdateVisual={onUpdateVisual}
              onResizeTerrain={onResizeTerrain}
              onChangeGroundTint={onChangeGroundTint}
            />
          )}

          {activeTab === 'sketch' && (
            <SketchTab
              brush={brush}
              canUndoTerrain={canUndoTerrain}
              onUpdateBrush={onUpdateBrush}
              onUndoTerrain={onUndoTerrain}
            />
          )}
        </div>
      )}
    </div>
  );
}
