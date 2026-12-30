import { useRef } from 'react';
import { Download, RefreshCw, Upload } from 'lucide-react';
import {
  THEME_PACK_DEFS,
  type ThemePackDef,
  type ThemePackId,
} from '../../sim/studioPro.ts';
import type { RuntimePluginIndex, RuntimePluginEntry } from '../../sim/runtimePlugins.ts';

export function PluginsTab({
  onApplyThemePack,
  onExportThemePackZip,
  onImportThemePackZip,
  runtimePlugins,
  onRefreshRuntimePlugins,
  onLoadRuntimePlugin,
}: {
  onApplyThemePack: (pack: ThemePackDef) => void;
  onExportThemePackZip: (packId: ThemePackId) => void;
  onImportThemePackZip: (file: File) => void;
  runtimePlugins: RuntimePluginIndex;
  onRefreshRuntimePlugins: () => void;
  onLoadRuntimePlugin: (entry: RuntimePluginEntry) => void;
}) {
  const packInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
            Theme Pack Pluggable (.zip)
          </div>
          <button
            type="button"
            onClick={() => packInputRef.current?.click()}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-sky-500/20 border border-sky-400/40 text-sky-200 text-xs font-bold hover:bg-sky-500/30 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import Pack .zip</span>
          </button>
          <input
            ref={packInputRef}
            type="file"
            accept=".zip,application/zip"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportThemePackZip(f);
              e.target.value = '';
            }}
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {THEME_PACK_DEFS.map((pack) => (
            <div
              key={pack.id}
              className="p-3 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-2"
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-full shrink-0"
                  style={{ backgroundColor: pack.accent }}
                />
                <div className="text-xs font-bold text-slate-100">{pack.name}</div>
              </div>
              <div className="text-[11px] text-slate-400">{pack.subtitle}</div>
              <div className="flex items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => onApplyThemePack(pack)}
                  className="flex-1 px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold cursor-pointer"
                >
                  Terapkan
                </button>
                <button
                  type="button"
                  onClick={() => onExportThemePackZip(pack.id)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-semibold cursor-pointer"
                >
                  <Download className="w-3 h-3" />
                  <span>.zip</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="p-3.5 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Drop-In Plugin Runtime (<span className="normal-case font-mono">/plugins/index.json</span>)
            </div>
            <div className="text-[11px] text-slate-400">
              Taruh file <code>.glb/.zip</code> di <code>public/plugins/objects/</code> atau{' '}
              <code>.json</code> di <code>public/plugins/maps/</code>.
            </div>
          </div>
          <button
            type="button"
            onClick={onRefreshRuntimePlugins}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 border border-slate-600 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        {runtimePlugins.objects.length === 0 && runtimePlugins.maps.length === 0 ? (
          <div className="text-[11px] text-slate-400 p-3 rounded-md border border-dashed border-slate-700 text-center">
            Terdeteksi 0 plugin runtime eksternal (45 objek &amp; 8 peta bawaan sudah aktif).
          </div>
        ) : (
          <div className="space-y-1.5">
            {[...runtimePlugins.objects, ...runtimePlugins.maps].map((entry) => (
              <div
                key={`${entry.kind}:${entry.file}`}
                className="flex items-center justify-between px-3 py-2 rounded-md bg-slate-800/80 border border-slate-700/60 text-xs"
              >
                <div>
                  <span className="font-bold text-slate-100">{entry.file}</span>
                  <span className="ml-2 text-[10px] uppercase text-sky-300">{entry.kind}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onLoadRuntimePlugin(entry)}
                  className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                >
                  Muat
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
