import { useRef, useState } from 'react';
import { Camera, Check, Copy, ImagePlus, Music2, Radio, Sparkles, Trash2, X } from 'lucide-react';
import type { EduLanguage, KidsPresetId, LiveStudioSettings } from '../sim/types.ts';
import { KIDS_LIVE_PRESETS } from '../sim/kidsPresets.ts';
import { LiveAutomationPanel } from './liveStudio/LiveAutomationPanel.tsx';
export { LiveOverlays } from './liveStudio/LiveOverlays.tsx';

interface LiveStudioModalProps {
  settings: LiveStudioSettings;
  onUpdate: (patch: Partial<LiveStudioSettings>) => void;
  onLoadKidsPreset: (id: KidsPresetId) => void;
  onStartLiveMode: () => void;
  onCaptureThumbnail1080: () => void;
  onOpenAudio: () => void;
  onClose: () => void;
}

export function LiveStudioModal({
  settings,
  onUpdate,
  onLoadKidsPreset,
  onStartLiveMode,
  onCaptureThumbnail1080,
  onOpenAudio,
  onClose,
}: LiveStudioModalProps) {
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const [copiedRemote, setCopiedRemote] = useState(false);

  const handleCopyRemoteUrl = () => {
    const base = window.location.href.split('#')[0];
    const url = `${base}#operator`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedRemote(true);
    window.setTimeout(() => setCopiedRemote(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/72 p-4 pointer-events-auto">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto studio-scroll rounded-xl bg-[#0d131d] border border-slate-500/40 shadow-2xl p-4 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
          <div className="flex items-center gap-2">
            <Radio className="w-4 h-4 text-rose-400" />
            <h2 className="text-sm font-bold text-slate-100">Studio Live YouTube Kids (OBS Clean Feed)</h2>
          </div>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <div className="text-[11px] uppercase tracking-wider font-semibold text-amber-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Preset Konten Anak (1 Klik Langsung Jalan)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {KIDS_LIVE_PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onLoadKidsPreset(p.id)}
                className="text-left p-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-600/40 hover:border-amber-400/60 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: p.accent }} />
                  <span className="text-xs font-bold text-slate-100">{p.title}</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{p.subtitle}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-700/60">
          <LiveAutomationPanel settings={settings} onUpdate={onUpdate} />

          <div className="space-y-2 p-2.5 rounded-lg bg-slate-900/70 border border-slate-700/50">
            <div className="text-[11px] font-bold text-slate-200">Tampilan &amp; Edukasi Anak</div>
            <label className="block text-[11px] text-slate-300 space-y-1">
              <span>Rasio Siaran OBS</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(['16:9', '9:16'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => onUpdate({ aspect: r })}
                    className={`py-1 rounded border text-xs font-mono-num font-bold cursor-pointer ${
                      settings.aspect === r ? 'bg-amber-500/20 border-amber-400 text-amber-200' : 'bg-slate-800 border-slate-600 text-slate-300'
                    }`}
                  >
                    {r} {r === '16:9' ? '(YouTube)' : '(Shorts)'}
                  </button>
                ))}
              </div>
            </label>
            <label className="block text-[11px] text-slate-300 space-y-1">
              <span>Kartu Edukasi (Nama &amp; Warna)</span>
              <select
                value={settings.eduLanguage}
                onChange={(e) => onUpdate({ eduLanguage: e.target.value as EduLanguage })}
                className="w-full px-2 py-1.5 rounded bg-slate-800 border border-slate-600/50 text-xs text-slate-200"
              >
                <option value="off">Mati</option>
                <option value="id">Bahasa Indonesia</option>
                <option value="en">English</option>
                <option value="bilingual">Bilingual (ID / EN)</option>
              </select>
            </label>
            <label className="block text-[11px] text-slate-300 space-y-1">
              <span>Tema Visual Ceria</span>
              <select
                value={settings.visualTheme}
                onChange={(e) => onUpdate({ visualTheme: e.target.value as LiveStudioSettings['visualTheme'] })}
                className="w-full px-2 py-1.5 rounded bg-slate-800 border border-slate-600/50 text-xs text-slate-200"
              >
                <option value="default">Standar Natural</option>
                <option value="sunny">Sunny Cartoon (Cerah Kontras)</option>
                <option value="pastel">Pastel Morning (Lembut)</option>
                <option value="golden">Golden Playground (Hangat)</option>
              </select>
            </label>
            <label className="block text-[11px] text-slate-300 space-y-1">
              <span>Judul Acara / Banner (Opsional)</span>
              <input
                type="text"
                value={settings.showTitleBanner}
                onChange={(e) => onUpdate({ showTitleBanner: e.target.value })}
                placeholder="Misal: Belajar Warna & Kendaraan"
                className="w-full px-2 py-1 rounded bg-slate-800 border border-slate-600/50 text-xs text-slate-100"
              />
            </label>
            <label className="block text-[11px] text-slate-300 space-y-1">
              <span>Watermark Channel (Opsional)</span>
              <input
                type="text"
                value={settings.brandWatermark}
                onChange={(e) => onUpdate({ brandWatermark: e.target.value })}
                placeholder="Misal: @ChannelAnakCeria"
                className="w-full px-2 py-1 rounded bg-slate-800 border border-slate-600/50 text-xs text-slate-100"
              />
            </label>
            <div className="space-y-1 pt-1">
              <div className="text-[11px] text-slate-300">Logo PNG Transparan (Brand Kit)</div>
              <input
                ref={logoInputRef}
                type="file"
                accept="image/png,image/webp,image/svg+xml"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file || file.size > 1_500_000) return;
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') onUpdate({ brandLogoDataUrl: reader.result });
                  };
                  reader.readAsDataURL(file);
                }}
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="flex-1 flex items-center justify-center gap-1.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/50 text-[11px] font-semibold text-slate-200 cursor-pointer"
                >
                  <ImagePlus className="w-3.5 h-3.5 text-emerald-400" />
                  {settings.brandLogoDataUrl ? 'Ganti Logo PNG' : 'Upload Logo PNG'}
                </button>
                {typeof settings.brandLogoDataUrl === 'string' && settings.brandLogoDataUrl && (
                  <>
                    <img src={settings.brandLogoDataUrl} alt="Logo Channel" className="w-8 h-8 rounded object-contain bg-slate-950 border border-slate-600/60" />
                    <button
                      type="button"
                      onClick={() => onUpdate({ brandLogoDataUrl: undefined })}
                      title="Hapus Logo"
                      className="p-1.5 rounded bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-700/60">
          <div className="flex items-center gap-2">
            <button type="button" onClick={onCaptureThumbnail1080} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/50 text-xs font-semibold text-slate-200 cursor-pointer">
              <Camera className="w-3.5 h-3.5 text-sky-400" /> Thumbnail 1080p
            </button>
            <button type="button" onClick={onOpenAudio} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/50 text-xs font-semibold text-slate-200 cursor-pointer">
              <Music2 className="w-3.5 h-3.5 text-amber-400" /> Atur Musik
            </button>
            <button type="button" onClick={handleCopyRemoteUrl} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/50 text-xs font-semibold text-slate-200 cursor-pointer">
              {copiedRemote ? (
                <><Check className="w-3.5 h-3.5 text-emerald-400" /> Link Disalin!</>
              ) : (
                <><Copy className="w-3.5 h-3.5 text-violet-400" /> Remote #operator</>
              )}
            </button>
          </div>
          <button type="button" onClick={onStartLiveMode} className="flex items-center gap-2 px-5 py-2 rounded-lg bg-rose-500 hover:bg-rose-400 text-xs font-extrabold text-white cursor-pointer">
            <Radio className="w-4 h-4" /> Mulai Mode Live (L)
          </button>
        </div>

        <p className="text-[11px] text-slate-400">
          Pintasan saat live: <kbd className="px-1 rounded bg-slate-800 text-amber-300">L</kbd> keluar/masuk Mode Live ·{' '}
          <kbd className="px-1 rounded bg-slate-800 text-amber-300">1–4</kbd> ganti Preset Anak ·{' '}
          <kbd className="px-1 rounded bg-slate-800 text-amber-300">O</kbd> buka pengaturan operator.
        </p>
      </div>
    </div>
  );
}
