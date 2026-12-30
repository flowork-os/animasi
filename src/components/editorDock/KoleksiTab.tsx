import { useMemo, useState } from 'react';
import { Box, Download, Map as MapIcon, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { LibraryItemMeta, ObjectCategory } from '../../sim/types.ts';
import { KoleksiEditModal, type KoleksiEditDraft } from './KoleksiEditModal.tsx';

interface KoleksiTabProps {
  libraryItems: LibraryItemMeta[];
  libraryBytes: number;
  onSpawnLibraryItem: (item: LibraryItemMeta) => void;
  onApplyLibraryMap: (item: LibraryItemMeta) => void;
  onExportLibraryZip: (item: LibraryItemMeta) => void;
  onUpdateLibraryItem: (key: string, patch: Partial<LibraryItemMeta>) => void;
  onDeleteLibraryItem: (key: string) => void;
  onTriggerModelUpload: (cat: ObjectCategory | 'map') => void;
}

export function KoleksiTab({
  libraryItems,
  libraryBytes,
  onSpawnLibraryItem,
  onApplyLibraryMap,
  onExportLibraryZip,
  onUpdateLibraryItem,
  onDeleteLibraryItem,
  onTriggerModelUpload,
}: KoleksiTabProps) {
  const [libQuery, setLibQuery] = useState('');
  const [libFilter, setLibFilter] = useState<'all' | 'map' | ObjectCategory>('all');
  const [editingLib, setEditingLib] = useState<LibraryItemMeta | null>(null);
  const [editDraft, setEditDraft] = useState<KoleksiEditDraft>({
    name: '',
    category: 'kendaraan',
    eduLabelEn: '',
    eduColorName: '',
    color: '#f59e0b',
  });

  const filteredLibrary = useMemo(() => {
    const q = libQuery.trim().toLowerCase();
    return libraryItems.filter((item) => {
      if (libFilter === 'map' && item.kind !== 'map') return false;
      if (libFilter !== 'all' && libFilter !== 'map' && (item.kind === 'map' || item.category !== libFilter)) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.format.toLowerCase().includes(q) ||
        (item.eduLabelEn?.toLowerCase().includes(q) ?? false) ||
        (item.eduColorName?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [libraryItems, libQuery, libFilter]);

  const sizeLabel =
    libraryBytes === 0
      ? '0 KB'
      : libraryBytes < 1024 * 1024
        ? `${(libraryBytes / 1024).toFixed(1)} KB`
        : `${(libraryBytes / 1024 / 1024).toFixed(2)} MB`;

  return (
    <div className="flex items-stretch gap-2.5 h-full">
      <div className="w-52 shrink-0 p-2 rounded-lg bg-slate-800/75 border border-slate-600/40 flex flex-col justify-between gap-1">
        <div className="flex items-center justify-between gap-1">
          <div className="text-[11px] font-bold text-slate-100">Koleksi Lokal</div>
          <div className="text-[10px] font-mono-num text-amber-300">
            {libraryItems.length} item · {sizeLabel}
          </div>
        </div>
        <div className="flex gap-1">
          <div className="relative flex-1">
            <Search className="w-3 h-3 text-slate-400 absolute left-1.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={libQuery}
              onChange={(e) => setLibQuery(e.target.value)}
              placeholder="Cari..."
              aria-label="Cari koleksi"
              className="w-full pl-5 pr-1.5 py-1 rounded bg-slate-900 border border-slate-600/40 text-[10px] text-slate-100"
            />
          </div>
          <select
            value={libFilter}
            onChange={(e) => setLibFilter(e.target.value as 'all' | 'map' | ObjectCategory)}
            aria-label="Filter kategori koleksi"
            className="px-1 py-1 rounded bg-slate-900 border border-slate-600/40 text-[10px] text-slate-200 max-w-[74px]"
          >
            <option value="all">Semua</option>
            <option value="map">Map</option>
            <option value="kendaraan">Mobil</option>
            <option value="pesawat">Pesawat</option>
            <option value="karakter">Karakter</option>
            <option value="animal">Hewan</option>
            <option value="dekorasi">Dekor</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            onClick={() => onTriggerModelUpload('kendaraan')}
            className="py-1 rounded bg-amber-500 hover:bg-amber-400 text-[10px] font-bold text-slate-950 cursor-pointer flex items-center justify-center gap-1"
          >
            <Plus className="w-3 h-3" /> Objek
          </button>
          <button
            type="button"
            onClick={() => onTriggerModelUpload('map')}
            className="py-1 rounded bg-sky-500 hover:bg-sky-400 text-[10px] font-bold text-slate-950 cursor-pointer flex items-center justify-center gap-1"
          >
            <Plus className="w-3 h-3" /> Map
          </button>
        </div>
      </div>

      {filteredLibrary.length === 0 ? (
        <div className="flex-1 min-w-[280px] rounded-lg border border-dashed border-slate-600/60 bg-slate-900/50 flex items-center justify-center px-4 text-center text-xs text-slate-400">
          {libraryItems.length === 0 ? (
            <>Belum ada aset kustom tersimpan. Klik <strong className="text-amber-300 mx-1">+ Objek</strong> atau <strong className="text-sky-300 mx-1">+ Map</strong> untuk upload file GLB / glTF / OBJ / FBX / ZIP permanen (tersimpan di IndexedDB).</>
          ) : (
            <>Tidak ada aset yang cocok dengan pencarian/filter saat ini.</>
          )}
        </div>
      ) : (
        filteredLibrary.map((item) => (
          <div
            key={item.key}
            className="w-52 shrink-0 p-2 rounded-lg bg-slate-800/80 border border-slate-600/40 flex flex-col justify-between gap-1"
          >
            <div className="flex items-start gap-2 min-w-0">
              {item.thumbnail ? (
                <img
                  src={item.thumbnail}
                  alt={item.name}
                  className="w-12 h-12 rounded object-cover border border-slate-600/50 shrink-0 bg-slate-950"
                />
              ) : (
                <div className="w-12 h-12 rounded bg-slate-900 border border-slate-700 flex items-center justify-center shrink-0">
                  {item.kind === 'map' ? <MapIcon className="w-5 h-5 text-sky-400" /> : <Box className="w-5 h-5 text-amber-400" />}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-slate-100 truncate">{item.name}</div>
                <div className="text-[10px] font-mono-num text-amber-300 uppercase">
                  {item.kind === 'map' ? 'MAP' : item.category} · {item.format}
                </div>
                <div className="text-[9px] text-slate-400 truncate">
                  {item.animationCount > 0 ? `${item.animationCount} anim` : 'Statis/Auto'}
                  {item.socketSummary.length > 0 ? ` · ${item.socketSummary.join(', ')}` : ''}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => (item.kind === 'map' ? onApplyLibraryMap(item) : onSpawnLibraryItem(item))}
                className={`flex-1 py-1 rounded text-[10px] font-bold cursor-pointer ${
                  item.kind === 'map'
                    ? 'bg-sky-500/20 hover:bg-sky-500/35 text-sky-200 border border-sky-400/40'
                    : 'bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 border border-amber-400/40'
                }`}
              >
                {item.kind === 'map' ? 'Pakai Map' : '+ Tambah'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingLib(item);
                  setEditDraft({
                    name: item.name,
                    category: item.category,
                    eduLabelEn: item.eduLabelEn ?? '',
                    eduColorName: item.eduColorName ?? '',
                    color: item.color,
                  });
                }}
                title="Edit info aset"
                className="p-1.5 rounded bg-slate-900 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <Pencil className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onExportLibraryZip(item)}
                title="Ekspor paket .ZIP lengkap dengan manifest JSON"
                className="p-1.5 rounded bg-slate-900 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                <Download className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteLibraryItem(item.key)}
                title="Hapus dari Library"
                className="p-1.5 rounded bg-slate-900 hover:bg-red-500/25 text-slate-300 hover:text-red-300 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>
        ))
      )}

      {editingLib && (
        <KoleksiEditModal
          item={editingLib}
          draft={editDraft}
          onChangeDraft={setEditDraft}
          onClose={() => setEditingLib(null)}
          onSave={() => {
            onUpdateLibraryItem(editingLib.key, {
              name: editDraft.name.trim() || editingLib.name,
              category: editDraft.category,
              eduLabelEn: editDraft.eduLabelEn.trim() || undefined,
              eduColorName: editDraft.eduColorName.trim() || undefined,
              color: editDraft.color,
            });
            setEditingLib(null);
          }}
        />
      )}
    </div>
  );
}
