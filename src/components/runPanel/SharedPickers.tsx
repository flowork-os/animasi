import { Crosshair, Map as MapIcon, UserRound } from 'lucide-react';
import type { MapPresetId, RunSettings, SceneObject } from '../../sim/types.ts';
import { ASSET_CATALOG, MAP_PRESETS } from '../../sim/catalog.ts';
import { formatActorDisplayName } from '../../sim/actorModes.ts';
import { getAllWeaponChoices, getWeaponForAsset } from '../../sim/weapons.ts';

export function TrafficToggle({
  autoTraffic,
  onUpdate,
}: {
  autoTraffic?: boolean;
  onUpdate: (patch: Partial<RunSettings>) => void;
}) {
  const active = autoTraffic ?? true;
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px] text-amber-200">
        <span>Mobil Lain</span>
        <span className="font-semibold text-[10px]">{active ? 'Aktif Jalan' : 'Berhenti'}</span>
      </div>
      <div className="grid grid-cols-2 gap-1">
        <button
          type="button"
          onClick={() => onUpdate({ autoTraffic: true })}
          aria-pressed={active}
          className={`py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
            active
              ? 'bg-emerald-500 text-slate-950'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600/40'
          }`}
        >
          Jalan
        </button>
        <button
          type="button"
          onClick={() => onUpdate({ autoTraffic: false })}
          aria-pressed={!active}
          className={`py-1 rounded text-[11px] font-bold cursor-pointer transition-colors ${
            !active
              ? 'bg-rose-500 text-white'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600/40'
          }`}
        >
          Berhenti
        </button>
      </div>
    </div>
  );
}

export function WeaponPicker({
  targetAssetId,
  targetWeaponOverride,
  onChangeTargetWeapon,
}: {
  targetAssetId?: string | null;
  targetWeaponOverride?: string | null;
  onChangeTargetWeapon?: (weaponId: string) => void;
}) {
  if (!targetAssetId || !onChangeTargetWeapon) return null;
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-300">
        <Crosshair className="w-3 h-3" />
        <span>Senjata Utama</span>
      </div>
      <select
        value={targetWeaponOverride || 'default'}
        onChange={(e) => onChangeTargetWeapon(e.target.value)}
        aria-label="Pilih Jenis Senjata Utama"
        className="w-full px-2 py-1 rounded bg-slate-900 border border-amber-500/40 text-[11px] font-semibold text-slate-100 focus:outline-none focus:border-amber-400 cursor-pointer"
      >
        <option value="default">Bawaan ({getWeaponForAsset(targetAssetId).name})</option>
        {getAllWeaponChoices().map((w) => (
          <option key={w.weaponId} value={w.weaponId}>
            {w.name}
          </option>
        ))}
      </select>
    </div>
  );
}

export function MapPicker({
  currentMapPresetId,
  mapSelection = 'random',
  onSelectMap,
  onLoadPreset,
}: {
  currentMapPresetId?: MapPresetId;
  mapSelection?: 'random' | MapPresetId;
  onSelectMap?: (choice: 'random' | MapPresetId) => void;
  onLoadPreset?: (id: MapPresetId) => void;
}) {
  if (!onSelectMap && !onLoadPreset) return null;
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-sky-300">
        <MapIcon className="w-3 h-3" />
        <span>Peta</span>
        {mapSelection === 'random' && currentMapPresetId && (
          <span className="ml-auto text-[8.5px] font-medium normal-case text-slate-400 truncate max-w-[140px]">
            ({MAP_PRESETS.find((p) => p.id === currentMapPresetId)?.name ?? currentMapPresetId})
          </span>
        )}
      </div>
      <select
        value={mapSelection === 'random' ? 'random' : (currentMapPresetId ?? mapSelection)}
        onChange={(e) => {
          const val = e.target.value;
          if (!val) return;
          if (onSelectMap) {
            onSelectMap(val === 'random' ? 'random' : (val as MapPresetId));
          } else if (val !== 'random') {
            onLoadPreset?.(val as MapPresetId);
          }
        }}
        aria-label="Pilih Peta"
        className="w-full px-2 py-1.5 rounded bg-slate-900 border border-sky-400/45 text-[10.5px] font-semibold text-slate-100 focus:outline-none focus:border-sky-300 cursor-pointer"
      >
        <option value="random">Acak (Random)</option>
        {MAP_PRESETS.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name}
          </option>
        ))}
      </select>
    </div>
  );
}

export function BattleHeroPicker({
  tourActors,
  battleHeroId,
  battleHeroSelection = 'random',
  onSelectBattleHero,
  onSpawnBattleHero,
  onResetBattleHeroRandom,
}: {
  tourActors?: SceneObject[];
  battleHeroId?: string | null;
  battleHeroSelection?: 'random' | string;
  onSelectBattleHero?: (id: string) => void;
  onSpawnBattleHero?: (assetId: string) => void;
  onResetBattleHeroRandom?: () => void;
}) {
  if (!onSelectBattleHero && !onSpawnBattleHero) return null;
  const sceneChars = (tourActors ?? []).filter((o) => o.interaction === 'character');
  const catalogChars = ASSET_CATALOG.filter((item) => item.category === 'karakter');
  const currentVal =
    battleHeroSelection === 'random'
      ? 'random'
      : battleHeroId && sceneChars.some((o) => o.id === battleHeroId)
        ? battleHeroId
        : 'random';
  const activeHeroObj = battleHeroId ? sceneChars.find((o) => o.id === battleHeroId) : null;

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
        <UserRound className="w-3 h-3" />
        <span>Pilih Karakter Utama</span>
        {currentVal === 'random' && activeHeroObj && (
          <span className="ml-auto text-[8.5px] font-medium normal-case text-slate-400 truncate max-w-[110px]">
            ({formatActorDisplayName(activeHeroObj)})
          </span>
        )}
      </div>
      <select
        value={currentVal}
        onChange={(e) => {
          const val = e.target.value;
          if (!val || val === 'random') {
            onResetBattleHeroRandom?.();
            return;
          }
          if (val.startsWith('spawn:')) {
            onSpawnBattleHero?.(val.slice('spawn:'.length));
          } else {
            onSelectBattleHero?.(val);
          }
        }}
        aria-label="Pilih Karakter Utama Mode Tempur"
        className="w-full px-2 py-1.5 rounded bg-slate-900 border border-emerald-400/45 text-[10.5px] font-semibold text-slate-100 focus:outline-none focus:border-emerald-300 cursor-pointer"
      >
        <option value="random">Acak (Random)</option>
        {catalogChars.length > 0 && onSpawnBattleHero && (
          <optgroup label="Tambah Karakter Baru">
            {catalogChars.map((item) => (
              <option key={`spawn-${item.id}`} value={`spawn:${item.id}`}>
                + {item.name}
              </option>
            ))}
          </optgroup>
        )}
        {sceneChars.length > 0 && onSelectBattleHero && (
          <optgroup label="Karakter di Peta">
            {sceneChars.map((o) => (
              <option key={o.id} value={o.id}>
                {formatActorDisplayName(o)}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </div>
  );
}

export { TourActorPicker } from './TourActorPicker.tsx';
