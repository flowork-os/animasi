import { useState } from 'react';
import { Check, Palette, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  COLOR_TUNNEL_QUICK_PRESETS,
  DEFAULT_COLOR_TUNNEL_SETTINGS,
  getAllColorOptions,
  normalizeHexColor,
  type ColorTunnelOption,
  type ColorTunnelSettings,
} from '../../sim/colorTunnel.ts';

export function ColorPickerSection({
  settings,
  onUpdate,
}: {
  settings: ColorTunnelSettings;
  onUpdate: (patch: Partial<ColorTunnelSettings>) => void;
}) {
  const [customHex, setCustomHex] = useState('#14b8a6');
  const [customNameEn, setCustomNameEn] = useState('');
  const [customNameId, setCustomNameId] = useState('');
  const allColors = getAllColorOptions(settings.customColors);

  const toggleColor = (id: string) => {
    const exists = settings.selectedColorIds.includes(id);
    if (exists) {
      if (settings.selectedColorIds.length <= 1) return;
      onUpdate({ selectedColorIds: settings.selectedColorIds.filter((c) => c !== id) });
    } else {
      onUpdate({ selectedColorIds: [...settings.selectedColorIds, id] });
    }
  };

  const handleAddCustomColor = () => {
    const cleanEn = customNameEn.trim();
    const cleanId = customNameId.trim();
    if (!cleanEn && !cleanId) return;
    const id = `custom_${Date.now().toString(36)}`;
    const newOpt: ColorTunnelOption = {
      id,
      hex: normalizeHexColor(customHex),
      nameEn: cleanEn || cleanId,
      nameId: cleanId || cleanEn,
      isCustom: true,
    };
    onUpdate({
      customColors: [...settings.customColors, newOpt],
      selectedColorIds: [...settings.selectedColorIds, id],
    });
    setCustomNameEn('');
    setCustomNameId('');
  };

  const handleRemoveCustomColor = (id: string) => {
    const nextCustom = settings.customColors.filter((c) => c.id !== id);
    const nextSelected = settings.selectedColorIds.filter((c) => c !== id);
    onUpdate({
      customColors: nextCustom,
      selectedColorIds:
        nextSelected.length > 0
          ? nextSelected
          : [...DEFAULT_COLOR_TUNNEL_SETTINGS.selectedColorIds.slice(0, 4)],
    });
  };

  return (
    <div className="space-y-1.5 rounded-lg bg-slate-950/65 border border-pink-500/30 p-2">
      <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-pink-300">
        <span className="flex items-center gap-1">
          <Palette className="w-3 h-3" />
          <span>Urutan Warna Cat ({settings.selectedColorIds.length})</span>
        </span>
        <button
          type="button"
          onClick={() => onUpdate({ ...DEFAULT_COLOR_TUNNEL_SETTINGS, active: settings.active })}
          title="Reset pengaturan warna ke default"
          aria-label="Reset pengaturan warna"
          className="flex items-center gap-0.5 text-[8.5px] text-slate-400 hover:text-slate-200 cursor-pointer normal-case"
        >
          <RotateCcw className="w-2.5 h-2.5" />
          <span>Reset</span>
        </button>
      </div>

      <div className="grid grid-cols-4 gap-1">
        {COLOR_TUNNEL_QUICK_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onUpdate({ selectedColorIds: [...preset.colorIds] })}
            className="py-1 px-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700/60 text-[8.5px] font-bold text-slate-200 cursor-pointer transition-colors"
          >
            {preset.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-4 gap-1">
        {allColors.map((opt) => {
          const orderIdx = settings.selectedColorIds.indexOf(opt.id);
          const selected = orderIdx >= 0;
          const isLight = opt.id === 'white' || opt.id === 'yellow' || opt.id === 'lime';
          return (
            <div key={opt.id} className="relative group">
              <button
                type="button"
                onClick={() => toggleColor(opt.id)}
                aria-pressed={selected}
                aria-label={`${opt.nameEn} (${opt.nameId})`}
                title={`${opt.nameEn} / ${opt.nameId}`}
                className={`w-full flex flex-col items-center justify-center py-1 px-1 rounded-md border text-[8.5px] font-extrabold cursor-pointer transition-all ${
                  selected
                    ? 'border-white ring-1 ring-amber-300/80 scale-[1.02]'
                    : 'border-slate-700/70 opacity-45 hover:opacity-80'
                }`}
                style={{
                  backgroundColor: opt.hex,
                  color: isLight ? '#0f172a' : '#ffffff',
                }}
              >
                <span className="flex items-center gap-0.5 leading-none">
                  {selected &&
                    (settings.order === 'sequential' ? (
                      <span className="font-mono-num text-[7.5px] px-1 rounded bg-black/35 text-white">
                        {orderIdx + 1}
                      </span>
                    ) : (
                      <Check className="w-2.5 h-2.5 drop-shadow" />
                    ))}
                </span>
                <span className="mt-0.5 truncate max-w-full drop-shadow-[0_1px_1px_rgba(0,0,0,0.55)]">
                  {settings.voiceLang === 'id' ? opt.nameId : opt.nameEn}
                </span>
              </button>
              {opt.isCustom && (
                <button
                  type="button"
                  onClick={() => handleRemoveCustomColor(opt.id)}
                  aria-label={`Hapus warna kustom ${opt.nameEn}`}
                  title={`Hapus ${opt.nameEn}`}
                  className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                >
                  <Trash2 className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="pt-1 border-t border-slate-800 space-y-1">
        <div className="text-[8.5px] font-bold uppercase tracking-wider text-slate-400">
          Tambah Warna Kustom
        </div>
        <div className="flex items-center gap-1">
          <input
            type="color"
            value={customHex}
            onChange={(e) => setCustomHex(e.target.value)}
            aria-label="Pilih Kode Warna Kustom"
            className="w-7 h-7 rounded bg-transparent border border-slate-600 cursor-pointer shrink-0"
          />
          <input
            type="text"
            value={customNameEn}
            onChange={(e) => setCustomNameEn(e.target.value)}
            placeholder="EN (Teal)"
            aria-label="Nama Warna Bahasa Inggris"
            className="flex-1 min-w-0 px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-[9.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-pink-400"
          />
          <input
            type="text"
            value={customNameId}
            onChange={(e) => setCustomNameId(e.target.value)}
            placeholder="ID (Toska)"
            aria-label="Nama Warna Bahasa Indonesia"
            className="flex-1 min-w-0 px-1.5 py-1 rounded bg-slate-900 border border-slate-700 text-[9.5px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-pink-400"
          />
          <button
            type="button"
            onClick={handleAddCustomColor}
            disabled={!customNameEn.trim() && !customNameId.trim()}
            aria-label="Tambah Warna Kustom"
            title="Tambah ke daftar warna"
            className="shrink-0 w-7 h-7 rounded bg-pink-500 hover:bg-pink-400 disabled:opacity-35 text-white flex items-center justify-center cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
