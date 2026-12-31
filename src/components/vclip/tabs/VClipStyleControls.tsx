import type {
  VClipCharacterStyle,
  VClipHatId,
  VClipOutfitId,
  VClipPropId,
  VClipShoeId,
} from '../../../sim/vclip/index.ts';
import {
  VCLIP_HATS_PLUGINS,
  VCLIP_OUTFITS_PLUGINS,
  VCLIP_PROPS_PLUGINS,
  VCLIP_SHOES_PLUGINS,
} from '../../../vclip/registry.generated.ts';

interface Props {
  label: string;
  style: VClipCharacterStyle;
  onChange: (next: VClipCharacterStyle) => void;
}

const SWATCHES = ['#1e293b', '#c9a68b', '#9e3f4e', '#3b5998', '#3f6212', '#e5e7eb'];

function ColorPickerRow({ label, value, onPick }: { label: string; value: string; onPick: (hex: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-2 text-[11px] text-slate-300">
      <span className="truncate">{label}</span>
      <span className="flex items-center gap-1">
        {SWATCHES.slice(0, 4).map((hex) => (
          <button
            key={hex}
            type="button"
            aria-label={`${label} ${hex}`}
            onClick={() => onPick(hex)}
            className={`w-4 h-4 rounded-full border cursor-pointer ${
              value.toLowerCase() === hex ? 'border-amber-400 scale-110' : 'border-white/25'
            }`}
            style={{ backgroundColor: hex }}
          />
        ))}
        <input
          type="color"
          aria-label={`Pilih warna ${label}`}
          value={value}
          onChange={(e) => onPick(e.target.value)}
          className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
        />
      </span>
    </label>
  );
}

export function VClipStyleControls({ label, style, onChange }: Props) {
  const upd = (patch: Partial<VClipCharacterStyle>) => onChange({ ...style, ...patch });
  return (
    <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 space-y-2">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">{label}</div>

      <div className="grid grid-cols-2 gap-1.5">
        <select
          aria-label={`Model baju ${label}`}
          value={style.outfitId ?? 'coat'}
          onChange={(e) => upd({ outfitId: e.target.value as VClipOutfitId })}
          className="px-2 py-1 rounded bg-[#181e2a] border border-white/15 text-[11px] text-slate-100"
        >
          {VCLIP_OUTFITS_PLUGINS.map((o) => <option key={o.id} value={o.id}>Baju: {o.label}</option>)}
        </select>

        <select
          aria-label={`Model topi ${label}`}
          value={style.hatId ?? 'none'}
          onChange={(e) => upd({ hatId: e.target.value as VClipHatId })}
          className="px-2 py-1 rounded bg-[#181e2a] border border-white/15 text-[11px] text-slate-100"
        >
          {VCLIP_HATS_PLUGINS.map((h) => <option key={h.id} value={h.id}>Topi: {h.label}</option>)}
        </select>

        <select
          aria-label={`Model sepatu ${label}`}
          value={style.shoeId ?? 'sneakers'}
          onChange={(e) => upd({ shoeId: e.target.value as VClipShoeId })}
          className="px-2 py-1 rounded bg-[#181e2a] border border-white/15 text-[11px] text-slate-100"
        >
          {VCLIP_SHOES_PLUGINS.map((s) => <option key={s.id} value={s.id}>Sepatu: {s.label}</option>)}
        </select>

        <select
          aria-label={`Aksesori ${label}`}
          value={style.propId ?? 'none'}
          onChange={(e) => upd({ propId: e.target.value as VClipPropId })}
          className="px-2 py-1 rounded bg-[#181e2a] border border-white/15 text-[11px] text-slate-100"
        >
          {VCLIP_PROPS_PLUGINS.map((pr) => <option key={pr.id} value={pr.id}>Prop: {pr.label}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-x-4 gap-y-1.5 pt-0.5">
        <ColorPickerRow label="Baju" value={style.outfitColor} onPick={(hex) => upd({ outfitColor: hex })} />
        <ColorPickerRow label="Aksen" value={style.accentColor} onPick={(hex) => upd({ accentColor: hex })} />
        <ColorPickerRow label="Topi" value={style.hatColor ?? '#1e293b'} onPick={(hex) => upd({ hatColor: hex })} />
        <ColorPickerRow label="Sepatu" value={style.shoeColor ?? '#1e2430'} onPick={(hex) => upd({ shoeColor: hex })} />
        <ColorPickerRow label="Rambut" value={style.hairColor} onPick={(hex) => upd({ hairColor: hex })} />
        {style.propId && style.propId !== 'none' && (
          <ColorPickerRow label="Prop" value={style.propColor ?? '#cbd5e1'} onPick={(hex) => upd({ propColor: hex })} />
        )}
      </div>
    </div>
  );
}
