import { Plus, Search, Upload } from 'lucide-react';
import type { AssetCatalogItem, DockTab, ObjectCategory } from '../../sim/types.ts';

interface CatalogTabProps {
  activeTab: DockTab;
  query: string;
  items: AssetCatalogItem[];
  onQueryChange: (q: string) => void;
  onSpawnAsset: (item: AssetCatalogItem, role?: 'primary' | 'secondary') => void;
  onTriggerModelUpload: (cat: ObjectCategory | 'map') => void;
}

export function CatalogTab({
  activeTab,
  query,
  items,
  onQueryChange,
  onSpawnAsset,
  onTriggerModelUpload,
}: CatalogTabProps) {
  return (
    <div className="flex items-stretch gap-2.5 h-full">
      <div className="w-44 shrink-0 flex flex-col justify-between gap-1.5">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Cari aset..."
            aria-label="Cari aset"
            className="w-full pl-7 pr-2 py-1.5 rounded-md bg-slate-900/90 border border-slate-600/40 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-500"
          />
        </div>
        <button
          type="button"
          onClick={() => onTriggerModelUpload(activeTab as ObjectCategory)}
          className="flex items-center justify-center gap-1.5 py-2 rounded-md border border-dashed border-amber-400/50 bg-amber-500/10 hover:bg-amber-500/20 text-amber-200 text-[11px] font-semibold cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>Upload 3D</span>
        </button>
        <div className="text-[10px] font-mono-num text-slate-400 text-center">
          GLB · glTF · OBJ · FBX · ZIP
        </div>
      </div>

      {items.map((item) => {
        const isChar = item.interaction === 'character';
        return isChar ? (
          <div
            key={item.id}
            className="w-48 shrink-0 text-left p-2.5 rounded-lg bg-slate-800/75 border border-slate-600/45 hover:border-amber-500/60 transition-colors flex flex-col justify-between gap-1.5"
          >
            <button type="button" onClick={() => onSpawnAsset(item)} className="text-left cursor-pointer">
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="w-3 h-3 rounded-full border border-white/30 shrink-0" style={{ backgroundColor: item.defaultColor }} />
                <span className="text-[9px] font-mono-num uppercase text-slate-400 px-1.5 py-0.5 rounded bg-slate-900/70">
                  {item.interaction}
                </span>
              </div>
              <div className="text-xs font-bold text-slate-100 truncate">{item.name}</div>
              <p className="text-[10px] text-slate-400 line-clamp-1 mt-0.5">{item.description}</p>
            </button>
            <div className="grid grid-cols-2 gap-1 pt-1 border-t border-slate-600/35">
              <button
                type="button"
                onClick={() => onSpawnAsset(item, 'primary')}
                className="py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/40 text-[9px] font-bold text-emerald-200 cursor-pointer whitespace-nowrap"
                title={`Tambah ${item.name} sebagai Objek Utama`}
              >
                ★ Utama
              </button>
              <button
                type="button"
                onClick={() => onSpawnAsset(item, 'secondary')}
                className="py-1 rounded bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/40 text-[9px] font-bold text-sky-200 cursor-pointer whitespace-nowrap"
                title={`Tambah ${item.name} sebagai Objek Ke-2`}
              >
                ◆ Ke-2
              </button>
            </div>
          </div>
        ) : (
          <button
            key={item.id}
            type="button"
            onClick={() => onSpawnAsset(item)}
            className="w-44 shrink-0 text-left p-2.5 rounded-lg bg-slate-800/70 hover:bg-slate-700/80 border border-slate-600/40 hover:border-amber-500/60 transition-colors cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="w-3 h-3 rounded-full border border-white/30 shrink-0" style={{ backgroundColor: item.defaultColor }} />
                <span className="text-[9px] font-mono-num uppercase text-slate-400 px-1.5 py-0.5 rounded bg-slate-900/70">
                  {item.interaction}
                </span>
              </div>
              <div className="text-xs font-bold text-slate-100 truncate">{item.name}</div>
              <p className="text-[10px] text-slate-400 line-clamp-2 mt-0.5">{item.description}</p>
            </div>
            <div className="flex items-center gap-1 text-[10px] font-semibold text-amber-400 mt-1">
              <Plus className="w-3 h-3" />
              <span>Tambah ke Peta</span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
