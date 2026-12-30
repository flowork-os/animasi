import { Route, Star } from 'lucide-react';
import type { SceneObject } from '../../sim/types.ts';
import { getAllWeaponChoices, getWeaponForAsset } from '../../sim/weapons.ts';

export function InspectorTrackSection({
  obj,
  onChange,
  onSetMainVehicle,
  onSetSecondaryVehicle,
  onStartDrawTrack,
  onClearTrack,
}: {
  obj: SceneObject;
  onChange: (patch: Partial<SceneObject>) => void;
  onSetMainVehicle: () => void;
  onSetSecondaryVehicle: () => void;
  onStartDrawTrack: () => void;
  onClearTrack: () => void;
}) {
  return (
    <div className="pt-2 border-t border-slate-600/30 space-y-1.5">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
        <span>Lintasan RUN ({obj.waypoints.length})</span>
        {obj.waypoints.length > 0 && (
          <button
            type="button"
            onClick={onClearTrack}
            className="text-red-400 hover:underline cursor-pointer"
          >
            Bersihkan
          </button>
        )}
      </div>
      {obj.interaction === 'character' ? (
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onSetMainVehicle}
            className={`flex items-center justify-center gap-1 py-1.5 rounded text-[11px] font-bold cursor-pointer border transition-colors ${
              obj.isMainVehicle
                ? 'bg-emerald-500/25 border-emerald-400 text-emerald-200'
                : 'bg-slate-800 hover:bg-emerald-500/15 border-slate-600/40 text-slate-200'
            }`}
          >
            <Star className="w-3 h-3" /> {obj.isMainVehicle ? 'Utama Aktif' : 'Objek Utama'}
          </button>
          <button
            type="button"
            onClick={onSetSecondaryVehicle}
            className={`flex items-center justify-center gap-1 py-1.5 rounded text-[11px] font-bold cursor-pointer border transition-colors ${
              obj.isSecondaryVehicle
                ? 'bg-sky-500/25 border-sky-400 text-sky-200'
                : 'bg-slate-800 hover:bg-sky-500/15 border-slate-600/40 text-slate-200'
            }`}
          >
            <Star className="w-3 h-3" /> {obj.isSecondaryVehicle ? 'Ke-2 Aktif' : 'Objek Ke-2'}
          </button>
        </div>
      ) : (
        <div className="rounded bg-slate-900/75 border border-slate-700/60 px-2 py-1.5 text-[10px] text-slate-300 leading-snug">
          Kendaraan dapat dinaiki karakter dengan <span className="font-bold text-emerald-300">[F]</span> (tetap bisa dipakai di Eja Kata, Auto A–Z &amp; Shape Tour).
        </div>
      )}
      <button
        type="button"
        onClick={onStartDrawTrack}
        className="w-full flex items-center justify-center gap-1 py-1.5 rounded bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/40 text-[11px] font-semibold text-sky-200 cursor-pointer"
      >
        <Route className="w-3 h-3" /> Gambar Lintasan
      </button>

      <div className="pt-1 space-y-1">
        <label className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold block">
          Jenis Senjata
        </label>
        <select
          value={obj.weaponOverride || 'default'}
          onChange={(e) => onChange({ weaponOverride: e.target.value })}
          aria-label="Jenis Senjata Objek"
          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-amber-500/40 text-xs text-slate-100 focus:outline-none focus:border-amber-400 cursor-pointer"
        >
          <option value="default">
            Bawaan ({getWeaponForAsset(obj.assetId).weaponName})
          </option>
          {getAllWeaponChoices().map((w) => (
            <option key={w.weaponId} value={w.weaponId}>
              {w.weaponName}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
