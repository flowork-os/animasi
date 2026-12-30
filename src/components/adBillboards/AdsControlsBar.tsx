import { RotateCcw, Shuffle } from 'lucide-react';
import type { AdBillboardsConfig, AdSpreadPattern } from '../../sim/adBillboards.ts';
import type { AdVideoFormat } from '../../sim/adPlatform.ts';

interface AdsControlsBarProps {
  config: AdBillboardsConfig;
  onChange: (next: AdBillboardsConfig) => void;
  onResetFallen: () => void;
  onNotify?: (msg: string) => void;
}

export function AdsControlsBar({
  config,
  onChange,
  onResetFallen,
  onNotify,
}: AdsControlsBarProps) {
  return (
    <div className="px-4 py-3 border-b border-slate-700/50 bg-slate-900/40 flex flex-wrap items-center gap-2">
      <label className="flex items-center gap-2 px-2.5 py-1.5 rounded-md bg-slate-800/80 border border-slate-600/40 text-xs font-medium cursor-pointer select-none">
        <input
          type="checkbox"
          checked={config.enabled}
          onChange={(e) => onChange({ ...config, enabled: e.target.checked })}
          className="accent-amber-500"
        />
        <span>Aktif</span>
      </label>

      <div className="flex items-center rounded-md border border-slate-600/40 bg-slate-800/60 p-0.5 text-[11px]">
        {(
          [
            ['wash_only', 'Alat Pencucian'],
            ['random_all', 'Acak Merata'],
            ['center_cluster', 'Area Tengah'],
            ['ring', 'Keliling'],
          ] as Array<[AdSpreadPattern, string]>
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => onChange({ ...config, pattern: val, modeVersion: 2 })}
            className={`px-2 py-1 rounded font-semibold transition-colors cursor-pointer ${
              config.pattern === val
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div
        className="flex items-center rounded-md border border-rose-500/40 bg-slate-900/80 p-0.5 text-[11px]"
        title="Auto: ikut rasio rekaman. 9:16 Shorts mengubah iklan menjadi Gerbang Tengah (bisa dilewati) + Banner Aspal!"
      >
        {(
          [
            ['auto', 'Auto'],
            ['16:9', '16:9 Panjang'],
            ['9:16', '9:16 Shorts'],
          ] as Array<[AdVideoFormat, string]>
        ).map(([val, label]) => (
          <button
            key={val}
            type="button"
            onClick={() => onChange({ ...config, videoFormat: val })}
            className={`px-2 py-1 rounded font-semibold transition-colors cursor-pointer ${
              (config.videoFormat ?? 'auto') === val
                ? val === '9:16'
                  ? 'bg-rose-500 text-white'
                  : 'bg-sky-500 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <label
        title="Tampilkan batas aman tombol Like/Komentar & caption di bingkai 9:16 saat preview (tidak ikut terekam)"
        className="flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-rose-500/10 border border-rose-400/35 text-[11px] font-medium text-rose-200 cursor-pointer select-none"
      >
        <input
          type="checkbox"
          checked={config.showShortsSafeZone !== false}
          onChange={(e) => onChange({ ...config, showShortsSafeZone: e.target.checked })}
          className="accent-rose-500"
        />
        <span>Safe Zone</span>
      </label>

      {config.pattern !== 'wash_only' && (
        <label
          title="Di semua mode Edukasi (Eja Kata, A→Z, Shape, Warna, Find It!), reklame otomatis dipasang strategis di pinggir jalur & dekat blok"
          className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-emerald-500/15 border border-emerald-400/35 text-[11px] font-semibold text-emerald-200 cursor-pointer select-none"
        >
          <input
            type="checkbox"
            checked={config.autoEduStrategic}
            onChange={(e) => onChange({ ...config, autoEduStrategic: e.target.checked })}
            className="accent-emerald-400"
          />
          <span>Strategis Edukasi</span>
        </label>
      )}

      <label className="flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-slate-800/60 border border-slate-600/40 text-[11px] font-medium cursor-pointer select-none">
        <input
          type="checkbox"
          checked={config.doubleSided}
          onChange={(e) => onChange({ ...config, doubleSided: e.target.checked })}
          className="accent-amber-500"
        />
        <span>2 Sisi</span>
      </label>

      <label
        title="Jika mati, reklame yang ditabrak akan tetap tergeletak jatuh di tanah"
        className="flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-slate-800/60 border border-slate-600/40 text-[11px] font-medium cursor-pointer select-none"
      >
        <input
          type="checkbox"
          checked={config.respawnOnHit}
          onChange={(e) => onChange({ ...config, respawnOnHit: e.target.checked })}
          className="accent-amber-500"
        />
        <span>Bangkit Lagi</span>
      </label>

      <div className="flex items-center gap-1.5 ml-auto">
        {config.pattern !== 'wash_only' && (
          <button
            type="button"
            onClick={() => {
              onChange({ ...config, seed: Math.floor(Math.random() * 1e6) + 1 });
              onResetFallen();
              onNotify?.('Sebaran reklame diacak ulang!');
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-sky-300 cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Acak Sebaran</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            onResetFallen();
            onNotify?.('Semua reklame yang jatuh didirikan ulang.');
          }}
          className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-emerald-300 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Berdirikan Ulang</span>
        </button>
      </div>
    </div>
  );
}
