import { Copy, Map as MapIcon, Trash2, Upload } from 'lucide-react';
import { MAP_PRESETS, MAP_SIZE_OPTIONS } from '../../sim/catalog.ts';
import type { MapPresetId, SavedMapSlot, TerrainState } from '../../sim/types.ts';

interface PetaTabProps {
  terrain: TerrainState;
  savedMaps: SavedMapSlot[];
  onLoadPreset: (id: MapPresetId) => void;
  onResizeTerrain: (size: number, res: number) => void;
  onLoadSavedMap: (slot: SavedMapSlot) => void;
  onDeleteSavedMap: (id: string) => void;
  onDuplicateSavedMap: (id: string) => void;
  onClearCustomMap: () => void;
  onTriggerMapUpload: () => void;
}

export function PetaTab({
  terrain,
  savedMaps,
  onLoadPreset,
  onResizeTerrain,
  onLoadSavedMap,
  onDeleteSavedMap,
  onDuplicateSavedMap,
  onClearCustomMap,
  onTriggerMapUpload,
}: PetaTabProps) {
  return (
    <div className="flex items-stretch gap-2.5 h-full">
      {MAP_PRESETS.map((p) => {
        const active = terrain.presetId === p.id;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => onLoadPreset(p.id)}
            className={`w-48 shrink-0 text-left p-2.5 rounded-lg border transition-colors cursor-pointer flex flex-col justify-between ${
              active
                ? 'bg-amber-500/15 border-amber-500/60 text-slate-100'
                : 'bg-slate-800/70 border-slate-600/40 hover:border-slate-400/60 text-slate-200'
            }`}
          >
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span
                  className="w-3 h-3 rounded-sm border border-white/30 shrink-0"
                  style={{ backgroundColor: p.groundTint }}
                />
                <span className="text-xs font-bold truncate">{p.name}</span>
              </div>
              <p className="text-[10px] text-slate-400 line-clamp-2">{p.description}</p>
            </div>
            <div className="text-[10px] font-mono-num uppercase text-amber-400">
              {active ? 'Aktif' : 'Muat Preset'}
            </div>
          </button>
        );
      })}

      {terrain.customMapKey && (
        <div className="w-44 shrink-0 p-2.5 rounded-lg bg-sky-500/15 border border-sky-400/50 flex flex-col justify-between">
          <div>
            <div className="text-[10px] uppercase font-bold text-sky-300">Map Kustom Aktif</div>
            <div className="text-xs font-bold text-white truncate">{terrain.customMapName || 'Peta 3D'}</div>
          </div>
          <button
            type="button"
            onClick={onClearCustomMap}
            className="py-1 rounded bg-slate-900 hover:bg-slate-800 text-[10px] text-sky-200 cursor-pointer"
          >
            Lepas Map Kustom
          </button>
        </div>
      )}

      <button
        type="button"
        onClick={onTriggerMapUpload}
        className="w-36 shrink-0 p-2.5 rounded-lg border border-dashed border-sky-400/50 bg-sky-500/10 hover:bg-sky-500/20 text-sky-200 flex flex-col items-center justify-center gap-1.5 cursor-pointer"
      >
        <Upload className="w-5 h-5" />
        <span className="text-[11px] font-bold">Impor Peta 3D</span>
        <span className="text-[9px] font-mono-num text-sky-300/80">GLB/OBJ/FBX/ZIP</span>
      </button>

      <div className="w-52 shrink-0 p-2.5 rounded-lg bg-slate-800/75 border border-slate-600/40 flex flex-col justify-between">
        <div className="text-[11px] font-bold text-slate-100">Ukuran Peta ({terrain.size}m)</div>
        <div className="grid grid-cols-2 gap-1">
          {MAP_SIZE_OPTIONS.map((opt) => (
            <button
              key={opt.size}
              type="button"
              onClick={() => onResizeTerrain(opt.size, opt.res)}
              className={`py-1.5 rounded text-[10px] font-semibold cursor-pointer ${
                terrain.size === opt.size
                  ? 'bg-emerald-500 text-slate-950 font-bold'
                  : 'bg-slate-900 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {savedMaps.map((slot) => (
        <div
          key={slot.id}
          className="w-48 shrink-0 p-2 rounded-lg bg-slate-800/80 border border-slate-600/40 flex flex-col justify-between gap-1"
        >
          <button
            type="button"
            onClick={() => onLoadSavedMap(slot)}
            className="flex items-center gap-2 text-left cursor-pointer"
          >
            {slot.thumbnail ? (
              <img
                src={slot.thumbnail}
                alt={slot.name}
                className="w-14 h-10 rounded object-cover border border-slate-600/50 shrink-0"
              />
            ) : (
              <div className="w-14 h-10 rounded bg-slate-700 flex items-center justify-center shrink-0">
                <MapIcon className="w-4 h-4 text-slate-400" />
              </div>
            )}
            <div className="min-w-0">
              <div className="text-xs font-bold text-slate-100 truncate">{slot.name}</div>
              <div className="text-[10px] font-mono-num text-slate-400">{slot.objectCount} objek</div>
            </div>
          </button>
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => onDuplicateSavedMap(slot.id)}
              className="p-1 rounded hover:bg-slate-700 text-slate-300 cursor-pointer"
              title="Duplikat"
            >
              <Copy className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteSavedMap(slot.id)}
              className="p-1 rounded hover:bg-red-500/20 text-slate-300 hover:text-red-300 cursor-pointer"
              title="Hapus"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
