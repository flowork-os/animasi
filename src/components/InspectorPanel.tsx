import { useState } from 'react';
import { Copy, Focus, Grid2X2, RefreshCw, RotateCw, Trash2, X } from 'lucide-react';
import type { AssetCatalogItem, InteractionMode, LibraryItemMeta, SceneObject } from '../sim/types.ts';
import { ASSET_CATALOG } from '../sim/catalog.ts';
import { InspectorEduFields } from './inspector/InspectorEduFields.tsx';
import { InspectorTransformSection } from './inspector/InspectorTransformSection.tsx';
import { InspectorTrackSection } from './inspector/InspectorTrackSection.tsx';

interface InspectorPanelProps {
  obj: SceneObject;
  libraryObjects: LibraryItemMeta[];
  onClose: () => void;
  onChange: (patch: Partial<SceneObject>) => void;
  onHotSwapBuiltin: (item: AssetCatalogItem) => void;
  onHotSwapCustom: (item: LibraryItemMeta) => void;
  onSnapToGround: () => void;
  onFlip180: () => void;
  onDuplicate: () => void;
  onArrayDuplicate: () => void;
  onFocus: () => void;
  onSetMainVehicle: () => void;
  onSetSecondaryVehicle: () => void;
  onStartDrawTrack: () => void;
  onClearTrack: () => void;
  onDelete: () => void;
}

const INTERACTION_OPTIONS: { value: InteractionMode; label: string }[] = [
  { value: 'static', label: 'Statis (Solid)' },
  { value: 'surface', label: 'Permukaan / Ramp' },
  { value: 'dynamic', label: 'Dinamis / Bola' },
  { value: 'destructible', label: 'Dapat Dihancurkan' },
  { value: 'decor', label: 'Dekorasi' },
  { value: 'vehicle', label: 'Kendaraan' },
  { value: 'trailer', label: 'Trailer' },
  { value: 'aircraft', label: 'Pesawat' },
  { value: 'character', label: 'Karakter' },
  { value: 'animal', label: 'Hewan' },
];

export function InspectorPanel(props: InspectorPanelProps) {
  const { obj, libraryObjects, onClose, onChange } = props;
  const [swapOpen, setSwapOpen] = useState(false);
  const yawDeg = Math.round(((obj.rotationY * 180) / Math.PI) % 360);
  const canDrive = obj.interaction === 'vehicle' || obj.interaction === 'aircraft' || obj.interaction === 'character';

  return (
    <aside
      aria-label="Inspector Objek"
      className="fixed top-16 right-3 z-25 w-[268px] max-h-[calc(100vh-250px)] overflow-y-auto studio-scroll rounded-lg bg-[#0d131c]/94 border border-slate-500/25 shadow-2xl p-3 space-y-3 pointer-events-auto"
    >
      <div className="flex items-start justify-between gap-2 pb-2 border-b border-slate-600/30">
        <div className="min-w-0 flex-1">
          <input
            type="text"
            value={obj.name}
            onChange={(e) => onChange({ name: e.target.value })}
            aria-label="Nama Objek"
            className="w-full bg-transparent text-sm font-bold text-slate-100 focus:outline-none focus:bg-slate-800/70 rounded px-1 -ml-1"
          />
          <div className="text-[10px] font-mono-num uppercase text-amber-400">
            {obj.category} · {obj.isMainVehicle ? 'OBJEK UTAMA' : obj.isSecondaryVehicle ? 'OBJEK KE-2' : obj.assetId}
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Inspector"
          className="p-1 rounded hover:bg-slate-700/60 text-slate-400 hover:text-white cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="space-y-1">
        <label className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
          Jenis Interaksi
        </label>
        <select
          value={obj.interaction}
          onChange={(e) => onChange({ interaction: e.target.value as InteractionMode })}
          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-600/40 text-xs text-slate-100 focus:outline-none focus:border-amber-500 cursor-pointer"
        >
          {INTERACTION_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      <InspectorEduFields obj={obj} onChange={onChange} />

      <div className="space-y-1.5">
        <button
          type="button"
          onClick={() => setSwapOpen((v) => !v)}
          className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-[11px] font-bold text-indigo-200 cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" /> Ganti Model (Rute Tetap)
        </button>
        {swapOpen && (
          <div className="max-h-40 overflow-y-auto studio-scroll rounded-lg bg-slate-950 border border-slate-700/70 p-1.5 space-y-1">
            {libraryObjects.length > 0 && (
              <>
                <div className="text-[9px] uppercase font-bold text-amber-400 px-1 pt-0.5">Koleksi Kustom</div>
                {libraryObjects.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      props.onHotSwapCustom(item);
                      setSwapOpen(false);
                    }}
                    className="w-full text-left px-2 py-1 rounded text-[11px] text-amber-100 hover:bg-amber-500/20 flex items-center justify-between cursor-pointer"
                  >
                    <span className="truncate">{item.name}</span>
                    <span className="text-[9px] font-mono-num text-amber-400">{item.format}</span>
                  </button>
                ))}
              </>
            )}
            <div className="text-[9px] uppercase font-bold text-slate-400 px-1 pt-1">Aset Bawaan</div>
            {ASSET_CATALOG.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  props.onHotSwapBuiltin(item);
                  setSwapOpen(false);
                }}
                className="w-full text-left px-2 py-1 rounded text-[11px] text-slate-200 hover:bg-slate-800 flex items-center justify-between cursor-pointer"
              >
                <span className="truncate">{item.name}</span>
                <span className="text-[9px] text-slate-500 uppercase">{item.category}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      <InspectorTransformSection
        obj={obj}
        yawDeg={yawDeg}
        onChange={onChange}
        onSnapToGround={props.onSnapToGround}
      />

      {canDrive && (
        <InspectorTrackSection
          obj={obj}
          onChange={onChange}
          onSetMainVehicle={props.onSetMainVehicle}
          onSetSecondaryVehicle={props.onSetSecondaryVehicle}
          onStartDrawTrack={props.onStartDrawTrack}
          onClearTrack={props.onClearTrack}
        />
      )}

      <div className="pt-2 border-t border-slate-600/30 grid grid-cols-2 gap-1.5">
        <button type="button" onClick={props.onFocus} className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 cursor-pointer">
          <Focus className="w-3 h-3" /> Fokus
        </button>
        <button type="button" onClick={props.onFlip180} className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 cursor-pointer">
          <RotateCw className="w-3 h-3" /> Putar 180°
        </button>
        <button type="button" onClick={props.onDuplicate} className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 cursor-pointer">
          <Copy className="w-3 h-3" /> Duplikat
        </button>
        <button type="button" onClick={props.onArrayDuplicate} className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200 cursor-pointer">
          <Grid2X2 className="w-3 h-3" /> Baris x3
        </button>
      </div>

      <button
        type="button"
        onClick={props.onDelete}
        className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded bg-red-500/15 hover:bg-red-500/30 border border-red-500/40 text-xs font-semibold text-red-300 cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" /> Hapus Objek
      </button>
    </aside>
  );
}
