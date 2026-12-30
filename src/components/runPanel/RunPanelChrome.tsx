import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Eye, Gamepad2, GripHorizontal, Sparkles } from 'lucide-react';
import {
  AUTO_ACTION_SUB_TABS,
  AUTO_EDU_SUB_TABS,
  MANUAL_SUB_TABS,
  type StudioMainMode,
  type StudioSubMode,
  type SubTabMeta,
} from './modeConfig.ts';

interface RunPanelChromeProps {
  mainMode: StudioMainMode;
  activeTab: StudioSubMode;
  currentMeta: SubTabMeta;
  subtle: boolean;
  collapsed: boolean;
  onPointerDown: (e: React.PointerEvent) => void;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerUp: () => void;
  onToggleSubtle: () => void;
  onToggleCollapsed: () => void;
  onSelectMainMode: (m: StudioMainMode) => void;
  onSelectSubMode: (m: StudioMainMode, s: StudioSubMode) => void;
  onCycleSubMode: (delta: -1 | 1) => void;
}

export function RunPanelChrome({
  mainMode,
  activeTab,
  currentMeta,
  subtle,
  collapsed,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onToggleSubtle,
  onToggleCollapsed,
  onSelectMainMode,
  onSelectSubMode,
  onCycleSubMode,
}: RunPanelChromeProps) {
  const ActiveIcon = currentMeta.icon;
  return (
    <>
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-600/30 cursor-grab active:cursor-grabbing"
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <GripHorizontal className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span className="text-[11px] font-bold tracking-wider uppercase text-amber-400 shrink-0">Mode</span>
          <span className="text-[10px] font-mono-num text-slate-300 truncate">
            · {mainMode === 'auto' ? 'Auto' : 'Manual'} / {currentMeta.label}
          </span>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onToggleSubtle(); }}
            title={subtle ? 'Mode Jelas' : 'Mode Samar'}
            aria-label="Toggle Transparansi Panel Mode"
            className="p-1 rounded hover:bg-slate-700/60 text-slate-300 cursor-pointer"
          >
            <Eye className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onToggleCollapsed(); }}
            title={collapsed ? 'Perluas' : 'Lipat'}
            aria-label="Lipat Menu Mode"
            className="p-1 rounded hover:bg-slate-700/60 text-slate-300 cursor-pointer"
          >
            {collapsed ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      <div className="p-1.5 bg-slate-950/70 border-b border-slate-700/45 space-y-1.5">
        <div role="tablist" aria-label="Pilih Main Mode" className="grid grid-cols-2 gap-1">
          <button
            type="button"
            role="tab"
            aria-selected={mainMode === 'manual'}
            title="Main mode Manual: kendalikan karakter, kendaraan & tempur sendiri"
            onClick={() => onSelectMainMode('manual')}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-[11px] font-extrabold cursor-pointer transition-colors ${
              mainMode === 'manual' ? 'bg-emerald-500 text-slate-950 border-emerald-300 shadow-sm' : 'bg-slate-900/80 text-slate-300 border-slate-700/55 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Gamepad2 className="w-3.5 h-3.5 shrink-0" /><span>Manual</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mainMode === 'auto'}
            title="Main mode Automatic: semua mode berjalan otomatis untuk konten YouTube & Shorts"
            onClick={() => onSelectMainMode('auto')}
            className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg border text-[11px] font-extrabold cursor-pointer transition-colors ${
              mainMode === 'auto' ? 'bg-amber-400 text-slate-950 border-amber-200 shadow-sm' : 'bg-slate-900/80 text-slate-300 border-slate-700/55 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" /><span>Automatic</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <div className={`shrink-0 w-7 h-7 flex items-center justify-center rounded-md border ${currentMeta.activeClass}`} title={currentMeta.title} aria-hidden="true">
            <ActiveIcon className="w-3.5 h-3.5" />
          </div>
          <select
            aria-label="Pilih Sub Mode"
            value={activeTab}
            onChange={(e) => onSelectSubMode(mainMode, e.target.value as StudioSubMode)}
            className="flex-1 min-w-0 h-7 px-2 rounded-md bg-slate-900/90 border border-slate-700/70 text-[11px] font-bold text-slate-100 cursor-pointer focus:outline-none focus:border-amber-400"
          >
            {mainMode === 'manual' ? (
              MANUAL_SUB_TABS.map(({ id, label }) => <option key={`manual-${id}`} value={id}>{label}</option>)
            ) : (
              <>
                <optgroup label="Aksi">{AUTO_ACTION_SUB_TABS.map(({ id, label }) => <option key={`auto-${id}`} value={id}>{label}</option>)}</optgroup>
                <optgroup label="Edukasi">{AUTO_EDU_SUB_TABS.map(({ id, label }) => <option key={`auto-${id}`} value={id}>{label}</option>)}</optgroup>
              </>
            )}
          </select>
          <button type="button" aria-label="Mode Sebelumnya" title="Mode Sebelumnya" onClick={() => onCycleSubMode(-1)} className="shrink-0 w-6 h-7 flex items-center justify-center rounded-md bg-slate-900/80 hover:bg-slate-800 border border-slate-700/60 text-slate-300 hover:text-white cursor-pointer transition-colors"><ChevronLeft className="w-3.5 h-3.5" /></button>
          <button type="button" aria-label="Mode Berikutnya" title="Mode Berikutnya" onClick={() => onCycleSubMode(1)} className="shrink-0 w-6 h-7 flex items-center justify-center rounded-md bg-slate-900/80 hover:bg-slate-800 border border-slate-700/60 text-slate-300 hover:text-white cursor-pointer transition-colors"><ChevronRight className="w-3.5 h-3.5" /></button>
        </div>
      </div>
    </>
  );
}
