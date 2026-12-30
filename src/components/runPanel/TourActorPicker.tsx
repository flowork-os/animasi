import type { SceneObject, SpellingSettings } from '../../sim/types.ts';
import { ASSET_CATALOG } from '../../sim/catalog.ts';
import { formatActorDisplayName } from '../../sim/actorModes.ts';

export function TourActorPicker({
  spelling,
  tourActors,
  onSpellingUpdate,
  onSpawnTourActor,
}: {
  spelling: SpellingSettings;
  tourActors: SceneObject[];
  onSpellingUpdate: (patch: Partial<SpellingSettings>) => void;
  onSpawnTourActor?: (assetId: string) => void;
}) {
  const selectableVehicles = tourActors.filter((o) => o.interaction === 'vehicle');
  const selectableAircraft = tourActors.filter((o) => o.interaction === 'aircraft');
  const selectableCharacters = tourActors.filter((o) => o.interaction === 'character');
  const catalogActors = onSpawnTourActor
    ? ASSET_CATALOG.filter(
        (item) =>
          item.interaction === 'vehicle' ||
          item.interaction === 'aircraft' ||
          item.interaction === 'character',
      )
    : [];
  const catalogVehicles = catalogActors.filter((item) => item.interaction === 'vehicle');
  const catalogAircraft = catalogActors.filter((item) => item.interaction === 'aircraft');
  const catalogCharacters = catalogActors.filter((item) => item.interaction === 'character');

  if (
    selectableVehicles.length === 0 &&
    selectableAircraft.length === 0 &&
    selectableCharacters.length === 0 &&
    catalogActors.length === 0
  ) {
    return null;
  }
  const hasCurrentActor = Boolean(
    spelling.tourActorId && tourActors.some((o) => o.id === spelling.tourActorId),
  );
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[9px]">
        <span className="font-bold uppercase tracking-wider text-amber-300">
          Objek Utama (Mobil / Karakter)
        </span>
      </div>
      <select
        value={hasCurrentActor ? (spelling.tourActorId ?? '') : ''}
        onChange={(e) => {
          const val = e.target.value;
          if (val.startsWith('spawn:')) {
            onSpawnTourActor?.(val.slice('spawn:'.length));
            return;
          }
          onSpellingUpdate({ tourActorId: val || null });
        }}
        aria-label="Pilih Objek Utama Mode Automatic"
        className="w-full px-2 py-1.5 rounded bg-slate-900 border border-amber-400/45 text-[10px] font-semibold text-slate-100 focus:outline-none focus:border-amber-300 cursor-pointer"
      >
        <option value="">Acak (Random)</option>
        {selectableVehicles.length > 0 && (
          <optgroup label="Kendaraan & Traktor (di Peta)">
            {selectableVehicles.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}{o.isParked ? ' (Parkir)' : ''}
              </option>
            ))}
          </optgroup>
        )}
        {selectableAircraft.length > 0 && (
          <optgroup label="Pesawat & Helikopter (di Peta)">
            {selectableAircraft.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}{o.isParked ? ' (Parkir)' : ''}
              </option>
            ))}
          </optgroup>
        )}
        {selectableCharacters.length > 0 && (
          <optgroup label="Karakter (di Peta)">
            {selectableCharacters.map((o) => (
              <option key={o.id} value={o.id}>
                {formatActorDisplayName(o)}
              </option>
            ))}
          </optgroup>
        )}
        {catalogVehicles.length > 0 && (
          <optgroup label="Tambah Kendaraan Baru">
            {catalogVehicles.map((item) => (
              <option key={`spawn-${item.id}`} value={`spawn:${item.id}`}>
                + {item.name}
              </option>
            ))}
          </optgroup>
        )}
        {catalogAircraft.length > 0 && (
          <optgroup label="Tambah Pesawat Baru">
            {catalogAircraft.map((item) => (
              <option key={`spawn-${item.id}`} value={`spawn:${item.id}`}>
                + {item.name}
              </option>
            ))}
          </optgroup>
        )}
        {catalogCharacters.length > 0 && (
          <optgroup label="Tambah Karakter Baru">
            {catalogCharacters.map((item) => (
              <option key={`spawn-${item.id}`} value={`spawn:${item.id}`}>
                + {item.name}
              </option>
            ))}
          </optgroup>
        )}
      </select>
    </div>
  );
}
