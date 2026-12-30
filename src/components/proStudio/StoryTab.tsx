import { Cake, CloudRain, Play, Sparkles } from 'lucide-react';
import {
  THEME_EFFECT_OPTIONS,
  type BirthdaySettings,
  type SceneThemeEffect,
} from '../../sim/studioPro.ts';
import { ToggleCard } from './ToggleCard.tsx';

export function StoryTab({
  onSpawnPlaygroundSet,
  rescueModeActive,
  onToggleRescueMode,
  themeEffect,
  onChangeThemeEffect,
  birthdaySettings,
  onChangeBirthday,
  onPlayBirthdaySong,
  onStartBirthdayWithSpell,
}: {
  onSpawnPlaygroundSet?: () => void;
  rescueModeActive: boolean;
  onToggleRescueMode: () => void;
  themeEffect: SceneThemeEffect;
  onChangeThemeEffect: (effect: SceneThemeEffect) => void;
  birthdaySettings: BirthdaySettings;
  onChangeBirthday: (next: BirthdaySettings) => void;
  onPlayBirthdaySong: () => void;
  onStartBirthdayWithSpell: (settings: BirthdaySettings) => void;
}) {
  return (
    <div className="space-y-4">
      {onSpawnPlaygroundSet && (
        <div className="p-3.5 rounded-lg bg-slate-900/80 border border-cyan-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-cyan-300 uppercase tracking-wider">
              Physics Playground Lanjutan
            </div>
            <div className="text-[11px] text-slate-300 mt-0.5">
              Spawn langsung Jembatan Goyang, Pintu Ayun, Trampolin, Cuci Mobil Berbusa, dan 8 Domino Balok berantai!
            </div>
          </div>
          <button
            type="button"
            onClick={onSpawnPlaygroundSet}
            className="shrink-0 flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Spawn Playground!</span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <ToggleCard
          title="Mini-Story 3 Babak (Rescue)"
          desc="Babak 1 terjebak → Babak 2 truk penyelamat & winch → Babak 3 pesta."
          active={rescueModeActive}
          onClick={onToggleRescueMode}
        />
        <div className="p-3.5 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-100">
            <CloudRain className="w-3.5 h-3.5 text-sky-400" />
            <span>Cuaca & Tema Instan</span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            {THEME_EFFECT_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeThemeEffect(opt.id)}
                className={`px-2 py-1.5 rounded-md text-xs font-semibold border cursor-pointer ${
                  themeEffect === opt.id
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-800 text-slate-200 border-slate-600/50 hover:border-amber-400/50'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-4 rounded-lg bg-slate-900/70 border border-pink-500/35 space-y-3">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 text-xs font-bold text-pink-300 uppercase tracking-wider">
            <Cake className="w-4 h-4" />
            <span>Mode Video Ulang Tahun</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPlayBirthdaySong}
              className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-pink-500/20 text-pink-200 border border-pink-400/40 hover:bg-pink-500/30 cursor-pointer"
            >
              Putar Lagu Ultah
            </button>
            <button
              type="button"
              onClick={() =>
                onChangeBirthday({ ...birthdaySettings, active: !birthdaySettings.active })
              }
              className={`px-3 py-1 rounded-md text-[11px] font-bold cursor-pointer ${
                birthdaySettings.active
                  ? 'bg-pink-500 text-slate-950'
                  : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
              }`}
            >
              {birthdaySettings.active ? 'Pesta Aktif' : 'Aktifkan'}
            </button>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="text-xs space-y-1 block">
            <span className="text-slate-400">Nama Anak / Request</span>
            <input
              type="text"
              value={birthdaySettings.childName}
              onChange={(e) =>
                onChangeBirthday({ ...birthdaySettings, childName: e.target.value })
              }
              placeholder="ARKA"
              className="w-full px-2.5 py-1.5 rounded-md bg-slate-800 border border-slate-600 text-slate-100 text-xs font-bold uppercase"
            />
          </label>
          <label className="text-xs space-y-1 block">
            <span className="text-slate-400">Tulisan di Kue</span>
            <input
              type="text"
              value={birthdaySettings.cakeMessage ?? 'HAPPY BIRTHDAY'}
              onChange={(e) =>
                onChangeBirthday({ ...birthdaySettings, cakeMessage: e.target.value })
              }
              placeholder="HAPPY BIRTHDAY"
              className="w-full px-2.5 py-1.5 rounded-md bg-slate-800 border border-slate-600 text-slate-100 text-xs uppercase"
            />
          </label>
          <label className="text-xs space-y-1 block">
            <span className="text-slate-400">Warna Kue / Tema</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={birthdaySettings.vehicleColor}
                onChange={(e) =>
                  onChangeBirthday({ ...birthdaySettings, vehicleColor: e.target.value })
                }
                className="w-9 h-8 rounded border border-slate-600 bg-transparent cursor-pointer"
              />
              <span className="text-xs font-mono text-slate-300">
                {birthdaySettings.vehicleColor}
              </span>
            </div>
          </label>
        </div>

        <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-pink-500/20">
          <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={birthdaySettings.autoSpell ?? true}
              onChange={(e) =>
                onChangeBirthday({ ...birthdaySettings, autoSpell: e.target.checked })
              }
            />
            <span>Otomatis aktifkan Mode Eja Kata saat pesta dimulai</span>
          </label>
          <button
            type="button"
            onClick={() =>
              onStartBirthdayWithSpell({ ...birthdaySettings, active: true, autoSpell: true })
            }
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-gradient-to-r from-pink-500 to-amber-400 hover:brightness-110 text-slate-950 text-xs font-extrabold cursor-pointer shadow-lg"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Pesta + Eja Nama!</span>
          </button>
        </div>
      </div>
    </div>
  );
}
