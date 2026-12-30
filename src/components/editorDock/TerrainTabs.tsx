import { MAP_SIZE_OPTIONS } from '../../sim/catalog.ts';
import type { BrushSettings, BrushTool, TerrainState, TimeOfDay, VisualSettings } from '../../sim/types.ts';
import { PAINT_SWATCHES } from './types.ts';

export function LanskapTab({
  terrain,
  visual,
  onSetTimeOfDay,
  onUpdateVisual,
  onResizeTerrain,
  onChangeGroundTint,
}: {
  terrain: TerrainState;
  visual: VisualSettings;
  onSetTimeOfDay: (tod: TimeOfDay) => void;
  onUpdateVisual: (patch: Partial<VisualSettings>) => void;
  onResizeTerrain: (size: number, res: number) => void;
  onChangeGroundTint: (hex: string) => void;
}) {
  return (
    <div className="flex items-stretch gap-3 h-full">
      <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 w-60 shrink-0 space-y-2">
        <div className="text-[11px] font-bold text-slate-100">Waktu &amp; Pencahayaan</div>
        <div className="grid grid-cols-4 gap-1">
          {(['siang', 'sore', 'senja', 'malam'] as TimeOfDay[]).map((tod) => (
            <button
              key={tod}
              type="button"
              onClick={() => onSetTimeOfDay(tod)}
              className={`py-1.5 rounded text-[10px] font-bold uppercase cursor-pointer ${
                visual.timeOfDay === tod ? 'bg-amber-500 text-slate-950' : 'bg-slate-900 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {tod}
            </button>
          ))}
        </div>
        <div className="flex gap-1">
          {(['cerah', 'mendung'] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => onUpdateVisual({ weather: w })}
              className={`flex-1 py-1 rounded text-[10px] font-semibold uppercase cursor-pointer ${
                visual.weather === w ? 'bg-sky-500 text-slate-950' : 'bg-slate-900 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {w}
            </button>
          ))}
        </div>
      </div>

      <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 w-64 shrink-0 space-y-2">
        <div className="text-[11px] font-bold text-slate-100">Matahari &amp; Kabut</div>
        <label className="block text-[10px] text-slate-300">
          <div className="flex justify-between">
            <span>Tinggi Matahari</span>
            <span className="font-mono-num">{visual.sunElevation}°</span>
          </div>
          <input
            type="range"
            min={10}
            max={85}
            value={visual.sunElevation}
            onChange={(e) => onUpdateVisual({ sunElevation: Number(e.target.value) })}
            className="w-full studio-range"
          />
        </label>
        <label className="block text-[10px] text-slate-300">
          <div className="flex justify-between">
            <span>Jarak Kabut</span>
            <span className="font-mono-num">{visual.fogDistance}m</span>
          </div>
          <input
            type="range"
            min={80}
            max={800}
            step={10}
            value={visual.fogDistance}
            onChange={(e) => onUpdateVisual({ fogDistance: Number(e.target.value) })}
            className="w-full studio-range"
          />
        </label>
      </div>

      <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 w-56 shrink-0 space-y-1.5">
        <div className="text-[11px] font-bold text-slate-100">Ukuran Peta ({terrain.size}x{terrain.size}m)</div>
        <div className="grid grid-cols-2 gap-1">
          {MAP_SIZE_OPTIONS.map((opt) => (
            <button
              key={opt.size}
              type="button"
              onClick={() => onResizeTerrain(opt.size, opt.res)}
              className={`py-1.5 rounded text-[10px] font-semibold cursor-pointer ${
                terrain.size === opt.size ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-900 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 w-44 shrink-0 space-y-2">
        <div className="text-[11px] font-bold text-slate-100">Warna Dasar Tanah</div>
        <div className="flex items-center gap-2">
          <input
            type="color"
            value={terrain.groundTint}
            onChange={(e) => onChangeGroundTint(e.target.value)}
            className="w-9 h-8 rounded border border-slate-500 bg-transparent cursor-pointer"
            aria-label="Warna dasar tanah"
          />
          <span className="text-xs font-mono-num text-slate-300">{terrain.groundTint}</span>
        </div>
      </div>
    </div>
  );
}

export function SketchTab({
  brush,
  canUndoTerrain,
  onUpdateBrush,
  onUndoTerrain,
}: {
  brush: BrushSettings;
  canUndoTerrain: boolean;
  onUpdateBrush: (patch: Partial<BrushSettings>) => void;
  onUndoTerrain: () => void;
}) {
  return (
    <div className="flex items-stretch gap-3 h-full">
      <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 w-[330px] shrink-0 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold text-slate-100">Alat Pahat &amp; Kuas Tanah</span>
          <button
            type="button"
            disabled={!canUndoTerrain}
            onClick={onUndoTerrain}
            className="text-[10px] px-2 py-0.5 rounded bg-slate-700 hover:bg-slate-600 disabled:opacity-40 text-slate-200 cursor-pointer"
          >
            Undo
          </button>
        </div>
        <div className="grid grid-cols-6 gap-1">
          {(
            [
              ['none', 'Pilih'],
              ['raise', 'Naik'],
              ['lower', 'Turun'],
              ['flatten', 'Rata'],
              ['smooth', 'Halus'],
              ['paint', 'Lukis'],
            ] as [BrushTool, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => onUpdateBrush({ tool: id })}
              className={`py-1.5 rounded text-[10px] font-bold cursor-pointer ${
                brush.tool === id ? 'bg-sky-500 text-slate-950' : 'bg-slate-900 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="text-[10px] text-slate-400">
          Klik &amp; tahan pada tanah 3D untuk memahat atau melukis.
        </div>
      </div>

      <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 w-56 shrink-0 space-y-2">
        <label className="block text-[10px] text-slate-300">
          <div className="flex justify-between">
            <span>Ukuran Kuas</span>
            <span className="font-mono-num">{brush.radius}m</span>
          </div>
          <input
            type="range"
            min={3}
            max={22}
            step={1}
            value={brush.radius}
            onChange={(e) => onUpdateBrush({ radius: Number(e.target.value) })}
            className="w-full studio-range"
          />
        </label>
        <label className="block text-[10px] text-slate-300">
          <div className="flex justify-between">
            <span>Kekuatan</span>
            <span className="font-mono-num">{Math.round(brush.strength * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.1}
            max={1}
            step={0.05}
            value={brush.strength}
            onChange={(e) => onUpdateBrush({ strength: Number(e.target.value) })}
            className="w-full studio-range"
          />
        </label>
      </div>

      <div className="p-2.5 rounded-lg bg-slate-800/70 border border-slate-600/40 w-72 shrink-0 space-y-1.5">
        <div className="text-[11px] font-bold text-slate-100">Tekstur Lukis Tanah</div>
        <div className="grid grid-cols-3 gap-1.5">
          {PAINT_SWATCHES.map((sw) => (
            <button
              key={sw.id}
              type="button"
              onClick={() => onUpdateBrush({ tool: 'paint', texture: sw.id })}
              className={`flex items-center gap-1.5 px-2 py-1.5 rounded text-[10px] font-semibold cursor-pointer border ${
                brush.tool === 'paint' && brush.texture === sw.id
                  ? 'border-amber-400 bg-amber-500/20 text-white'
                  : 'border-slate-600/40 bg-slate-900 text-slate-300 hover:bg-slate-700'
              }`}
            >
              <span className="w-3 h-3 rounded-sm border border-white/25 shrink-0" style={{ backgroundColor: sw.color }} />
              <span>{sw.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
