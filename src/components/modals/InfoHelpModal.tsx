import { X } from 'lucide-react';
import { WEAPON_HOTKEY, getAllWeaponGuideEntries } from '../../sim/weapons.ts';

export function InfoHelpModal({ onClose }: { onClose: () => void }) {
  const weapons = getAllWeaponGuideEntries();
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 pointer-events-auto">
      <div className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-xl bg-[#101722] border border-slate-500/35 shadow-2xl p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
          <h2 className="text-sm font-bold text-slate-100">Panduan &amp; Pintasan Keyboard</h2>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-3 text-xs text-slate-300 overflow-y-auto studio-scroll pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">WASD / Panah</kbd> Kemudi / Terbang</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/50 font-mono-num text-amber-200 font-bold">{WEAPON_HOTKEY}</kbd> <strong className="text-amber-200">Tembak Senjata Kendaraan</strong></div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">Space</kbd> Lompat / Naik (Pesawat)</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">Shift / Ctrl / C / Q</kbd> Turun (Pesawat) · C Trailer</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">F</kbd> Masuk / Keluar Kendaraan</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">B</kbd> Klakson</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">K</kbd> Siklus Lampu Kendaraan</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-emerald-300">R</kbd> Perbaiki Mobil Penyok</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-rose-300">L</kbd> Mode Siaran Live (OBS)</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">O</kbd> Panel Operator Live</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">1–4</kbd> Preset Konten Anak</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">V</kbd> Mode Hover Pesawat</div>
            <div><kbd className="px-1.5 py-0.5 rounded bg-slate-800 font-mono-num text-amber-300">H</kbd> Sembunyikan Antarmuka</div>
          </div>

          <div className="pt-2.5 border-t border-slate-700/60 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                Daftar Senjata Unik Kendaraan (Tombol {WEAPON_HOTKEY})
              </h3>
              <span className="text-[10px] text-slate-400">{weapons.length} Kendaraan</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {weapons.map((w) => (
                <div
                  key={w.assetId}
                  className="rounded-lg bg-slate-900/90 border border-slate-700/50 px-2.5 py-1.5 flex items-start gap-2"
                >
                  <span
                    className="mt-1 w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: w.color }}
                  />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold text-slate-100 leading-tight">
                      {w.vehicleName}{' '}
                      <span className="text-amber-300 font-semibold">— {w.weaponName}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 leading-snug">{w.shortDesc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-slate-700/60 text-slate-400">
            <strong className="text-slate-200">Mode Konstruksi:</strong> Klik objek untuk memilih, klik &amp; geser objek terpilih untuk memindahkan, gunakan tab <strong>KOLEKSI</strong> untuk aset/map pluggable permanen, tab <strong>SKETCH</strong> untuk memahat/melukis tanah, dan panel <strong>Live</strong> untuk siaran otomatis.
          </div>
        </div>
        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 cursor-pointer"
          >
            Mengerti
          </button>
        </div>
      </div>
    </div>
  );
}
