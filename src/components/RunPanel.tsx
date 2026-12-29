import { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Crosshair,
  Eye,
  Gamepad2,
  GripHorizontal,
  HelpCircle,
  Map as MapIcon,
  MapPin,
  Pause,
  Play,
  RotateCcw,
  Route,
  Shapes,
  Shuffle,
  Sparkles,
  Square,
  Swords,
  Trash2,
  Type,
  Undo2,
  UserRound,
  Video,
} from 'lucide-react';
import type { MapPresetId, QuizState, RecordResolution, RunSettings, SceneObject, SpellingSettings, WordPlaylist } from '../sim/types.ts';
import { BATTLE_ZONES, type BattleSettings, type BattleZoneId } from '../sim/battle.ts';
import { ASSET_CATALOG, MAP_PRESETS } from '../sim/catalog.ts';
import { formatActorDisplayName } from '../sim/actorModes.ts';
import { getAllWeaponChoices, getWeaponForAsset } from '../sim/weapons.ts';
import { SpellingControls } from './SpellingPanel.tsx';
import { BattleControls, BattleRecordControls } from './BattlePanel.tsx';

export type StudioMainMode = 'manual' | 'auto';
export type ManualSubMode = 'play' | 'battle';
export type AutoSubMode = 'battle' | 'track' | 'shorts' | 'spell' | 'az' | 'shapes' | 'quiz';
export type StudioSubMode = ManualSubMode | AutoSubMode;
export type AutoViewMode = 'wide' | 'top' | 'follow' | 'zone';

const AUTO_VIEW_OPTIONS: Array<{ id: AutoViewMode; label: string; title: string }> = [
  { id: 'wide', label: 'Luas', title: 'Kamera panorama luas mengelilingi aksi' },
  { id: 'top', label: 'Peta', title: 'Kamera dari atas melihat seluruh peta' },
  { id: 'follow', label: 'Ikuti', title: 'Kamera mengikuti objek utama dari dekat (default)' },
  { id: 'zone', label: 'Zone', title: 'Fokus & pilih zona arena (Pojok / Samping / Tengah / Acak)' },
];

const MODE_STORAGE_KEY = 'flow_studio_mode_hierarchy_v1';

interface SavedModeState {
  main: StudioMainMode;
  manualSub: ManualSubMode;
  autoSub: AutoSubMode;
}

const DEFAULT_MODE_STATE: SavedModeState = {
  main: 'manual',
  manualSub: 'play',
  autoSub: 'battle',
};

const MANUAL_SUB_TABS: Array<{
  id: ManualSubMode;
  label: string;
  title: string;
  icon: typeof Gamepad2;
  activeClass: string;
  hint: string;
}> = [
  {
    id: 'play',
    label: 'Bebas',
    title: 'Main Bebas (Manual / PUBG)',
    icon: Gamepad2,
    activeClass: 'bg-emerald-500/25 text-emerald-100 border-emerald-400/80',
    hint: 'Jalan sebagai Karakter, tekan [F] untuk naik/turun kendaraan mana saja.',
  },
  {
    id: 'battle',
    label: 'Tempur',
    title: 'Mode Tempur Manual (Main Sendiri)',
    icon: Swords,
    activeClass: 'bg-rose-500/25 text-rose-100 border-rose-400/80',
    hint: 'Mode Tempur kontrol sendiri pakai WASD/Panah, Space lompat & [E] tembak.',
  },
];

const AUTO_ACTION_SUB_TABS: Array<{
  id: AutoSubMode;
  label: string;
  title: string;
  icon: typeof Swords;
  activeClass: string;
  hint: string;
}> = [
  {
    id: 'battle',
    label: 'Tempur',
    title: 'Mode Tempur Otomatis (Auto YT)',
    icon: Swords,
    activeClass: 'bg-rose-500/25 text-rose-100 border-rose-400/80',
    hint: 'AI menggerakkan & menembak hero otomatis untuk konten YouTube.',
  },
  {
    id: 'track',
    label: 'Jalur',
    title: 'Gambar Jalur & RUN Animasi',
    icon: Route,
    activeClass: 'bg-amber-500/25 text-amber-100 border-amber-400/80',
    hint: 'Gambar jalur titik di tanah lalu jalankan animasi RUN otomatis.',
  },
  {
    id: 'shorts',
    label: 'Shorts',
    title: 'Shorts Viral 1-Klik & Rekam Otomatis',
    icon: Clapperboard,
    activeClass: 'bg-violet-500/25 text-violet-100 border-violet-400/80',
    hint: 'Preset konten 1-klik, Highlight Reel & pengaturan rekam otomatis.',
  },
];

