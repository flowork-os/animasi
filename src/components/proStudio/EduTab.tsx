import { Car, Globe } from 'lucide-react';
import {
  GARAGE_COLOR_PALETTE,
  GLOBAL_LANG_LIST,
  type GlobalLangCode,
} from '../../sim/studioPro.ts';
import { ToggleCard } from './ToggleCard.tsx';

export function EduTab({
  globalLang,
  onChangeLang,
  phonicsMode,
  onTogglePhonics,
  cartoonEyes,
  onToggleCartoonEyes,
  countingDropActive,
  onToggleCountingDrop,
  onSpawnGarageSet,
}: {
  globalLang: GlobalLangCode;
  onChangeLang: (lang: GlobalLangCode) => void;
  phonicsMode: boolean;
  onTogglePhonics: () => void;
  cartoonEyes: boolean;
  onToggleCartoonEyes: () => void;
  countingDropActive: boolean;
  onToggleCountingDrop: () => void;
  onSpawnGarageSet: () => void;
}) {
  return (
    <div className="space-y-4">
      <div className="p-3.5 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-300">
          <Globe className="w-3.5 h-3.5" />
          <span>Bahasa Suara Global (RPM Tinggi)</span>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
          {GLOBAL_LANG_LIST.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => onChangeLang(l.code)}
              className={`px-2 py-2 rounded-md text-xs font-bold border transition-colors cursor-pointer ${
                globalLang === l.code
                  ? 'bg-sky-500 text-slate-950 border-sky-400'
                  : 'bg-slate-800/80 text-slate-200 border-slate-600/40 hover:border-sky-400/50'
              }`}
            >
              <div>{l.flag}</div>
              <div className="text-[10px] font-normal opacity-80">{l.label}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <ToggleCard
          title="Phonics Mode (A–Z)"
          desc='Menabrak huruf bicara "A is for Apple — /æ/!" & kartu emoji.'
          active={phonicsMode}
          onClick={onTogglePhonics}
        />
        <ToggleCard
          title="Mata Kartun & Squash-Stretch"
          desc="Mata berkedip di kaca depan kendaraan + pantulan kenyal."
          active={cartoonEyes}
          onClick={onToggleCartoonEyes}
        />
        <ToggleCard
          title="Menara Hitung Fisika (1 → 20)"
          desc="Jatuhkan bola angka 1–20 ke menara bening + pesta confetti."
          active={countingDropActive}
          onClick={onToggleCountingDrop}
        />
        <div className="p-3.5 rounded-lg bg-slate-900/70 border border-slate-700/50 flex flex-col justify-between gap-2">
          <div>
            <div className="text-xs font-bold text-slate-100">Garasi Sortir Warna</div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Tambah deretan garasi warna (Merah, Biru, Hijau, Kuning, Pink, Ungu).
            </div>
          </div>
          <button
            type="button"
            onClick={onSpawnGarageSet}
            className="flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer"
          >
            <Car className="w-3.5 h-3.5" />
            <span>Spawn Set Garasi Warna</span>
          </button>
        </div>
      </div>
      <div className="flex items-center gap-1.5 flex-wrap">
        {GARAGE_COLOR_PALETTE.map((c) => (
          <span
            key={c.key}
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-slate-800/80 border border-slate-700/60 text-[10px] font-semibold uppercase text-slate-300"
          >
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: c.hex }} />
            {c.key}
          </span>
        ))}
      </div>
    </div>
  );
}
