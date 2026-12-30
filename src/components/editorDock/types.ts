import {
  Brush,
  Car,
  Database,
  FolderArchive,
  Layers,
  Map as MapIcon,
  Mountain,
  PawPrint,
  Plane,
  Sparkles,
  Tractor,
  UserRound,
} from 'lucide-react';
import type {
  AssetCatalogItem,
  BrushSettings,
  DockTab,
  LibraryItemMeta,
  MapPresetId,
  ObjectCategory,
  PaintTexture,
  SavedMapSlot,
  SceneObject,
  TerrainState,
  TimeOfDay,
  VisualSettings,
} from '../../sim/types.ts';

export interface EditorDockProps {
  activeTab: DockTab;
  onTabChange: (tab: DockTab) => void;
  terrain: TerrainState;
  objects: SceneObject[];
  selectedId: string | null;
  savedMaps: SavedMapSlot[];
  storageBytes: number;
  visual: VisualSettings;
  brush: BrushSettings;
  onLoadPreset: (id: MapPresetId) => void;
  onResizeTerrain: (size: number, res: number) => void;
  onLoadSavedMap: (slot: SavedMapSlot) => void;
  onDeleteSavedMap: (id: string) => void;
  onDuplicateSavedMap: (id: string) => void;
  onSpawnAsset: (item: AssetCatalogItem, role?: 'primary' | 'secondary') => void;
  onSetVehicleRole?: (id: string, role: 'primary' | 'secondary') => void;
  onUploadCustomModel: (file: File, category: ObjectCategory | 'map') => void;
  onSelectObject: (id: string) => void;
  onFocusObject: (id: string) => void;
  onToggleObjVisible: (id: string) => void;
  onDuplicateObj: (id: string) => void;
  onDeleteObj: (id: string) => void;
  onUpdateVisual: (patch: Partial<VisualSettings>) => void;
  onSetTimeOfDay: (tod: TimeOfDay) => void;
  onUpdateBrush: (patch: Partial<BrushSettings>) => void;
  onChangeGroundTint: (hex: string) => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
  onUndoTerrain: () => void;
  canUndoTerrain: boolean;
  libraryItems: LibraryItemMeta[];
  libraryBytes: number;
  onSpawnLibraryItem: (item: LibraryItemMeta) => void;
  onApplyLibraryMap: (item: LibraryItemMeta) => void;
  onExportLibraryZip: (item: LibraryItemMeta) => void;
  onUpdateLibraryItem: (key: string, patch: Partial<LibraryItemMeta>) => void;
  onDeleteLibraryItem: (key: string) => void;
  onClearCustomMap: () => void;
}

export const TABS: { id: DockTab; label: string; icon: typeof MapIcon }[] = [
  { id: 'backup', label: 'BACKUP', icon: Database },
  { id: 'peta', label: 'PETA', icon: MapIcon },
  { id: 'koleksi', label: 'KOLEKSI', icon: FolderArchive },
  { id: 'kendaraan', label: 'KENDARAAN', icon: Car },
  { id: 'pesawat', label: 'PESAWAT', icon: Plane },
  { id: 'tractor', label: 'TRACTOR', icon: Tractor },
  { id: 'karakter', label: 'KARAKTER', icon: UserRound },
  { id: 'animal', label: 'ANIMAL', icon: PawPrint },
  { id: 'dekorasi', label: 'DEKORASI', icon: Sparkles },
  { id: 'objek', label: 'OBJEK', icon: Layers },
  { id: 'lanskap', label: 'LANSKAP', icon: Mountain },
  { id: 'sketch', label: 'SKETCH', icon: Brush },
];

export const PAINT_SWATCHES: { id: PaintTexture; label: string; color: string }[] = [
  { id: 'grass', label: 'Rumput', color: '#5a8f46' },
  { id: 'soil', label: 'Tanah', color: '#8e6e48' },
  { id: 'sand', label: 'Pasir', color: '#d2b782' },
  { id: 'asphalt', label: 'Aspal', color: '#3b424c' },
  { id: 'gravel', label: 'Kerikil', color: '#8a8c88' },
  { id: 'reset', label: 'Hapus', color: '#1e293b' },
];