const AUTO_EDU_SUB_TABS: Array<{
  id: AutoSubMode;
  label: string;
  title: string;
  icon: typeof Type;
  activeClass: string;
  hint: string;
}> = [
  {
    id: 'spell',
    label: 'Eja Kata',
    title: 'Mode Eja Kata Otomatis',
    icon: Type,
    activeClass: 'bg-sky-500/25 text-sky-100 border-sky-400/80',
    hint: 'Pilih objek & daftar kata lalu klik Mulai Eja Kata — langsung Play.',
  },
  {
    id: 'az',
    label: 'A→Z',
    title: 'Tour Otomatis Balok A sampai Z',
    icon: Route,
    activeClass: 'bg-amber-500/25 text-amber-100 border-amber-400/80',
    hint: 'Map otomatis bersih — hanya menampilkan huruf A–Z & objek utama.',
  },
  {
    id: 'shapes',
    label: 'Shape',
    title: 'Shape Tour 10 Bentuk 3D',
    icon: Shapes,
    activeClass: 'bg-fuchsia-500/25 text-fuchsia-100 border-fuchsia-400/80',
    hint: 'Map otomatis bersih — hanya menampilkan objek 3D Shape & objek utama.',
  },
  {
    id: 'quiz',
    label: 'Find It!',
    title: 'Kuis Interaktif Find It!',
    icon: HelpCircle,
    activeClass: 'bg-emerald-500/25 text-emerald-100 border-emerald-400/80',
    hint: 'Map otomatis bersih — hanya menampilkan objek kuis edukasi & objek utama.',
  },
];

const AUTO_SUB_TABS = [...AUTO_ACTION_SUB_TABS, ...AUTO_EDU_SUB_TABS];

const VALID_AUTO_SUBS = new Set<string>(AUTO_SUB_TABS.map((t) => t.id));

export function loadSavedModeState(): SavedModeState {
  try {
    const raw = localStorage.getItem(MODE_STORAGE_KEY);
    if (!raw) return DEFAULT_MODE_STATE;
    const parsed = JSON.parse(raw) as { main?: string; manualSub?: string; autoSub?: string };
    const main: StudioMainMode = parsed.main === 'auto' ? 'auto' : 'manual';
    const manualSub: ManualSubMode = parsed.manualSub === 'battle' ? 'battle' : 'play';
    const rawAuto = parsed.autoSub === 'edu' ? 'spell' : parsed.autoSub;
    const autoSub: AutoSubMode =
      rawAuto && VALID_AUTO_SUBS.has(rawAuto) ? (rawAuto as AutoSubMode) : 'battle';
    return { main, manualSub, autoSub };
  } catch {
    return DEFAULT_MODE_STATE;
  }
}

