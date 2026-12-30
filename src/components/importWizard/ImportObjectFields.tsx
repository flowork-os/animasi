import type { EngineSoundClass, InteractionMode, ObjectCategory } from '../../sim/types.ts';
import { COLOR_SWATCHES } from '../../sim/catalog.ts';

export function ImportObjectFields(props: {
  category: ObjectCategory;
  interaction: InteractionMode;
  forwardYawDeg: number;
  targetSize: number;
  maxSpeed: number;
  soundClass: EngineSoundClass;
  eduColorName: string;
  color: string;
  onCategoryChange: (cat: ObjectCategory) => void;
  onInteractionChange: (mode: InteractionMode) => void;
  onForwardYawChange: (deg: number) => void;
  onTargetSizeChange: (size: number) => void;
  onMaxSpeedChange: (speed: number) => void;
  onSoundClassChange: (cls: EngineSoundClass) => void;
  onEduColorNameChange: (name: string) => void;
  onColorChange: (hex: string) => void;
}) {
  return (
    <>
      <div className="grid grid-cols-2 gap-2.5">
        <label className="block text-[11px] text-slate-300 space-y-1">
          <span>Kategori Library</span>
          <select
            value={props.category}
            onChange={(e) => props.onCategoryChange(e.target.value as ObjectCategory)}
            className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs text-slate-100"
          >
            <option value="kendaraan">Kendaraan</option>
            <option value="pesawat">Pesawat</option>
            <option value="tractor">Traktor</option>
            <option value="karakter">Karakter / Stickman</option>
            <option value="animal">Hewan</option>
            <option value="dekorasi">Dekorasi / Props</option>
          </select>
        </label>
        <label className="block text-[11px] text-slate-300 space-y-1">
          <span>Perilaku (Behavior)</span>
          <select
            value={props.interaction}
            onChange={(e) => props.onInteractionChange(e.target.value as InteractionMode)}
            className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs text-slate-100"
          >
            <option value="vehicle">Kendaraan (Dapat Dikemudi)</option>
            <option value="aircraft">Pesawat (Terbang)</option>
            <option value="character">Karakter / Stickman</option>
            <option value="animal">Hewan (Animasi Jalan)</option>
            <option value="trailer">Trailer Gandeng</option>
            <option value="dynamic">Bola / Dinamis</option>
            <option value="destructible">Peti / Dapat Dihancurkan</option>
            <option value="surface">Permukaan / Ramp</option>
            <option value="static">Statis / Bangunan</option>
          </select>
        </label>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <label className="block text-[11px] text-slate-300 space-y-1">
          <span>Arah Depan</span>
          <select
            value={props.forwardYawDeg}
            onChange={(e) => props.onForwardYawChange(Number(e.target.value))}
            className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs text-slate-100 font-mono-num"
          >
            <option value={0}>0°</option>
            <option value={90}>90°</option>
            <option value={180}>180°</option>
            <option value={270}>270°</option>
          </select>
        </label>
        <label className="block text-[11px] text-slate-300 space-y-1">
          <span>Ukuran (m)</span>
          <input
            type="number"
            step={0.5}
            min={0.8}
            max={40}
            value={props.targetSize}
            onChange={(e) => props.onTargetSizeChange(Math.max(0.5, Number(e.target.value) || 6))}
            className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs font-mono-num text-slate-100"
          />
        </label>
        <label className="block text-[11px] text-slate-300 space-y-1">
          <span>Kecepatan</span>
          <input
            type="number"
            min={2}
            max={80}
            value={props.maxSpeed}
            onChange={(e) => props.onMaxSpeedChange(Math.max(2, Number(e.target.value) || 12))}
            className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs font-mono-num text-slate-100"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <label className="block text-[11px] text-slate-300 space-y-1">
          <span>Suara Mesin / Efek</span>
          <select
            value={props.soundClass}
            onChange={(e) => props.onSoundClassChange(e.target.value as EngineSoundClass)}
            className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs text-slate-100"
          >
            <option value="truck">Truk / Bus</option>
            <option value="sedan">Sedan / Sport</option>
            <option value="tractor">Traktor</option>
            <option value="aircraft">Pesawat</option>
            <option value="heli">Helikopter</option>
          </select>
        </label>
        <label className="block text-[11px] text-slate-300 space-y-1">
          <span>Nama Warna Edukasi</span>
          <input
            type="text"
            value={props.eduColorName}
            onChange={(e) => props.onEduColorNameChange(e.target.value)}
            placeholder="Otomatis dari warna"
            className="w-full px-2 py-1.5 rounded-lg bg-slate-900 border border-slate-600/50 text-xs text-slate-100"
          />
        </label>
      </div>

      <div className="space-y-1">
        <span className="text-[11px] text-slate-300">Warna Utama (untuk Kartu Edukasi)</span>
        <div className="flex flex-wrap items-center gap-1.5">
          {COLOR_SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => props.onColorChange(hex)}
              className={`w-6 h-6 rounded border cursor-pointer ${
                props.color.toLowerCase() === hex.toLowerCase() ? 'border-white scale-110' : 'border-slate-600'
              }`}
              style={{ backgroundColor: hex }}
            />
          ))}
          <input
            type="color"
            value={props.color}
            onChange={(e) => props.onColorChange(e.target.value)}
            className="w-7 h-6 rounded border border-slate-500 bg-transparent cursor-pointer"
          />
        </div>
      </div>
    </>
  );
}
