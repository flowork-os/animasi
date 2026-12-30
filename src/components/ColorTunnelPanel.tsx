import { Car, MapPin, Play, Square } from 'lucide-react';
import { ASSET_CATALOG } from '../sim/catalog.ts';
import type { ColorTunnelSettings } from '../sim/colorTunnel.ts';
import { ColorPickerSection } from './colorTunnel/ColorPickerSection.tsx';
import { TunnelIntervalSection } from './colorTunnel/TunnelIntervalSection.tsx';
import { TunnelAdvancedSection } from './colorTunnel/TunnelAdvancedSection.tsx';

interface ColorTunnelPanelProps {
  settings: ColorTunnelSettings;
  isRunning: boolean;
  onUpdate: (patch: Partial<ColorTunnelSettings>) => void;
  onStart: () => void;
  onStop: () => void;
}

const VEHICLE_OPTIONS = ASSET_CATALOG.filter((item) => item.interaction === 'vehicle');

export function ColorTunnelControls({
  settings,
  isRunning,
  onUpdate,
  onStart,
  onStop,
}: ColorTunnelPanelProps) {
  return (
    <div className="space-y-2.5">
      <div className="space-y-1">
        <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-amber-300">
          <Car className="w-3 h-3" />
          <span>Jenis Kendaraan</span>
        </div>
        <select
          aria-label="Pilih Jenis Kendaraan Belajar Warna"
          value={settings.vehicleAssetId}
          onChange={(e) => onUpdate({ vehicleAssetId: e.target.value })}
          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-amber-400/45 text-[10.5px] font-semibold text-slate-100 focus:outline-none focus:border-amber-300 cursor-pointer"
        >
          {VEHICLE_OPTIONS.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1 rounded-lg bg-slate-950/65 border border-emerald-500/30 p-2">
        <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
          <MapPin className="w-3 h-3" />
          <span>Sebaran Terowongan di Peta</span>
        </div>
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            aria-pressed={settings.layoutMode === 'spread'}
            onClick={() => onUpdate({ layoutMode: 'spread' })}
            className={`py-1.5 px-1.5 rounded text-[9.5px] font-bold border cursor-pointer transition-colors ${
              settings.layoutMode === 'spread'
                ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                : 'bg-slate-900 text-slate-300 border-slate-700/60 hover:bg-slate-800'
            }`}
          >
            Sebar Acak Luas
          </button>
          <button
            type="button"
            aria-pressed={settings.layoutMode === 'single'}
            onClick={() => onUpdate({ layoutMode: 'single' })}
            className={`py-1.5 px-1.5 rounded text-[9.5px] font-bold border cursor-pointer transition-colors ${
              settings.layoutMode === 'single'
                ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                : 'bg-slate-900 text-slate-300 border-slate-700/60 hover:bg-slate-800'
            }`}
          >
            1 Pencucian (Keliling)
          </button>
        </div>
      </div>

      <ColorPickerSection settings={settings} onUpdate={onUpdate} />
      <TunnelIntervalSection settings={settings} onUpdate={onUpdate} />
      <TunnelAdvancedSection settings={settings} onUpdate={onUpdate} />

      <button
        type="button"
        onClick={isRunning ? onStop : onStart}
        aria-label={isRunning ? 'Stop Belajar Warna' : 'Mulai Belajar Warna'}
        className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors shadow-lg ${
          isRunning
            ? 'bg-rose-500 hover:bg-rose-400 text-white border border-rose-300'
            : 'bg-gradient-to-r from-pink-500 via-amber-400 to-sky-400 hover:brightness-110 text-slate-950 border border-white/40'
        }`}
      >
        {isRunning ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
        <span>{isRunning ? 'Stop Pencucian Warna' : 'Mulai Belajar Warna'}</span>
      </button>
    </div>
  );
}
