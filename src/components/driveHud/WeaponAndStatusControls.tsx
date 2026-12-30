import { Crosshair, Droplets, RotateCcw, Wrench } from 'lucide-react';
import type { HudTelemetry, SceneObject } from '../../sim/types.ts';
import { getAllWeaponChoices, getWeaponForAsset, getWeaponForObject } from '../../sim/weapons.ts';

export function WeaponAndStatusControls({
  telemetry,
  objects,
  primaryVeh,
  battleActive,
  onFireWeapon,
  onChangeWeapon,
  onToggleBattle,
  onResetDestructibles,
  onRepairVehicle,
}: {
  telemetry: HudTelemetry;
  objects: SceneObject[];
  primaryVeh?: SceneObject;
  battleActive: boolean;
  onFireWeapon?: () => void;
  onChangeWeapon?: (weaponId: string) => void;
  onToggleBattle?: () => void;
  onResetDestructibles: () => void;
  onRepairVehicle: () => void;
}) {
  const matchedObj =
    objects.find(
      (o) => o.name === telemetry.activeObjectName && o.assetId === telemetry.activeAssetId,
    ) ?? primaryVeh;
  const liveWeapon = matchedObj ? getWeaponForObject(matchedObj) : null;
  const displayWeaponName = liveWeapon?.weaponName ?? telemetry.activeWeaponName;
  const displayWeaponColor = liveWeapon?.color ?? telemetry.activeWeaponColor ?? '#f59e0b';
  const displayAssetId = matchedObj?.assetId ?? telemetry.activeAssetId;

  return (
    <>
      {onFireWeapon && displayWeaponName && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onFireWeapon}
            title={`Tembak ${displayWeaponName} (${telemetry.activeWeaponKey ?? 'E'})`}
            className="relative overflow-hidden flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-bold text-slate-950 cursor-pointer border border-white/25 transition-transform active:scale-95"
            style={{
              backgroundColor: displayWeaponColor,
              opacity: (telemetry.activeWeaponReadyPct ?? 100) >= 99 ? 1 : 0.65,
            }}
          >
            <span
              className="absolute inset-y-0 left-0 bg-black/25 pointer-events-none transition-all duration-75"
              style={{ width: `${Math.max(0, 100 - (telemetry.activeWeaponReadyPct ?? 100))}%` }}
            />
            <Crosshair className="w-3.5 h-3.5 relative z-10" />
            <span className="relative z-10">[{telemetry.activeWeaponKey ?? 'E'}] {displayWeaponName}</span>
          </button>
          {onChangeWeapon && displayAssetId && (
            <select
              value={matchedObj?.weaponOverride || 'default'}
              onChange={(e) => onChangeWeapon(e.target.value)}
              aria-label="Ganti Senjata"
              title="Pilih jenis senjata untuk karakter ini"
              className="px-1.5 py-1 rounded bg-slate-900 border border-amber-400/40 text-[10px] font-semibold text-amber-100 cursor-pointer focus:outline-none focus:border-amber-400"
            >
              <option value="default">
                Bawaan ({getWeaponForAsset(displayAssetId).weaponName})
              </option>
              {getAllWeaponChoices().map((w) => (
                <option key={w.weaponId} value={w.weaponId}>
                  {w.weaponName}
                </option>
              ))}
            </select>
          )}
        </div>
      )}
      {onToggleBattle && Boolean(telemetry.activeAssetId) && (
        <button
          type="button"
          onClick={onToggleBattle}
          title="Mode Tempur (Kendaraan, Roblox & Ninja saling serang)"
          className={`px-2 py-1 rounded text-[11px] font-bold cursor-pointer border transition-colors ${
            battleActive
              ? 'bg-red-500 text-white border-red-300'
              : 'bg-rose-500/20 text-rose-200 border-rose-400/40 hover:bg-rose-500/35'
          }`}
        >
          {battleActive ? 'Stop Tempur' : 'Mode Tempur'}
        </button>
      )}
      {telemetry.brokenCount > 0 && (
        <button
          type="button"
          onClick={onResetDestructibles}
          title="Kembalikan Objek Hancur"
          className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-semibold text-rose-300 hover:bg-slate-700/60 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>{telemetry.brokenCount}/{telemetry.destructibleTotal}</span>
        </button>
      )}
      {telemetry.damagePct > 0 && (
        <button
          type="button"
          onClick={onRepairVehicle}
          title="Perbaiki Mobil Penyok (R)"
          className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold bg-rose-500/20 text-rose-200 hover:bg-rose-500/35 cursor-pointer"
        >
          <Wrench className="w-3.5 h-3.5" />
          <span>{telemetry.damagePct}% · R</span>
        </button>
      )}
      {(telemetry.dirtPct ?? 0) > 0 && (
        <div
          title="Tingkat lumpur — lewati Mesin Cuci Mobil untuk membersihkan"
          className="flex items-center gap-1 px-2 py-1 rounded text-[11px] font-bold bg-amber-900/55 text-amber-200 border border-amber-500/35"
        >
          <Droplets className="w-3.5 h-3.5 text-amber-300" />
          <span>Kotor {telemetry.dirtPct}%</span>
        </div>
      )}
    </>
  );
}
