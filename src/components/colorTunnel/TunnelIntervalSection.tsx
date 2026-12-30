import { Shuffle, Timer } from 'lucide-react';
import type { ColorTunnelSettings } from '../../sim/colorTunnel.ts';

export function TunnelIntervalSection({
  settings,
  onUpdate,
}: {
  settings: ColorTunnelSettings;
  onUpdate: (patch: Partial<ColorTunnelSettings>) => void;
}) {
  const estMinDist = Math.round(settings.intervalMinSec * settings.speed);
  const estMaxDist = Math.round(settings.intervalMaxSec * settings.speed);
  const estFixedDist = Math.round(settings.intervalSec * settings.speed);

  return (
    <div className="space-y-2 rounded-lg bg-slate-950/65 border border-sky-500/35 p-2">
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-sky-300">
          <Timer className="w-3 h-3" />
          <span>Jarak Antar Terowongan</span>
        </span>
        <label className="flex items-center gap-1 text-[9px] font-bold text-amber-300 cursor-pointer">
          <input
            type="checkbox"
            checked={settings.randomInterval}
            onChange={(e) => onUpdate({ randomInterval: e.target.checked })}
            aria-label="Acak Durasi Jarak Antar Terowongan"
            className="accent-amber-400 cursor-pointer"
          />
          <Shuffle className="w-2.5 h-2.5" />
          <span>Acak</span>
        </label>
      </div>

      {settings.randomInterval ? (
        <div className="space-y-1.5">
          <div className="space-y-0.5">
            <div className="flex justify-between text-[9.5px]">
              <span className="text-slate-400">Minimal Jalan</span>
              <span className="font-mono-num font-bold text-sky-300">{settings.intervalMinSec} dtk</span>
            </div>
            <input
              type="range"
              min={3}
              max={25}
              step={1}
              value={settings.intervalMinSec}
              onChange={(e) => {
                const min = Number(e.target.value);
                onUpdate({
                  intervalMinSec: min,
                  intervalMaxSec: Math.max(min + 2, settings.intervalMaxSec),
                });
              }}
              aria-label="Durasi Minimal Jarak Antar Terowongan"
              className="w-full studio-range"
            />
          </div>
          <div className="space-y-0.5">
            <div className="flex justify-between text-[9.5px]">
              <span className="text-slate-400">Maksimal Jalan</span>
              <span className="font-mono-num font-bold text-amber-300">{settings.intervalMaxSec} dtk</span>
            </div>
            <input
              type="range"
              min={Math.max(4, settings.intervalMinSec + 1)}
              max={35}
              step={1}
              value={settings.intervalMaxSec}
              onChange={(e) => onUpdate({ intervalMaxSec: Number(e.target.value) })}
              aria-label="Durasi Maksimal Jarak Antar Terowongan"
              className="w-full studio-range"
            />
          </div>
          <div className="text-[8.5px] text-slate-400 font-mono-num">
            Estimasi bentang jelajah: ±{estMinDist}–{estMaxDist} m keliling peta
          </div>
        </div>
      ) : (
        <div className="space-y-0.5">
          <div className="flex justify-between text-[9.5px]">
            <span className="text-slate-400">Durasi Perjalanan</span>
            <span className="font-mono-num font-bold text-sky-300">{settings.intervalSec} dtk</span>
          </div>
          <input
            type="range"
            min={3}
            max={30}
            step={1}
            value={settings.intervalSec}
            onChange={(e) => onUpdate({ intervalSec: Number(e.target.value) })}
            aria-label="Durasi Jarak Antar Terowongan"
            className="w-full studio-range"
          />
          <div className="text-[8.5px] text-slate-400 font-mono-num">
            Estimasi bentang jelajah: ±{estFixedDist} m antar terowongan
          </div>
        </div>
      )}
    </div>
  );
}
