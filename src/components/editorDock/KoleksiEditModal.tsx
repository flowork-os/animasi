import { X } from 'lucide-react';
import type { LibraryItemMeta, ObjectCategory } from '../../sim/types.ts';

export interface KoleksiEditDraft {
  name: string;
  category: ObjectCategory;
  eduLabelEn: string;
  eduColorName: string;
  color: string;
}

interface KoleksiEditModalProps {
  item: LibraryItemMeta;
  draft: KoleksiEditDraft;
  onChangeDraft: (next: KoleksiEditDraft) => void;
  onClose: () => void;
  onSave: () => void;
}

export function KoleksiEditModal({
  item,
  draft,
  onChangeDraft,
  onClose,
  onSave,
}: KoleksiEditModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 pointer-events-auto">
      <div className="w-full max-w-sm rounded-xl bg-[#0f1623] border border-slate-500/40 p-4 space-y-3 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
          <h3 className="text-xs font-bold text-amber-300 uppercase">Edit Info Aset Koleksi</h3>
          <button type="button" onClick={onClose} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <label className="block text-[11px] text-slate-300 space-y-1">
          <span>Nama Tampilan</span>
          <input
            type="text"
            value={draft.name}
            onChange={(e) => onChangeDraft({ ...draft, name: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-600/60 text-xs text-white"
          />
        </label>
        {item.kind === 'object' && (
          <label className="block text-[11px] text-slate-300 space-y-1">
            <span>Kategori</span>
            <select
              value={draft.category}
              onChange={(e) => onChangeDraft({ ...draft, category: e.target.value as ObjectCategory })}
              className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-600/60 text-xs text-white"
            >
              <option value="kendaraan">Kendaraan</option>
              <option value="pesawat">Pesawat</option>
              <option value="tractor">Traktor</option>
              <option value="karakter">Karakter / Stickman</option>
              <option value="animal">Hewan</option>
              <option value="dekorasi">Dekorasi</option>
            </select>
          </label>
        )}
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-[11px] text-slate-300 space-y-1">
            <span>Label Inggris</span>
            <input
              type="text"
              value={draft.eduLabelEn}
              onChange={(e) => onChangeDraft({ ...draft, eduLabelEn: e.target.value })}
              className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-600/60 text-xs text-white"
            />
          </label>
          <label className="block text-[11px] text-slate-300 space-y-1">
            <span>Warna Edukasi</span>
            <input
              type="text"
              value={draft.eduColorName}
              onChange={(e) => onChangeDraft({ ...draft, eduColorName: e.target.value })}
              className="w-full px-2 py-1.5 rounded bg-slate-900 border border-slate-600/60 text-xs text-white"
            />
          </label>
        </div>
        <label className="flex items-center justify-between text-[11px] text-slate-300">
          <span>Warna Identitas</span>
          <input
            type="color"
            value={draft.color}
            onChange={(e) => onChangeDraft({ ...draft, color: e.target.value })}
            className="w-8 h-6 rounded bg-transparent border border-slate-600 cursor-pointer"
          />
        </label>
        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onSave}
            className="px-4 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 cursor-pointer"
          >
            Simpan Perubahan
          </button>
        </div>
      </div>
    </div>
  );
}
