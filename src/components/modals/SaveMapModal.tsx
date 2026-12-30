import { useState } from 'react';
import { X } from 'lucide-react';

interface SaveMapModalProps {
  defaultName: string;
  onSave: (name: string) => void;
  onClose: () => void;
}

export function SaveMapModal({ defaultName, onSave, onClose }: SaveMapModalProps) {
  const [name, setName] = useState(defaultName);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 pointer-events-auto">
      <div className="w-full max-w-sm rounded-xl bg-[#101722] border border-slate-500/35 shadow-2xl p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-100">Simpan Peta ke Slot</h2>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Nama peta..."
          autoFocus
          className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-600/50 text-sm text-slate-100 focus:outline-none focus:border-amber-500"
        />
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => onSave(name.trim() || defaultName)}
            className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 cursor-pointer"
          >
            Simpan Peta
          </button>
        </div>
      </div>
    </div>
  );
}
