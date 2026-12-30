import { X } from 'lucide-react';
import type { VisualSettings } from '../../sim/types.ts';

interface VisualStudioPanelProps {
  visual: VisualSettings;
  onUpdate: (patch: Partial<VisualSettings>) => void;
  onResetCamera: () => void;
  onClose: () => void;
}

const SLIDERS: [keyof VisualSettings, string, number, number, number][] = [
  ['exposure', 'Eksposur', 0.6, 1.8, 0.02],
  ['contrast', 'Kontras', 0.8, 1.4, 0.02],
  ['saturation', 'Saturasi', 0.6, 1.5, 0.02],
  ['sunAzimuth', 'Arah Matahari (°)', 0, 360, 2],
  ['sunElevation', 'Tinggi Matahari (°)', 10, 85, 1],
  ['sunIntensity', 'Intensitas Cahaya', 0.2, 3.0, 0.05],
  ['shadowSoftness', 'Kehalusan Bayangan', 1, 6, 0.5],
  ['fogDistance', 'Jarak Kabut (m)', 80, 800, 10],
];

export function VisualStudioPanel({
  visual,
  onUpdate,
  onResetCamera,
  onClose,
}: VisualStudioPanelProps) {
  return (
    <div className="fixed top-16 left-[272px] max-w-[calc(100vw-290px)] z-35 w-72 rounded-xl bg-[#0d131c]/95 border border-slate-500/35 shadow-2xl p-3 space-y-2.5 pointer-events-auto">
      <div className="flex items-center justify-between border-b border-slate-700/60 pb-1.5">
        <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">Visual Studio</span>
        <button type="button" onClick={onClose} className="p-0.5 text-slate-400 hover:text-white cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>
      {SLIDERS.map(([key, label, min, max, step]) => (
        <label key={key} className="block text-[11px] text-slate-300">
          <div className="flex justify-between mb-0.5">
            <span>{label}</span>
            <span className="font-mono-num text-amber-300">{String(visual[key])}</span>
          </div>
          <input
            type="range"
            min={min}
            max={max}
            step={step}
            value={visual[key] as number}
            onChange={(e) => onUpdate({ [key]: Number(e.target.value) })}
            className="w-full studio-range"
          />
        </label>
      ))}
      <label className="flex items-center justify-between text-[11px] text-slate-300 pt-1 cursor-pointer">
        <span>Efek Tilt-Shift (Miniatur)</span>
        <input
          type="checkbox"
          checked={visual.tiltShift}
          onChange={(e) => onUpdate({ tiltShift: e.target.checked })}
          className="accent-amber-500 cursor-pointer"
        />
      </label>
      <button
        type="button"
        onClick={onResetCamera}
        className="w-full py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
      >
        Reset Posisi Kamera
      </button>
    </div>
  );
}
