import { useRef } from 'react';
import type { BrandingSettings } from '../../sim/studioPro.ts';
import {
  NEON_BRAND_DOMAIN,
  NEON_COLOR_PRESETS,
  NEON_DEFAULT_DOMAIN_COLOR,
} from '../../engine/neonPlanks.ts';

export function BrandingTab({
  brandingSettings,
  onChangeBranding,
}: {
  brandingSettings: BrandingSettings;
  onChangeBranding: (next: BrandingSettings) => void;
}) {
  const logoInputRef = useRef<HTMLInputElement | null>(null);

  const handleLogoUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChangeBranding({ ...brandingSettings, logoDataUrl: reader.result, enabled: true });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Watermark &amp; Branding Otomatis
          </div>
          <button
            type="button"
            onClick={() =>
              onChangeBranding({ ...brandingSettings, enabled: !brandingSettings.enabled })
            }
            className={`px-3 py-1 rounded-md text-xs font-bold cursor-pointer ${
              brandingSettings.enabled
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-700 text-slate-200'
            }`}
          >
            {brandingSettings.enabled ? 'Aktif' : 'Nonaktif'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="text-xs space-y-1 block">
            <span className="text-slate-400">Nama Channel (Watermark &amp; Neon Plank Kanan)</span>
            <input
              type="text"
              value={brandingSettings.channelName}
              onChange={(e) =>
                onChangeBranding({ ...brandingSettings, channelName: e.target.value })
              }
              className="w-full px-2.5 py-1.5 rounded-md bg-slate-800 border border-slate-600 text-slate-100 text-xs"
            />
          </label>
          <label className="text-xs space-y-1 block">
            <span className="text-slate-400">Teks Plang Domain (Neon Plank Kiri)</span>
            <input
              type="text"
              value={brandingSettings.domainText ?? NEON_BRAND_DOMAIN}
              placeholder={NEON_BRAND_DOMAIN}
              maxLength={32}
              onChange={(e) =>
                onChangeBranding({ ...brandingSettings, domainText: e.target.value })
              }
              className="w-full px-2.5 py-1.5 rounded-md bg-slate-800 border border-cyan-500/40 text-cyan-100 text-xs focus:border-cyan-400 focus:outline-none"
            />
          </label>
          <label className="text-xs space-y-1 block">
            <span className="text-slate-400">Teks CTA Pojok Bawah</span>
            <input
              type="text"
              value={brandingSettings.ctaText}
              onChange={(e) =>
                onChangeBranding({ ...brandingSettings, ctaText: e.target.value })
              }
              className="w-full px-2.5 py-1.5 rounded-md bg-slate-800 border border-slate-600 text-slate-100 text-xs"
            />
          </label>
          <label className="text-xs space-y-1 block">
            <span className="text-slate-400">Warna Aksen</span>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={brandingSettings.accentColor}
                onChange={(e) =>
                  onChangeBranding({ ...brandingSettings, accentColor: e.target.value })
                }
                className="w-9 h-8 rounded border border-slate-600 bg-transparent cursor-pointer"
              />
              <span className="font-mono text-slate-300">{brandingSettings.accentColor}</span>
            </div>
          </label>
          <div className="text-xs space-y-1">
            <span className="text-slate-400 block">Logo Channel (PNG/JPG/SVG)</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="px-3 py-1.5 rounded-md bg-slate-800 border border-slate-600 hover:bg-slate-700 font-semibold cursor-pointer"
              >
                Upload Logo
              </button>
              {brandingSettings.logoDataUrl && (
                <img
                  src={brandingSettings.logoDataUrl}
                  alt="Logo preview"
                  className="w-8 h-8 rounded object-cover border border-slate-600"
                />
              )}
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleLogoUpload(f);
                  e.target.value = '';
                }}
              />
            </div>
          </div>
          <div className="text-xs space-y-1.5">
            <span className="text-slate-400 block">Warna Neon Plang Domain</span>
            <div className="flex items-center gap-2 flex-wrap">
              <input
                type="color"
                aria-label="Warna Neon Plang Domain"
                value={brandingSettings.domainGlowColor ?? NEON_DEFAULT_DOMAIN_COLOR}
                onChange={(e) =>
                  onChangeBranding({ ...brandingSettings, domainGlowColor: e.target.value })
                }
                className="w-9 h-8 rounded border border-slate-600 bg-transparent cursor-pointer"
              />
              {NEON_COLOR_PRESETS.map((preset) => {
                const active =
                  (brandingSettings.domainGlowColor ?? NEON_DEFAULT_DOMAIN_COLOR).toLowerCase() ===
                  preset.hex.toLowerCase();
                return (
                  <button
                    key={preset.hex}
                    type="button"
                    title={preset.label}
                    aria-label={`Warna Neon ${preset.label}`}
                    onClick={() =>
                      onChangeBranding({ ...brandingSettings, domainGlowColor: preset.hex })
                    }
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                      active ? 'scale-110 border-white' : 'border-slate-600 opacity-80 hover:opacity-100'
                    }`}
                    style={{
                      backgroundColor: preset.hex,
                      boxShadow: active ? `0 0 10px ${preset.hex}` : undefined,
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-3 pt-1">
          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={brandingSettings.showCta}
              onChange={(e) =>
                onChangeBranding({ ...brandingSettings, showCta: e.target.checked })
              }
            />
            <span>Tampilkan badge CTA di layar &amp; hasil rekaman video</span>
          </label>
          <label className="flex items-center gap-2 text-xs text-cyan-200 cursor-pointer">
            <input
              type="checkbox"
              checked={brandingSettings.neonGlowEnabled !== false}
              onChange={(e) =>
                onChangeBranding({ ...brandingSettings, neonGlowEnabled: e.target.checked })
              }
            />
            <span>Neon Plang Menyala (Efek Glow &amp; Cahaya)</span>
          </label>
        </div>
      </div>
    </div>
  );
}