function persistModeState(state: SavedModeState): void {
  try {
    localStorage.setItem(MODE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

interface RunPanelProps {
  run: RunSettings;
  waypointCount: number;
  targetName: string | null;
  targetAssetId?: string | null;
  targetWeaponOverride?: string | null;
  secondaryTargetName?: string | null;
  pos: { x: number; y: number };
  onMovePos: (p: { x: number; y: number }) => void;
  onUpdate: (patch: Partial<RunSettings>) => void;
  onStartFreePlay?: () => void;
  onStartTrackRun?: () => void;
  autoView?: AutoViewMode;
  onChangeAutoView?: (view: AutoViewMode) => void;
  onChangeTargetWeapon?: (weaponId: string) => void;
  onUndoPoint: () => void;
  onClearTrack: () => void;
  onResetRunVehicles: () => void;
  spelling?: SpellingSettings;
  playlists?: WordPlaylist[];
  quiz?: QuizState;
  tourActors?: SceneObject[];
  onSpellingUpdate?: (patch: Partial<SpellingSettings>) => void;
  onStartSpelling?: () => void;
  onStopSpelling?: () => void;
  onSavePlaylist?: (name: string, rawInput: string) => void;
  onDeletePlaylist?: (id: string) => void;
  onStartAutoTour?: (kind: 'az' | 'shapes') => void;
  onToggleQuiz?: () => void;
  battle?: BattleSettings;
  isMainRoblox?: boolean;
  canBattleHero?: boolean;
  rivalCountInScene?: number;
  monsterCountInScene?: number;
  gankCountInScene?: number;
  onBattleUpdate?: (patch: Partial<BattleSettings>) => void;
  onStartBattle?: () => void;
  onStopBattle?: () => void;
  onUseRobloxHero?: () => void;
  onUseNinjaHero?: () => void;
  onSpawnRival?: () => void;
  onSpawnMonster?: () => void;
  onSpawnGank?: () => void;
  onShuffleZone?: (zoneOverride?: BattleZoneId) => void;
  onOneClickShort?: () => void;
  onStartBatchBattleShorts?: () => void;
  onStopBatchBattleShorts?: () => void;
  battleBatchStatus?: { running: boolean; index: number; total: number };
  recordResolution?: RecordResolution;
  onChangeRecordResolution?: (res: RecordResolution) => void;
  recordAspect?: '16:9' | '9:16';
  onChangeRecordAspect?: (aspect: '16:9' | '9:16') => void;
  onOpenAudioPanel?: () => void;
  onStartObstacleChallenge?: () => void;
  onStartPoliceChase?: () => void;
  onStartEliminationRace?: () => void;
  onStartConvoyEscape?: () => void;
  onStartMeleeDuel?: () => void;
  onOpenHighlightReel?: () => void;
  onModeChange?: (main: StudioMainMode, sub: StudioSubMode) => void;
  currentMapPresetId?: MapPresetId;
  onLoadPreset?: (id: MapPresetId) => void;
  battleHeroId?: string | null;
  onSelectBattleHero?: (id: string) => void;
  onSpawnBattleHero?: (assetId: string) => void;
}

export function RunPanel({
  run,
  waypointCount,
  targetName,
  targetAssetId,
  targetWeaponOverride,
  secondaryTargetName,
  pos,
  onMovePos,
  onUpdate,
  onStartFreePlay,
  onStartTrackRun,
  autoView = 'follow',
  onChangeAutoView,
  onChangeTargetWeapon,
  onUndoPoint,
  onClearTrack,
  onResetRunVehicles,
  spelling,
  playlists,
  quiz,
  tourActors,
  onSpellingUpdate,
  onStartSpelling,
  onStopSpelling,
  onSavePlaylist,
  onDeletePlaylist,
  onStartAutoTour,
  onToggleQuiz,
  battle,
  isMainRoblox = false,
  canBattleHero = false,
  rivalCountInScene = 0,
  monsterCountInScene = 0,
  gankCountInScene = 0,
  onBattleUpdate,
  onStartBattle,
  onStopBattle,
  onUseRobloxHero,
  onUseNinjaHero,
  onSpawnRival,
  onSpawnMonster,
  onSpawnGank,
  onShuffleZone,
  onOneClickShort,
  onStartBatchBattleShorts,
  onStopBatchBattleShorts,
  battleBatchStatus,
  recordResolution,
  onChangeRecordResolution,
  recordAspect,
  onChangeRecordAspect,
  onOpenAudioPanel,
  onStartObstacleChallenge,
  onStartPoliceChase,
  onStartEliminationRace,
  onStartConvoyEscape,
  onStartMeleeDuel,
  onOpenHighlightReel,
  onModeChange,
  currentMapPresetId,
  onLoadPreset,
  battleHeroId,
  onSelectBattleHero,
  onSpawnBattleHero,
}: RunPanelProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [modeState, setModeState] = useState<SavedModeState>(loadSavedModeState);
  const dragRef = useRef<{ ox: number; oy: number } | null>(null);

  const mainMode = modeState.main;
  const activeTab: StudioSubMode = mainMode === 'manual' ? modeState.manualSub : modeState.autoSub;

  const syncBattleControlFor = (nextMain: StudioMainMode, nextSub: StudioSubMode) => {
    if (!onBattleUpdate || !battle || nextSub !== 'battle') return;
    if (nextMain === 'manual') {
      if (!battle.manualControl) {
        onBattleUpdate({
          manualControl: true,
          autoDirector: false,
          cameraPreset: battle.cameraPreset === 'sniper' ? 'sniper' : 'follow',
        });
      }
    } else if (battle.manualControl) {
      onBattleUpdate({ manualControl: false });
    }
  };

  const selectMainMode = (nextMain: StudioMainMode) => {
    const nextState: SavedModeState = { ...modeState, main: nextMain };
    setModeState(nextState);
    setCollapsed(false);
    persistModeState(nextState);
    const nextSub = nextMain === 'manual' ? nextState.manualSub : nextState.autoSub;
    onModeChange?.(nextMain, nextSub);
    syncBattleControlFor(nextMain, nextSub);
  };

  const selectSubMode = (nextMain: StudioMainMode, nextSub: StudioSubMode) => {
    const nextState: SavedModeState =
      nextMain === 'manual'
        ? { ...modeState, main: 'manual', manualSub: nextSub as ManualSubMode }
        : { ...modeState, main: 'auto', autoSub: nextSub as AutoSubMode };
    setModeState(nextState);
    setCollapsed(false);
    persistModeState(nextState);
    onModeChange?.(nextMain, nextSub);
    syncBattleControlFor(nextMain, nextSub);
  };

  const onHeaderPointerDown = (e: React.PointerEvent) => {
    dragRef.current = { ox: e.clientX - pos.x, oy: e.clientY - pos.y };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onHeaderPointerMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const nx = Math.max(8, Math.min(window.innerWidth - 296, e.clientX - dragRef.current.ox));
    const ny = Math.max(60, Math.min(window.innerHeight - 100, e.clientY - dragRef.current.oy));
    onMovePos({ x: nx, y: ny });
  };
  const onHeaderPointerUp = () => {
    dragRef.current = null;
  };

  const kmh = Math.round(run.speed * 3.6);
  const activeSubList = mainMode === 'manual' ? MANUAL_SUB_TABS : AUTO_SUB_TABS;
  const currentMeta = activeSubList.find((t) => t.id === activeTab) ?? activeSubList[0];

  const renderTrafficToggle = () => (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] text-amber-200">
        <span>Mobil Lain</span>
        <span className="font-semibold text-[10px]">
          {(run.autoTraffic ?? true) ? 'Aktif Jalan' : 'Berhenti'}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => onUpdate({ autoTraffic: true })}
          aria-pressed={run.autoTraffic ?? true}
          className={`py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
            run.autoTraffic ?? true
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600/40'
          }`}
        >
          Jalan
        </button>
        <button
          type="button"
          onClick={() => onUpdate({ autoTraffic: false })}
          aria-pressed={!(run.autoTraffic ?? true)}
          className={`py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
            !(run.autoTraffic ?? true)
              ? 'bg-rose-500 text-white'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600/40'
          }`}
        >
          Berhenti
        </button>
      </div>
    </div>
  );

  const renderWeaponPicker = () =>
    targetAssetId && onChangeTargetWeapon ? (
      <div className="space-y-1">
        <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
          <Crosshair className="w-3 h-3" />
          <span>Senjata Utama</span>
        </div>
        <select
          value={targetWeaponOverride || 'default'}
          onChange={(e) => onChangeTargetWeapon(e.target.value)}
          aria-label="Pilih Jenis Senjata Utama"
          className="w-full px-2 py-1 rounded bg-slate-900 border border-amber-500/40 text-[11px] font-semibold text-slate-100 focus:outline-none focus:border-amber-400 cursor-pointer"
        >
          <option value="default">
            Bawaan ({getWeaponForAsset(targetAssetId).weaponName})
          </option>
          {getAllWeaponChoices().map((w) => (
            <option key={w.weaponId} value={w.weaponId}>
              {w.weaponName}
            </option>
          ))}
        </select>
      </div>
    ) : null;

  const renderMapPicker = () =>
    onLoadPreset ? (
      <div className="space-y-1">
        <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-sky-300">
          <MapIcon className="w-3 h-3" />
          <span>Peta</span>
        </div>
        <select
          value={currentMapPresetId ?? ''}
          onChange={(e) => {
            if (e.target.value) onLoadPreset(e.target.value as MapPresetId);
          }}
          aria-label="Pilih Peta"
          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-sky-400/45 text-[10.5px] font-semibold text-slate-100 focus:outline-none focus:border-sky-300 cursor-pointer"
        >
          {MAP_PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
    ) : null;

  const renderBattleHeroPicker = () => {
    const sceneChars = (tourActors ?? []).filter((o) => o.interaction === 'character');
    const catalogChars = ASSET_CATALOG.filter((item) => item.category === 'karakter');
    const currentVal =
      battleHeroId && sceneChars.some((o) => o.id === battleHeroId) ? battleHeroId : '';
    if (!onSelectBattleHero && !onSpawnBattleHero) return null;
    return (
      <div className="space-y-1">
        <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
          <UserRound className="w-3 h-3" />
          <span>Pilih Karakter Utama</span>
        </div>
        <select
          value={currentVal}
          onChange={(e) => {
            const val = e.target.value;
            if (!val) return;
            if (val.startsWith('spawn:')) {
              onSpawnBattleHero?.(val.slice('spawn:'.length));
            } else {
              onSelectBattleHero?.(val);
            }
          }}
          aria-label="Pilih Karakter Utama Mode Tempur"
          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-emerald-400/45 text-[10.5px] font-semibold text-slate-100 focus:outline-none focus:border-emerald-300 cursor-pointer"
        >
          {!currentVal && (
            <option value="">-- Pilih Karakter Hero --</option>
          )}
          {catalogChars.length > 0 && onSpawnBattleHero && (
            <optgroup label="Tambah Karakter Baru">
              {catalogChars.map((item) => (
                <option key={`spawn-${item.id}`} value={`spawn:${item.id}`}>
                  + {item.name}
                </option>
              ))}
            </optgroup>
          )}
          {sceneChars.length > 0 && onSelectBattleHero && (
            <optgroup label="Karakter di Peta">
              {sceneChars.map((o) => (
                <option key={o.id} value={o.id}>
                  {formatActorDisplayName(o)}
                </option>
              ))}
            </optgroup>
          )}
        </select>
      </div>
    );
  };

  return (
    <section
      style={{ left: `${pos.x}px`, top: `${pos.y}px` }}
      aria-label="Menu Mode Studio"
      className={`fixed z-25 w-[280px] rounded-xl border border-slate-500/30 shadow-xl pointer-events-auto transition-opacity ${
        run.subtle ? 'bg-[#0d131c]/60 opacity-80 hover:opacity-100' : 'bg-[#0d131c]/94'
      }`}
    >
      {/* Draggable header */}
      <div
        onPointerDown={onHeaderPointerDown}
        onPointerMove={onHeaderPointerMove}
        onPointerUp={onHeaderPointerUp}
        className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-600/30 cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <GripHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-[11px] font-bold tracking-wider uppercase text-amber-400 shrink-0">
            Mode
          </span>
          <span className="text-[10px] font-mono-num text-slate-300 truncate">
            · {mainMode === 'auto' ? 'Auto' : 'Manual'} / {currentMeta.label}
          </span>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onUpdate({ subtle: !run.subtle });
            }}
            title={run.subtle ? 'Mode Jelas' : 'Mode Samar'}
            aria-label="Toggle Transparansi Panel Mode"
            className="p-1 rounded hover:bg-slate-700/60 text-slate-300 cursor-pointer"
          >
            <Eye className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setCollapsed((c) => !c);
            }}
            title={collapsed ? 'Perluas' : 'Lipat'}
            aria-label="Lipat Menu Mode"
            className="p-1 rounded hover:bg-slate-700/60 text-slate-300 cursor-pointer"
          >
            {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Tier 1: 2 Main Modes (Manual vs Automatic) */}
      <div className="p-1.5 bg-slate-950/70 border-b border-slate-700/45 space-y-1.5">
        <div
          role="tablist"
          aria-label="Pilih Main Mode"
          className="grid grid-cols-2 gap-1"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mainMode === 'manual'}
            title="Main mode Manual: kendalikan karakter, kendaraan & tempur sendiri"
            onClick={() => selectMainMode('manual')}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-[11px] font-extrabold cursor-pointer transition-colors ${
              mainMode === 'manual'
                ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-sm'
                : 'bg-slate-900/80 text-slate-300 border-slate-700/55 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
            <span>Manual</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mainMode === 'auto'}
            title="Main mode Automatic: semua mode berjalan otomatis untuk konten YouTube & Shorts"
            onClick={() => selectMainMode('auto')}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-[11px] font-extrabold cursor-pointer transition-colors ${
              mainMode === 'auto'
                ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-sm'
                : 'bg-slate-900/80 text-slate-300 border-slate-700/55 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Automatic</span>
          </button>
        </div>

        {/* Tier 2: Sub-modes for the active Main Mode */}
        {mainMode === 'manual' ? (
          <div
            role="tablist"
            aria-label="Pilih Sub Mode"
            className="grid grid-cols-2 gap-1"
          >
            {MANUAL_SUB_TABS.map(({ id, label, title, icon: Icon, activeClass }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={`manual-${id}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  title={title}
                  onClick={() => selectSubMode('manual', id)}
                  className={`flex flex-row items-center justify-center gap-1.5 py-1.5 px-2 rounded-md border text-[10px] font-bold cursor-pointer transition-colors ${
                    isActive
                      ? activeClass
                      : 'bg-slate-900/65 text-slate-400 border-slate-700/45 hover:bg-slate-800 hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span className="leading-none truncate">{label}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div role="tablist" aria-label="Pilih Sub Mode" className="space-y-1">
            <div className="grid grid-cols-3 gap-1">
              {AUTO_ACTION_SUB_TABS.map(({ id, label, title, icon: Icon, activeClass }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={`auto-${id}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    title={title}
                    onClick={() => selectSubMode('auto', id)}
                    className={`flex flex-row items-center justify-center gap-1 py-1.5 px-1 rounded-md border text-[9.5px] font-bold cursor-pointer transition-colors ${
                      isActive
                        ? activeClass
                        : 'bg-slate-900/65 text-slate-400 border-slate-700/45 hover:bg-slate-800 hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span className="leading-none truncate">{label}</span>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-4 gap-1">
              {AUTO_EDU_SUB_TABS.map(({ id, label, title, icon: Icon, activeClass }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={`auto-${id}`}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    title={title}
                    onClick={() => selectSubMode('auto', id)}
                    className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-0.5 rounded-md border text-[9px] font-bold cursor-pointer transition-colors ${
                      isActive
                        ? activeClass
                        : 'bg-slate-900/65 text-slate-400 border-slate-700/45 hover:bg-slate-800 hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="leading-none truncate max-w-full">{label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {!collapsed && (
        <div
          className={`p-2.5 space-y-2.5 overflow-y-auto studio-scroll ${
            mainMode === 'auto' ? 'max-h-[calc(100vh-240px)]' : 'max-h-[calc(100vh-345px)]'
          }`}
        >
          {/* Shared Mode View strip mandatory on EVERY Automatic sub-mode (default: Ikuti) */}
          {mainMode === 'auto' && onChangeAutoView && (
            <div className="space-y-1.5 rounded-lg bg-slate-950/65 border border-sky-500/30 p-1.5">
              <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-sky-300 px-0.5">
                <span className="flex items-center gap-1">
                  <Video className="w-3 h-3" />
                  <span>Mode View</span>
                </span>
                <span className="text-slate-300">
                  {AUTO_VIEW_OPTIONS.find((v) => v.id === autoView)?.label ?? 'Ikuti'}
                </span>
              </div>
              <div
                role="group"
                aria-label="Mode View Automatic"
                className="grid grid-cols-4 gap-1"
              >
                {AUTO_VIEW_OPTIONS.map((opt) => {
                  const selected = autoView === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      title={opt.title}
                      onClick={() => onChangeAutoView(opt.id)}
                      className={`py-1 rounded text-[9.5px] font-bold border cursor-pointer transition-colors ${
                        selected
                          ? opt.id === 'zone'
                            ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                            : 'bg-sky-500 text-slate-950 border-sky-300'
                          : 'bg-slate-900/85 text-slate-300 border-slate-700/60 hover:bg-slate-800 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {autoView === 'zone' && battle && onBattleUpdate && (
                <div className="flex items-center gap-1 pt-0.5">
                  <div className="relative flex-1 min-w-0">
                    <MapPin className="w-2.5 h-2.5 text-emerald-300 absolute left-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      aria-label="Zona Arena Automatic"
                      value={battle.arenaZone ?? 'random'}
                      onChange={(e) => {
                        const nextZone = e.target.value as BattleZoneId;
                        onBattleUpdate({ arenaZone: nextZone });
                        if (battle.active && onShuffleZone) onShuffleZone(nextZone);
                      }}
                      className="w-full pl-5 pr-1.5 py-1 rounded bg-slate-900/90 border border-emerald-500/40 text-[9.5px] font-bold text-emerald-100 focus:outline-none focus:border-emerald-400 cursor-pointer"
                    >
                      <option value="random">Acak Zona (Anti-Duplikat YT)</option>
                      {BATTLE_ZONES.map((z) => (
                        <option key={z.id} value={z.id}>
                          {z.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  {onShuffleZone && (
                    <button
                      type="button"
                      title="Pindah ke pojok / samping / tengah map lain"
                      onClick={() => onShuffleZone('random')}
                      className="shrink-0 flex items-center gap-1 px-1.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[9px] font-bold text-emerald-100 cursor-pointer"
                    >
                      <Shuffle className="w-2.5 h-2.5" />
                      <span>Acak</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Focused mode hint */}
          <p className="text-[10px] leading-snug text-slate-300 bg-slate-900/75 border border-slate-700/45 rounded-md px-2 py-1.5">
            {currentMeta.hint}
          </p>

          {/* Shared Map Preset picker visible in EVERY mode (Manual & Automatic) */}
          {renderMapPicker()}

          {/* Shared Objek Utama picker for EVERY Automatic sub-mode EXCEPT Tempur (pick vehicle/tractor/aircraft or character) */}
          {mainMode === 'auto' &&
            activeTab !== 'battle' &&
            spelling &&
            onSpellingUpdate &&
            tourActors &&
            tourActors.length > 0 && (() => {
              const selectableVehicles = tourActors.filter((o) => o.interaction === 'vehicle');
              const selectableAircraft = tourActors.filter((o) => o.interaction === 'aircraft');
              const selectableCharacters = tourActors.filter((o) => o.interaction === 'character');
              if (
                selectableVehicles.length === 0 &&
                selectableAircraft.length === 0 &&
                selectableCharacters.length === 0
              ) {
                return null;
              }
              const hasCurrentActor = Boolean(
                spelling.tourActorId && tourActors.some((o) => o.id === spelling.tourActorId),
              );
              return (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[9px]">
                    <span className="font-bold uppercase tracking-wider text-amber-300">
                      Objek Utama (Mobil / Karakter)
                    </span>
                  </div>
                  <select
                    value={hasCurrentActor ? (spelling.tourActorId ?? '') : ''}
                    onChange={(e) => onSpellingUpdate({ tourActorId: e.target.value || null })}
                    aria-label="Pilih Objek Utama Mode Automatic"
                    className="w-full px-2 py-1.5 rounded bg-slate-900 border border-amber-400/45 text-[10px] font-semibold text-slate-100 focus:outline-none focus:border-amber-300 cursor-pointer"
                  >
                    <option value="">Otomatis (Default Map)</option>
                    {selectableVehicles.length > 0 && (
                      <optgroup label="Kendaraan & Traktor">
                        {selectableVehicles.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}{o.isParked ? ' (Parkir)' : ''}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {selectableAircraft.length > 0 && (
                      <optgroup label="Pesawat & Helikopter">
                        {selectableAircraft.map((o) => (
                          <option key={o.id} value={o.id}>
                            {o.name}{o.isParked ? ' (Parkir)' : ''}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {selectableCharacters.length > 0 && (
                      <optgroup label="Karakter">
                        {selectableCharacters.map((o) => (
                          <option key={o.id} value={o.id}>
                            {formatActorDisplayName(o)}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </div>
              );
            })()}

          {/* Active primary target badge (for Manual Bebas & Tempur only; Automatic non-Tempur already shows picker above) */}
          {(activeTab === 'play' || activeTab === 'battle') && (
            <div className="space-y-0.5 text-[11px] text-slate-300">
              <div className="truncate">
                Utama: <span className="font-semibold text-emerald-300">{targetName ?? 'Karakter Utama'}</span>
              </div>
              {secondaryTargetName && (
                <div className="truncate">
                  Ke-2: <span className="font-semibold text-sky-300">{secondaryTargetName}</span>
                </div>
              )}
            </div>
          )}

          {/* TAB 1: MAIN BEBAS (Manual / PUBG) */}
          {activeTab === 'play' && (
            <div className="space-y-2.5">
              {renderWeaponPicker()}

              {onStartFreePlay && (
                <button
                  type="button"
                  onClick={onStartFreePlay}
                  className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors shadow"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Mulai Main Bebas</span>
                </button>
              )}

              <div className="rounded-md bg-slate-900/75 border border-slate-700/50 p-2 text-[10px] text-slate-300 space-y-1">
                <div className="font-bold text-emerald-300 uppercase tracking-wider text-[9px]">
                  Kontrol Cepat
                </div>
                <div><span className="font-bold text-slate-100">WASD / Panah</span> · Gerak &amp; Kemudi</div>
                <div><span className="font-bold text-amber-300">[F]</span> · Masuk / Keluar Kendaraan</div>
                <div><span className="font-bold text-sky-300">[E]</span> · Tembak · <span className="font-bold text-slate-100">Space</span> · Lompat / Terbang</div>
                <div><span className="font-bold text-slate-100">[C]</span> · Trailer · <span className="font-bold text-slate-100">[R]</span> · Repair</div>
              </div>

              {renderTrafficToggle()}

              <label className="flex items-center justify-between text-[11px] text-sky-200 cursor-pointer">
                <span>Slow-Mo Tabrakan</span>
                <input
                  type="checkbox"
                  checked={run.crashSlowMo ?? true}
                  onChange={(e) => onUpdate({ crashSlowMo: e.target.checked })}
                  className="accent-sky-500 cursor-pointer"
                />
              </label>
            </div>
          )}

          {/* TAB 2: MODE TEMPUR */}
          {activeTab === 'battle' && (
            <div className="space-y-2">
              {renderBattleHeroPicker()}
              {renderWeaponPicker()}
              {battle && onBattleUpdate && onStartBattle && onStopBattle && onUseRobloxHero && onSpawnRival && (
                <BattleControls
                  isMainRoblox={isMainRoblox}
                  canBattleHero={canBattleHero}
                  battle={battle}
                  rivalCountInScene={rivalCountInScene}
                  monsterCountInScene={monsterCountInScene}
                  gankCountInScene={gankCountInScene}
                  onUpdate={onBattleUpdate}
                  onStartBattle={onStartBattle}
                  onStopBattle={onStopBattle}
                  onUseRobloxHero={onUseRobloxHero}
                  onUseNinjaHero={onUseNinjaHero}
                  onSpawnRival={onSpawnRival}
                  onSpawnMonster={onSpawnMonster}
                  onSpawnGank={onSpawnGank}
                  onShuffleZone={onShuffleZone}
                  onOneClickShort={onOneClickShort}
                  onStartBatchShorts={onStartBatchBattleShorts}
                  onStopBatchShorts={onStopBatchBattleShorts}
                  batchStatus={battleBatchStatus}
                  recordResolution={recordResolution}
                  onChangeRecordResolution={onChangeRecordResolution}
                  recordAspect={recordAspect}
                  onChangeRecordAspect={onChangeRecordAspect}
                  onOpenAudioPanel={onOpenAudioPanel}
                  lockedControlMode={mainMode}
                  hideCameraStrip={mainMode === 'auto'}
                  onOpenShortsTab={() => selectSubMode('auto', 'shorts')}
                />
              )}
            </div>
          )}

          {/* SUB-MODES: EJA KATA, AUTO A→Z, SHAPE TOUR, FIND IT! (separate own Start buttons) */}
          {(activeTab === 'spell' || activeTab === 'az' || activeTab === 'shapes' || activeTab === 'quiz') &&
            spelling &&
            playlists &&
            quiz &&
            onSpellingUpdate &&
            onStartSpelling &&
            onStopSpelling &&
            onSavePlaylist &&
            onDeletePlaylist &&
            onStartAutoTour &&
            onToggleQuiz && (
              <SpellingControls
                spelling={spelling}
                playlists={playlists}
                quiz={quiz}
                tourActors={tourActors}
                section={activeTab}
                hideActorPicker={mainMode === 'auto'}
                onUpdate={onSpellingUpdate}
                onStartSpelling={onStartSpelling}
                onStopSpelling={onStopSpelling}
                onSavePlaylist={onSavePlaylist}
                onDeletePlaylist={onDeletePlaylist}
                onStartAutoTour={onStartAutoTour}
                onToggleQuiz={onToggleQuiz}
              />
            )}

          {/* TAB 4: JALUR & RUN ANIMASI */}
          {activeTab === 'track' && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>Titik Jalur Aktif</span>
                <span className="font-mono-num font-bold text-amber-300">{waypointCount} titik</span>
              </div>

              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => onUpdate({ drawingTrack: !run.drawingTrack })}
                  className={`flex items-center justify-center gap-1 py-1.5 px-1 rounded text-[11px] font-semibold cursor-pointer transition-colors ${
                    run.drawingTrack
                      ? 'bg-sky-500 text-slate-950'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600/40'
                  }`}
                  title="Klik tanah untuk menambah titik lintasan"
                >
                  <Route className="w-3 h-3" />
                  <span>{run.drawingTrack ? 'Aktif' : 'Jalur'}</span>
                </button>
                <button
                  type="button"
                  onClick={onUndoPoint}
                  className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-[11px] text-slate-200 cursor-pointer"
                  title="Hapus titik terakhir"
                >
                  <Undo2 className="w-3 h-3" />
                  <span>Undo</span>
                </button>
                <button
                  type="button"
                  onClick={onClearTrack}
                  className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-red-500/20 hover:text-red-300 border border-slate-600/40 text-[11px] text-slate-300 cursor-pointer"
                  title="Hapus seluruh lintasan"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Hapus</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (!run.active && onStartTrackRun) {
                      onStartTrackRun();
                    } else {
                      onUpdate({ active: !run.active, paused: false, drawingTrack: false });
                    }
                  }}
                  className={`flex items-center justify-center gap-1 py-1.5 rounded text-xs font-bold cursor-pointer transition-colors ${
                    run.active
                      ? 'bg-red-500 hover:bg-red-400 text-white'
                      : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                  }`}
                >
                  {run.active ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                  <span>{run.active ? 'Stop' : 'RUN'}</span>
                </button>
                <button
                  type="button"
                  disabled={!run.active}
                  onClick={() => onUpdate({ paused: !run.paused })}
                  className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-600/40 text-[11px] text-slate-200 cursor-pointer"
                >
                  <Pause className="w-3 h-3" />
                  <span>{run.paused ? 'Lanjut' : 'Jeda'}</span>
                </button>
                <button
                  type="button"
                  onClick={onResetRunVehicles}
                  className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-[11px] text-slate-200 cursor-pointer"
                  title="Kembalikan ke titik awal"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Awal</span>
                </button>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Kecepatan RUN</span>
                  <span className="font-mono-num font-semibold text-amber-300">{kmh} km/j</span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={32}
                  step={1}
                  value={run.speed}
                  onChange={(e) => onUpdate({ speed: Number(e.target.value) })}
                  className="w-full studio-range"
                  aria-label="Kecepatan RUN"
                />
              </div>

              <label className="flex items-center justify-between text-[11px] text-slate-300 cursor-pointer">
                <span>Putar Ulang (Loop)</span>
                <input
                  type="checkbox"
                  checked={run.loop}
                  onChange={(e) => onUpdate({ loop: e.target.checked })}
                  className="accent-emerald-500 cursor-pointer"
                />
              </label>

              {renderTrafficToggle()}
            </div>
          )}

          {/* TAB 5: SHORTS VIRAL & REKAM OTOMATIS */}
          {activeTab === 'shorts' && (
            <div className="space-y-2.5">
              {(onStartObstacleChallenge || onStartPoliceChase || onStartEliminationRace || onStartConvoyEscape || onStartMeleeDuel) && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-rose-300">
                    Shorts Viral (1 Klik)
                  </div>
                  <div className="grid grid-cols-2 gap-1">
                    {onStartObstacleChallenge && (
                      <button
                        type="button"
                        onClick={onStartObstacleChallenge}
                        className="py-1.5 px-1.5 rounded bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 text-[10px] font-extrabold cursor-pointer transition-colors"
                      >
                        100 Rintangan
                      </button>
                    )}
                    {onStartPoliceChase && (
                      <button
                        type="button"
                        onClick={onStartPoliceChase}
                        className="py-1.5 px-1.5 rounded bg-gradient-to-r from-sky-500 to-rose-500 hover:from-sky-400 hover:to-rose-400 text-white text-[10px] font-extrabold cursor-pointer transition-colors"
                      >
                        Police Chase
                      </button>
                    )}
                    {onStartEliminationRace && (
                      <button
                        type="button"
                        onClick={onStartEliminationRace}
                        className="py-1.5 px-1.5 rounded bg-gradient-to-r from-fuchsia-500 to-pink-500 hover:from-fuchsia-400 hover:to-pink-400 text-white text-[10px] font-extrabold cursor-pointer transition-colors"
                      >
                        Elimination
                      </button>
                    )}
                    {onStartConvoyEscape && (
                      <button
                        type="button"
                        onClick={onStartConvoyEscape}
                        className="py-1.5 px-1.5 rounded bg-gradient-to-r from-rose-600 to-amber-500 hover:from-rose-500 hover:to-amber-400 text-white text-[10px] font-extrabold cursor-pointer transition-colors"
                      >
                        Convoy Escape
                      </button>
                    )}
                    {onStartMeleeDuel && (
                      <button
                        type="button"
                        onClick={onStartMeleeDuel}
                        className="col-span-2 py-1.5 px-1.5 rounded bg-gradient-to-r from-cyan-500 to-indigo-500 hover:from-cyan-400 hover:to-indigo-400 text-white text-[10px] font-extrabold cursor-pointer transition-colors"
                      >
                        Melee Duel (Ninja vs Roblox)
                      </button>
                    )}
                  </div>
                  {onOpenHighlightReel && (
                    <button
                      type="button"
                      onClick={onOpenHighlightReel}
                      className="w-full py-1.5 px-2 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/45 text-amber-200 text-[10px] font-extrabold cursor-pointer transition-colors"
                    >
                      Auto-Cut Highlight Reel
                    </button>
                  )}
                </div>
              )}

              {battle && onBattleUpdate && (
                <BattleRecordControls
                  battle={battle}
                  onUpdate={onBattleUpdate}
                  onOneClickShort={onOneClickShort}
                  onStartBatchShorts={onStartBatchBattleShorts}
                  onStopBatchShorts={onStopBatchBattleShorts}
                  batchStatus={battleBatchStatus}
                  recordResolution={recordResolution}
                  onChangeRecordResolution={onChangeRecordResolution}
                  recordAspect={recordAspect}
                  onChangeRecordAspect={onChangeRecordAspect}
                  onOpenAudioPanel={onOpenAudioPanel}
                />
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
