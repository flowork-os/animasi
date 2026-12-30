import type { SceneObject, SpellingSettings } from '../../sim/types.ts';
import { formatActorDisplayName } from '../../sim/actorModes.ts';

export function TourActorPicker({
  spelling,
  tourActors,
  onSpellingUpdate,
}: {
  spelling: SpellingSettings;
  tourActors: SceneObject[];
  onSpellingUpdate: (patch: Partial<SpellingSettings>) => void;
}) {
  const selectableVehicles = tourActors.filter((o) => o.interaction === 'vehicle');
  const selectableAircraft = tourActors.filter((o) => o.interaction === 'aircraft');
  const selectableCharacters = tourActors.filter((o) => o.interaction === 'character');
  if (
    selectableVehicles.length === 0 &&
    selectableAircraft.length === 0 &&
    selectableCharacters.length === 0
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
        onChange={(e) => onSpellingUpdate({ tourActorId: e.target.value || null })}
        aria-label="Pilih Objek Utama Mode Automatic"
        className="w-full px-2 py-1.5 rounded bg-slate-900 border border-amber-400/45 text-[10px] font-semibold text-slate-100 focus:outline-none focus:border-amber-300 cursor-pointer"
      >
        <option value="">Acak (Random)</option>
        {selectableVehicles.length > 0 && (
          <optgroup label="Kendaraan & Traktor">
            {selectableVehicles.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}{o.isParked ? ' (Parkir)' : ''}
              </option>
            ))}
          </optgroup>
        )}
        {selectableAircraft.length > 0 && (
          <optgroup label="Pesawat & Helikopter">
            {selectableAircraft.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}{o.isParked ? ' (Parkir)' : ''}
              </option>
            ))}
          </optgroup>
        )}
        {selectableCharacters.length > 0 && (
          <optgroup label="Karakter">
            {selectableCharacters.map((o) => (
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
