import type { SceneObject } from '../../sim/types.ts';
import { ALPHABET_LETTERS, normalizeShapeKind, SHAPE_DEFS } from '../../sim/pluggable.ts';
import { getNumberWordEn, getNumberWordId, normalizeNumberValue, NUMBER_VALUES } from '../../sim/edu.ts';

export function InspectorEduFields({
  obj,
  onChange,
}: {
  obj: SceneObject;
  onChange: (patch: Partial<SceneObject>) => void;
}) {
  if (obj.assetId === 'letter_block') {
    return (
      <div className="space-y-1">
        <label className="text-[10px] uppercase tracking-wider text-amber-300 font-semibold">
          Huruf Abjad (A–Z)
        </label>
        <select
          value={(obj.decalText || 'A').toUpperCase().match(/[A-Z]/)?.[0] ?? 'A'}
          onChange={(e) => {
            const ch = e.target.value;
            onChange({
              decalText: ch,
              name: `Huruf ${ch}`,
              eduColorName: `HURUF ${ch}`,
              eduLabelEn: `LETTER ${ch}`,
            });
          }}
          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-amber-500/40 text-xs font-bold text-slate-100 focus:outline-none focus:border-amber-400 cursor-pointer"
        >
          {ALPHABET_LETTERS.map((ch) => (
            <option key={ch} value={ch}>
              Huruf {ch}
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (obj.assetId === 'number_block') {
    return (
      <div className="space-y-1">
        <label className="text-[10px] uppercase tracking-wider text-sky-300 font-semibold">
          Angka Edukasi (1–20)
        </label>
        <select
          value={normalizeNumberValue(obj.decalText ?? obj.name)}
          onChange={(e) => {
            const n = normalizeNumberValue(e.target.value);
            onChange({
              decalText: String(n),
              name: `Number ${n}`,
              eduColorName: getNumberWordId(n).toUpperCase(),
              eduLabelEn: getNumberWordEn(n).toUpperCase(),
            });
          }}
          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-sky-500/40 text-xs font-bold text-slate-100 focus:outline-none focus:border-sky-400 cursor-pointer"
        >
          {NUMBER_VALUES.map((n) => (
            <option key={n} value={n}>
              {n} — {getNumberWordEn(n)} ({getNumberWordId(n)})
            </option>
          ))}
        </select>
      </div>
    );
  }

  if (obj.assetId === 'shape_block') {
    return (
      <div className="space-y-1">
        <label className="text-[10px] uppercase tracking-wider text-emerald-300 font-semibold">
          Bentuk 3D (Shape)
        </label>
        <select
          value={normalizeShapeKind(obj.decalText ?? obj.name)}
          onChange={(e) => {
            const def = SHAPE_DEFS.find((d) => d.id === e.target.value) ?? SHAPE_DEFS[0];
            onChange({
              decalText: def.id,
              name: def.labelEn,
              color: def.defaultColor,
              eduColorName: def.labelId.toUpperCase(),
              eduLabelEn: def.labelEn.toUpperCase(),
            });
          }}
          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-emerald-500/40 text-xs font-bold text-slate-100 focus:outline-none focus:border-emerald-400 cursor-pointer"
        >
          {SHAPE_DEFS.map((def) => (
            <option key={def.id} value={def.id}>
              {def.labelEn} ({def.labelId})
            </option>
          ))}
        </select>
      </div>
    );
  }

  return null;
}
