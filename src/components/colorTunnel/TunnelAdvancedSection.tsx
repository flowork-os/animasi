import { useState } from 'react';
import { Shuffle, Volume2 } from 'lucide-react';
import type { ColorTunnelSettings, ColorTunnelVoiceLang } from '../../sim/colorTunnel.ts';

export function TunnelAdvancedSection({
  settings,
  onUpdate,
}: {
  settings: ColorTunnelSettings;
  onUpdate: (patch: Partial<ColorTunnelSettings>) => void;
}) {
  const [showAdvanced, setShowAdvanced] = useState(true);

  return (
    <div className="rounded-lg bg-slate-950/65 border border-slate-700/50 overflow-hidden">
      <button
        type="button"
        onClick={() => setShowAdvanced((v) => !v)}
        aria-expanded={showAdvanced}
        className="w-full flex items-center justify-between px-2 py-1.5 text-[9.5px] font-bold uppercase tracking-wider text-sky-300 hover:bg-slate-900/60 cursor-pointer"
      >
        <span className="flex items-center gap-1">
          <Volume2 className="w-3 h-3" />
          <span>Pengaturan Cuci, Zoom &amp; TTS</span>
        </span>
        <span className="text-slate-400">{showAdvanced ? 'Tutup' : 'Buka'}</span>
      </button>

      {showAdvanced && (
        <div className="px-2 pb-2 pt-1 space-y-2 border-t border-slate-800/80">
          <div className="space-y-1">
            <div className="text-[9px] text-slate-400 font-semibold">Bahasa Suara (TTS)</div>
            <div className="grid grid-cols-3 gap-1">
              {([
                { id: 'en', label: 'EN' },
                { id: 'id', label: 'ID' },
                { id: 'both', label: 'EN + ID' },
              ] as Array<{ id: ColorTunnelVoiceLang; label: string }>).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={settings.voiceLang === opt.id}
                  onClick={() => onUpdate({ voiceLang: opt.id })}
                  className={`py-1 rounded text-[9.5px] font-bold border cursor-pointer transition-colors ${
                    settings.voiceLang === opt.id
                      ? 'bg-sky-500 text-slate-950 border-sky-300'
                      : 'bg-slate-900 text-slate-300 border-slate-700/60 hover:bg-slate-800'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <div className="space-y-1">
              <div className="text-[9px] text-slate-400 font-semibold">Gaya Ucapan</div>
              <div className="grid grid-cols-2 gap-0.5">
                <button
                  type="button"
                  aria-pressed={settings.phraseStyle === 'color'}
                  onClick={() => onUpdate({ phraseStyle: 'color' })}
                  className={`py-1 rounded text-[8.5px] font-bold border cursor-pointer ${
                    settings.phraseStyle === 'color'
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-slate-900 text-slate-300 border-slate-700/60'
                  }`}
                >
                  Warna
                </button>
                <button
                  type="button"
                  aria-pressed={settings.phraseStyle === 'color_vehicle'}
                  onClick={() => onUpdate({ phraseStyle: 'color_vehicle' })}
                  className={`py-1 rounded text-[8.5px] font-bold border cursor-pointer ${
                    settings.phraseStyle === 'color_vehicle'
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-slate-900 text-slate-300 border-slate-700/60'
                  }`}
                >
                  + Mobil
                </button>
              </div>
            </div>
            <div className="space-y-1">
              <div className="text-[9px] text-slate-400 font-semibold">Urutan</div>
              <div className="grid grid-cols-2 gap-0.5">
                <button
                  type="button"
                  aria-pressed={settings.order === 'sequential'}
                  onClick={() => onUpdate({ order: 'sequential' })}
                  className={`py-1 rounded text-[8.5px] font-bold border cursor-pointer ${
                    settings.order === 'sequential'
                      ? 'bg-fuchsia-500 text-white border-fuchsia-300'
                      : 'bg-slate-900 text-slate-300 border-slate-700/60'
                  }`}
                >
                  Urut
                </button>
                <button
                  type="button"
                  aria-pressed={settings.order === 'random'}
                  onClick={() => onUpdate({ order: 'random' })}
                  className={`py-1 rounded text-[8.5px] font-bold border cursor-pointer flex items-center justify-center gap-0.5 ${
                    settings.order === 'random'
                      ? 'bg-fuchsia-500 text-white border-fuchsia-300'
                      : 'bg-slate-900 text-slate-300 border-slate-700/60'
                  }`}
                >
                  <Shuffle className="w-2.5 h-2.5" />
                  <span>Acak</span>
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[9.5px]">
              <span className="text-slate-400">Durasi Proses Cuci/Cat</span>
              <span className="font-mono-num font-bold text-pink-300">{settings.washDurationSec.toFixed(1)} dtk</span>
            </div>
            <input
              type="range" min={1.2} max={4.5} step={0.1}
              value={settings.washDurationSec}
              onChange={(e) => onUpdate({ washDurationSec: Number(e.target.value) })}
              aria-label="Durasi Proses Cuci dan Cat"
              className="w-full studio-range"
            />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[9.5px]">
              <span className="text-slate-400">Durasi Zoom &amp; Sebut Warna</span>
              <span className="font-mono-num font-bold text-amber-300">{settings.zoomDurationSec.toFixed(1)} dtk</span>
            </div>
            <input
              type="range" min={1.5} max={4.5} step={0.1}
              value={settings.zoomDurationSec}
              onChange={(e) => onUpdate({ zoomDurationSec: Number(e.target.value) })}
              aria-label="Durasi Zoom Keluar Terowongan"
              className="w-full studio-range"
            />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[9.5px]">
              <span className="text-slate-400">Kecepatan Jalan-Jalan</span>
              <span className="font-mono-num font-bold text-emerald-300">{Math.round(settings.speed * 3.6)} km/j</span>
            </div>
            <input
              type="range" min={5} max={24} step={1}
              value={settings.speed}
              onChange={(e) => onUpdate({ speed: Number(e.target.value) })}
              aria-label="Kecepatan Kendaraan"
              className="w-full studio-range"
            />
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-[9.5px]">
              <span className="text-slate-400">Intensitas Semprot Cat</span>
              <span className="font-mono-num font-bold text-pink-300">{settings.sprayIntensity.toFixed(1)}x</span>
            </div>
            <input
              type="range" min={0.5} max={2.0} step={0.1}
              value={settings.sprayIntensity}
              onChange={(e) => onUpdate({ sprayIntensity: Number(e.target.value) })}
              aria-label="Intensitas Semprot Cat"
              className="w-full studio-range"
            />
          </div>

          <div className="space-y-1 pt-0.5">
            <label className="flex items-center justify-between text-[10px] text-slate-300 cursor-pointer">
              <span>Masuk Lagi Terus (Loop)</span>
              <input type="checkbox" checked={settings.loop} onChange={(e) => onUpdate({ loop: e.target.checked })} className="accent-emerald-500 cursor-pointer" />
            </label>
            <label className="flex items-center justify-between text-[10px] text-slate-300 cursor-pointer">
              <span>Bersihkan Rintangan Jalur</span>
              <input type="checkbox" checked={settings.cleanCorridor} onChange={(e) => onUpdate({ cleanCorridor: e.target.checked })} className="accent-sky-500 cursor-pointer" />
            </label>
            <label className="flex items-center justify-between text-[10px] text-slate-300 cursor-pointer">
              <span>Selalu Pakai Suara TTS Browser</span>
              <input type="checkbox" checked={settings.preferTts} onChange={(e) => onUpdate({ preferTts: e.target.checked })} className="accent-pink-500 cursor-pointer" />
            </label>
          </div>
        </div>
      )}
    </div>
  );
}
