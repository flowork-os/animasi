import { Anchor } from 'lucide-react';
import type { SceneObject } from '../../sim/types.ts';
import { COLOR_SWATCHES } from '../../sim/catalog.ts';

export function InspectorTransformSection({
  obj,
  yawDeg,
  onChange,
  onSnapToGround,
}: {
  obj: SceneObject;
  yawDeg: number;
  onChange: (patch: Partial<SceneObject>) => void;
  onSnapToGround: () => void;
}) {
  return (
    <>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
            Posisi (m)
          </span>
          <button
            type="button"
            onClick={onSnapToGround}
            className="flex items-center gap-1 text-[10px] text-sky-400 hover:text-sky-300 cursor-pointer"
          >
            <Anchor className="w-3 h-3" /> Tempel tanah
          </button>
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {(['x', 'y', 'z'] as const).map((axis) => (
            <label key={axis} className="block">
              <span className="text-[10px] font-mono-num uppercase text-slate-400">{axis}</span>
              <input
                type="number"
                step={0.5}
                value={Number(obj.position[axis].toFixed(1))}
                onChange={(e) =>
                  onChange({
                    position: { ...obj.position, [axis]: Number(e.target.value) || 0 },
                  })
                }
                className="w-full px-1.5 py-1 rounded bg-slate-900 border border-slate-600/40 text-xs font-mono-num text-slate-100"
              />
            </label>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <label className="block text-[11px] text-slate-300">
          <div className="flex justify-between mb-1">
            <span>Putar (Yaw)</span>
            <span className="font-mono-num text-amber-300">{yawDeg}°</span>
          </div>
          <input
            type="range"
            min={-180}
            max={180}
            value={Math.round((obj.rotationY * 180) / Math.PI)}
            onChange={(e) => onChange({ rotationY: (Number(e.target.value) * Math.PI) / 180 })}
            className="w-full studio-range"
          />
        </label>

        <label className="block text-[11px] text-slate-300">
          <div className="flex justify-between mb-1">
            <span>Skala</span>
            <span className="font-mono-num text-amber-300">{Math.round(obj.scale * 100)}%</span>
          </div>
          <input
            type="range"
            min={0.2}
            max={5.0}
            step={0.05}
            value={obj.scale}
            onChange={(e) => onChange({ scale: Number(e.target.value) })}
            className="w-full studio-range"
          />
        </label>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
            Warna / Material
          </span>
          <input
            type="color"
            value={obj.color}
            onChange={(e) => onChange({ color: e.target.value })}
            aria-label="Pilih warna objek"
            className="w-6 h-5 rounded border border-slate-500 bg-transparent cursor-pointer"
          />
        </div>
        <div className="grid grid-cols-6 gap-1">
          {COLOR_SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => onChange({ color: hex })}
              title={hex}
              className={`h-5 rounded border cursor-pointer ${
                obj.color.toLowerCase() === hex.toLowerCase()
                  ? 'border-white scale-105'
                  : 'border-slate-600/50'
              }`}
              style={{ backgroundColor: hex }}
            />
          ))}
        </div>
      </div>

      {(obj.category === 'kendaraan' || obj.assetId === 'cargo_trailer') && (
        <div className="space-y-1">
          <label className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
            Tulisan Stiker 3D
          </label>
          <input
            type="text"
            maxLength={18}
            value={obj.decalText ?? ''}
            onChange={(e) => onChange({ decalText: e.target.value })}
            placeholder="Misal: EKSPEDISI"
            className="w-full px-2 py-1 rounded bg-slate-900 border border-slate-600/40 text-xs text-slate-100 placeholder:text-slate-500"
          />
        </div>
      )}
    </>
  );
}
