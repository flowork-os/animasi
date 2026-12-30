import { useState } from 'react';
import {
  Car,
  Check,
  MapPin,
  Palette,
  Play,
  Plus,
  RotateCcw,
  Shuffle,
  Square,
  Timer,
  Trash2,
  Volume2,
} from 'lucide-react';
import { ASSET_CATALOG } from '../sim/catalog.ts';
import {
  COLOR_TUNNEL_QUICK_PRESETS,
  DEFAULT_COLOR_TUNNEL_SETTINGS,
  getAllColorOptions,
  normalizeHexColor,
  type ColorTunnelOption,
  type ColorTunnelSettings,
  type ColorTunnelVoiceLang,
} from '../sim/colorTunnel.ts';

interface ColorTunnelPanelProps {
  settings: ColorTunnelSettings;
  isRunning: boolean;
  onUpdate: (patch: Partial<ColorTunnelSettings>) => void;
  onStart: () => void;
  onStop: () => void;
}

const VEHICLE_OPTIONS = ASSET_CATALOG.filter((item) => item.interaction === 'vehicle');

export function ColorTunnelControls({
  settings,
  isRunning,
  onUpdate,
  onStart,
  onStop,
}: ColorTunnelPanelProps) {
  const [customHex, setCustomHex] = useState('#14b8a6');
  const [customNameEn, setCustomNameEn] = useState('');
  const [customNameId, setCustomNameId] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(true);

  const allColors = getAllColorOptions(settings.customColors);

  const estMinDist = Math.round(settings.intervalMinSec * settings.speed);
  const estMaxDist = Math.round(settings.intervalMaxSec * settings.speed);
  const estFixedDist = Math.round(settings.intervalSec * settings.speed);

  const toggleColor = (id: string) => {
    const exists = settings.selectedColorIds.includes(id);
    if (exists) {
      if (settings.selectedColorIds.length <= 1) return;
      onUpdate({
        selectedColorIds: settings.selectedColorIds.filter((c) => c !== id),
      });
    } else {
      onUpdate({
        selectedColorIds: [...settings.selectedColorIds, id],
      });
    }
  };

  const applyPreset = (colorIds: string[]) => {
    onUpdate({ selectedColorIds: [...colorIds] });
  };

  const handleAddCustomColor = () => {
    const cleanEn = customNameEn.trim();
    const cleanId = customNameId.trim();
    if (!cleanEn && !cleanId) return;
    const hex = normalizeHexColor(customHex);
    const id = `custom_${Date.now().toString(36)}`;
    const newOpt: ColorTunnelOption = {
      id,
      hex,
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
    <div className="space-y-2.5">
      {/* Vehicle Type Picker */}
      <div className="space-y-1">
        <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-amber-300">
          <Car className="w-3 h-3" />
          <span>Jenis Kendaraan</span>
        </div>
        <select
          aria-label="Pilih Jenis Kendaraan Belajar Warna"
          value={settings.vehicleAssetId}
          onChange={(e) => onUpdate({ vehicleAssetId: e.target.value })}
          className="w-full px-2 py-1.5 rounded bg-slate-900 border border-amber-400/45 text-[10.5px] font-semibold text-slate-100 focus:outline-none focus:border-amber-300 cursor-pointer"
        >
          {VEHICLE_OPTIONS.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </div>

      {/* Placement Mode: Spread Random Across Map vs Single Wash Booth */}
      <div className="space-y-1 rounded-lg bg-slate-950/65 border border-emerald-500/30 p-2">
        <div className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-emerald-300">
          <MapPin className="w-3 h-3" />
          <span>Sebaran Terowongan di Peta</span>
        </div>
        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            aria-pressed={settings.layoutMode === 'spread'}
            onClick={() => onUpdate({ layoutMode: 'spread' })}
            className={`py-1.5 px-1.5 rounded text-[9.5px] font-bold border cursor-pointer transition-colors ${
              settings.layoutMode === 'spread'
                ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                : 'bg-slate-900 text-slate-300 border-slate-700/60 hover:bg-slate-800'
            }`}
          >
            Sebar Acak Luas
          </button>
          <button
            type="button"
            aria-pressed={settings.layoutMode === 'single'}
            onClick={() => onUpdate({ layoutMode: 'single' })}
            className={`py-1.5 px-1.5 rounded text-[9.5px] font-bold border cursor-pointer transition-colors ${
              settings.layoutMode === 'single'
                ? 'bg-emerald-500 text-slate-950 border-emerald-200'
                : 'bg-slate-900 text-slate-300 border-slate-700/60 hover:bg-slate-800'
            }`}
          >
            1 Pencucian (Keliling)
          </button>
        </div>
      </div>

      {/* Color Swatch Picker */}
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

        {/* Quick Preset Chips */}
        <div className="grid grid-cols-4 gap-1">
          {COLOR_TUNNEL_QUICK_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.colorIds)}
              className="py-1 px-1 rounded bg-slate-900 hover:bg-slate-800 border border-slate-700/60 text-[8.5px] font-bold text-slate-200 cursor-pointer transition-colors"
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Swatch Grid */}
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
                    {selected && (
                      settings.order === 'sequential'
                        ? <span className="font-mono-num text-[7.5px] px-1 rounded bg-black/35 text-white">{orderIdx + 1}</span>
                        : <Check className="w-2.5 h-2.5 drop-shadow" />
                    )}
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

        {/* Custom Color Adder */}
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

      {/* Jarak Waktu Antar Terowongan (Detik & Acak) */}
      <div className="space-y-2 rounded-lg bg-slate-950/65 border border-sky-500/35 p-2">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1 text-[9px] font-bold uppercase tracking-wider text-sky-300">
            <Timer className="w-3 h-3" />
            <span>Jarak Antar Terowongan</span>
          </span>
          <label className="flex items-center gap-1 text-[9px] font-bold text-amber-300 cursor-pointer">
            <input
              type="checkbox"
              checked={settings.randomInterval}
              onChange={(e) => onUpdate({ randomInterval: e.target.checked })}
              aria-label="Acak Durasi Jarak Antar Terowongan"
              className="accent-amber-400 cursor-pointer"
            />
            <Shuffle className="w-2.5 h-2.5" />
            <span>Acak</span>
          </label>
        </div>

        {settings.randomInterval ? (
          <div className="space-y-1.5">
            <div className="space-y-0.5">
              <div className="flex justify-between text-[9.5px]">
                <span className="text-slate-400">Minimal Jalan</span>
                <span className="font-mono-num font-bold text-sky-300">{settings.intervalMinSec} dtk</span>
              </div>
              <input
                type="range"
                min={3}
                max={25}
                step={1}
                value={settings.intervalMinSec}
                onChange={(e) => {
                  const min = Number(e.target.value);
                  onUpdate({
                    intervalMinSec: min,
                    intervalMaxSec: Math.max(min + 2, settings.intervalMaxSec),
                  });
                }}
                aria-label="Durasi Minimal Jarak Antar Terowongan"
                className="w-full studio-range"
              />
            </div>
            <div className="space-y-0.5">
              <div className="flex justify-between text-[9.5px]">
                <span className="text-slate-400">Maksimal Jalan</span>
                <span className="font-mono-num font-bold text-amber-300">{settings.intervalMaxSec} dtk</span>
              </div>
              <input
                type="range"
                min={Math.max(4, settings.intervalMinSec + 1)}
                max={35}
                step={1}
                value={settings.intervalMaxSec}
                onChange={(e) => onUpdate({ intervalMaxSec: Number(e.target.value) })}
                aria-label="Durasi Maksimal Jarak Antar Terowongan"
                className="w-full studio-range"
              />
            </div>
            <div className="text-[8.5px] text-slate-400 font-mono-num">
              Estimasi bentang jelajah: ±{estMinDist}–{estMaxDist} m keliling peta
            </div>
          </div>
        ) : (
          <div className="space-y-0.5">
            <div className="flex justify-between text-[9.5px]">
              <span className="text-slate-400">Durasi Perjalanan</span>
              <span className="font-mono-num font-bold text-sky-300">{settings.intervalSec} dtk</span>
            </div>
            <input
              type="range"
              min={3}
              max={30}
              step={1}
              value={settings.intervalSec}
              onChange={(e) => onUpdate({ intervalSec: Number(e.target.value) })}
              aria-label="Durasi Jarak Antar Terowongan"
              className="w-full studio-range"
            />
            <div className="text-[8.5px] text-slate-400 font-mono-num">
              Estimasi bentang jelajah: ±{estFixedDist} m antar terowongan
            </div>
          </div>
        )}
      </div>

      {/* Detailed Process, Zoom & TTS Settings */}
      <div className="rounded-lg bg-slate-950/65 border border-slate-700/50 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAdvanced((v) => !v)}
          aria-expanded={showAdvanced}
          className="w-full flex items-center justify-between px-2 py-1.5 text-[9.5px] font-bold uppercase tracking-wider text-sky-300 hover:bg-slate-900/60 cursor-pointer"
        >
          <span className="flex items-center gap-1">
            <Volume2 className="w-3 h-3" />
            <span>Pengaturan Cuci, Zoom &amp; TTS</span>
          </span>
          <span className="text-slate-400">{showAdvanced ? 'Tutup' : 'Buka'}</span>
        </button>

        {showAdvanced && (
          <div className="px-2 pb-2 pt-1 space-y-2 border-t border-slate-800/80">
            {/* TTS Language */}
            <div className="space-y-1">
              <div className="text-[9px] text-slate-400 font-semibold">Bahasa Suara (TTS)</div>
              <div className="grid grid-cols-3 gap-1">
                {([
                  { id: 'en', label: 'EN' },
                  { id: 'id', label: 'ID' },
                  { id: 'both', label: 'EN + ID' },
                ] as Array<{ id: ColorTunnelVoiceLang; label: string }>).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={settings.voiceLang === opt.id}
                    onClick={() => onUpdate({ voiceLang: opt.id })}
                    className={`py-1 rounded text-[9.5px] font-bold border cursor-pointer transition-colors ${
                      settings.voiceLang === opt.id
                        ? 'bg-sky-500 text-slate-950 border-sky-300'
                        : 'bg-slate-900 text-slate-300 border-slate-700/60 hover:bg-slate-800'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Phrase Style + Color Order */}
            <div className="grid grid-cols-2 gap-1.5">
              <div className="space-y-1">
                <div className="text-[9px] text-slate-400 font-semibold">Gaya Ucapan</div>
                <div className="grid grid-cols-2 gap-0.5">
                  <button
                    type="button"
                    aria-pressed={settings.phraseStyle === 'color'}
                    onClick={() => onUpdate({ phraseStyle: 'color' })}
                    className={`py-1 rounded text-[8.5px] font-bold border cursor-pointer ${
                      settings.phraseStyle === 'color'
                        ? 'bg-amber-400 text-slate-950 border-amber-200'
                        : 'bg-slate-900 text-slate-300 border-slate-700/60'
                    }`}
                  >
                    Warna
                  </button>
                  <button
                    type="button"
                    aria-pressed={settings.phraseStyle === 'color_vehicle'}
                    onClick={() => onUpdate({ phraseStyle: 'color_vehicle' })}
                    className={`py-1 rounded text-[8.5px] font-bold border cursor-pointer ${
                      settings.phraseStyle === 'color_vehicle'
                        ? 'bg-amber-400 text-slate-950 border-amber-200'
                        : 'bg-slate-900 text-slate-300 border-slate-700/60'
                    }`}
                  >
                    + Mobil
                  </button>
                </div>
              </div>
              <div className="space-y-1">
                <div className="text-[9px] text-slate-400 font-semibold">Urutan</div>
                <div className="grid grid-cols-2 gap-0.5">
                  <button
                    type="button"
                    aria-pressed={settings.order === 'sequential'}
                    onClick={() => onUpdate({ order: 'sequential' })}
                    className={`py-1 rounded text-[8.5px] font-bold border cursor-pointer ${
                      settings.order === 'sequential'
                        ? 'bg-fuchsia-500 text-white border-fuchsia-300'
                        : 'bg-slate-900 text-slate-300 border-slate-700/60'
                    }`}
                  >
                    Urut
                  </button>
                  <button
                    type="button"
                    aria-pressed={settings.order === 'random'}
                    onClick={() => onUpdate({ order: 'random' })}
                    className={`py-1 rounded text-[8.5px] font-bold border cursor-pointer flex items-center justify-center gap-0.5 ${
                      settings.order === 'random'
                        ? 'bg-fuchsia-500 text-white border-fuchsia-300'
                        : 'bg-slate-900 text-slate-300 border-slate-700/60'
                    }`}
                  >
                    <Shuffle className="w-2.5 h-2.5" />
                    <span>Acak</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Process, Zoom, Speed & Spray Sliders */}
            <div className="space-y-1">
              <div className="flex justify-between text-[9.5px]">
                <span className="text-slate-400">Durasi Proses Cuci/Cat</span>
                <span className="font-mono-num font-bold text-pink-300">{settings.washDurationSec.toFixed(1)} dtk</span>
              </div>
              <input
                type="range"
                min={1.2}
                max={4.5}
                step={0.1}
                value={settings.washDurationSec}
                onChange={(e) => onUpdate({ washDurationSec: Number(e.target.value) })}
                aria-label="Durasi Proses Cuci dan Cat"
                className="w-full studio-range"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[9.5px]">
                <span className="text-slate-400">Durasi Zoom &amp; Sebut Warna</span>
                <span className="font-mono-num font-bold text-amber-300">{settings.zoomDurationSec.toFixed(1)} dtk</span>
              </div>
              <input
                type="range"
                min={1.5}
                max={4.5}
                step={0.1}
                value={settings.zoomDurationSec}
                onChange={(e) => onUpdate({ zoomDurationSec: Number(e.target.value) })}
                aria-label="Durasi Zoom Keluar Terowongan"
                className="w-full studio-range"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[9.5px]">
                <span className="text-slate-400">Kecepatan Jalan-Jalan</span>
                <span className="font-mono-num font-bold text-emerald-300">{Math.round(settings.speed * 3.6)} km/j</span>
              </div>
              <input
                type="range"
                min={5}
                max={24}
                step={1}
                value={settings.speed}
                onChange={(e) => onUpdate({ speed: Number(e.target.value) })}
                aria-label="Kecepatan Kendaraan"
                className="w-full studio-range"
              />
            </div>

            <div className="space-y-1">
              <div className="flex justify-between text-[9.5px]">
                <span className="text-slate-400">Intensitas Semprot Cat</span>
                <span className="font-mono-num font-bold text-pink-300">{settings.sprayIntensity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={settings.sprayIntensity}
                onChange={(e) => onUpdate({ sprayIntensity: Number(e.target.value) })}
                aria-label="Intensitas Semprot Cat"
                className="w-full studio-range"
              />
            </div>

            {/* Checkboxes */}
            <div className="space-y-1 pt-0.5">
              <label className="flex items-center justify-between text-[10px] text-slate-300 cursor-pointer">
                <span>Masuk Lagi Terus (Loop)</span>
                <input
                  type="checkbox"
                  checked={settings.loop}
                  onChange={(e) => onUpdate({ loop: e.target.checked })}
                  className="accent-emerald-500 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between text-[10px] text-slate-300 cursor-pointer">
                <span>Bersihkan Rintangan Jalur</span>
                <input
                  type="checkbox"
                  checked={settings.cleanCorridor}
                  onChange={(e) => onUpdate({ cleanCorridor: e.target.checked })}
                  className="accent-sky-500 cursor-pointer"
                />
              </label>
              <label className="flex items-center justify-between text-[10px] text-slate-300 cursor-pointer">
                <span>Selalu Pakai Suara TTS Browser</span>
                <input
                  type="checkbox"
                  checked={settings.preferTts}
                  onChange={(e) => onUpdate({ preferTts: e.target.checked })}
                  className="accent-pink-500 cursor-pointer"
                />
              </label>
            </div>
          </div>
        )}
      </div>

      {/* Primary Start / Stop CTA pinned at the very bottom */}
      <button
        type="button"
        onClick={isRunning ? onStop : onStart}
        aria-label={isRunning ? 'Stop Belajar Warna' : 'Mulai Belajar Warna'}
        className={`w-full flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-extrabold cursor-pointer transition-colors shadow-lg ${
          isRunning
            ? 'bg-rose-500 hover:bg-rose-400 text-white border border-rose-300'
            : 'bg-gradient-to-r from-pink-500 via-amber-400 to-sky-400 hover:brightness-110 text-slate-950 border border-white/40'
        }`}
      >
        {isRunning ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
        <span>{isRunning ? 'Stop Pencucian Warna' : 'Mulai Belajar Warna'}</span>
      </button>
    </div>
  );
}
