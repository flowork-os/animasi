import { RefreshCw } from 'lucide-react';
import type { AudioSettings } from '../../sim/types.ts';

export type SfxTestKind =
  | 'shot'
  | 'explosion'
  | 'crash'
  | 'scream'
  | 'groan'
  | 'rage'
  | 'yelp'
  | 'cheer'
  | 'letter';

const SFX_BUTTONS: readonly (readonly [SfxTestKind, string])[] = [
  ['shot', 'Tembak'],
  ['explosion', 'Ledakan'],
  ['crash', 'Tabrak'],
  ['scream', 'Jerit'],
  ['groan', 'Mengeluh'],
  ['rage', 'Marah'],
  ['yelp', 'Kaget'],
  ['cheer', 'Sorak'],
  ['letter', 'Huruf'],
];

export function AudioSfxAndMixer({
  settings,
  onUpdate,
  onTestSfx,
  sfxStats,
  onRescanSfx,
  rescanningSfx = false,
}: {
  settings: AudioSettings;
  onUpdate: (patch: Partial<AudioSettings>) => void;
  onTestSfx?: (kind: SfxTestKind) => void;
  sfxStats?: { totalFiles: number; folderCount: number };
  onRescanSfx?: () => void;
  rescanningSfx?: boolean;
}) {
  return (
    <>
      <div className="rounded-lg bg-slate-900/75 border border-amber-500/30 p-2 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
            Mixer Rekaman (Short &amp; YT)
          </span>
          <span className="text-[9px] text-emerald-300 font-semibold">Masuk Record</span>
        </div>
        {(
          [
            ['musicVolume', 'Volume Musik'],
            ['masterVolume', 'Volume Game (Total)'],
          ] as [keyof AudioSettings, string][]
        ).map(([k, label]) => (
          <label key={k} className="block text-[11px] text-slate-200">
            <div className="flex justify-between">
              <span className="font-semibold">{label}</span>
              <span className="font-mono-num text-amber-300 font-bold">
                {Math.round((settings[k] as number) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings[k] as number}
              onChange={(e) => onUpdate({ [k]: Number(e.target.value) })}
              className="w-full studio-range"
            />
          </label>
        ))}
        <p className="text-[9.5px] leading-snug text-slate-400">
          Atur persen Musik &amp; Game secara terpisah — keduanya direkam bersamaan ke file video (MP4/WebM).
        </p>
      </div>

      {onTestSfx && (
        <div className="rounded-lg bg-slate-900/75 border border-rose-500/30 p-2 space-y-1.5">
          <div className="flex items-center justify-between gap-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-rose-300">
              Suara Folder SFX (Random)
            </span>
            <span className="text-[9px] text-emerald-300 font-semibold">Auto Rekam</span>
          </div>
          <div className="flex items-center justify-between gap-1.5">
            <span className="text-[9.5px] font-mono-num text-slate-300">
              {sfxStats
                ? `${sfxStats.totalFiles} file · ${sfxStats.folderCount} folder aktif`
                : 'Auto-deteksi public/sfx/'}
            </span>
            {onRescanSfx && (
              <button
                type="button"
                onClick={onRescanSfx}
                disabled={rescanningSfx}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 text-[9.5px] font-bold text-rose-100 cursor-pointer disabled:opacity-50 transition-colors"
              >
                <RefreshCw className={`w-2.5 h-2.5 ${rescanningSfx ? 'animate-spin' : ''}`} />
                {rescanningSfx ? 'Scanning...' : 'Scan Ulang SFX'}
              </button>
            )}
          </div>
          <p className="text-[9.5px] leading-snug text-slate-400">
            Tiap folder di <code className="text-rose-200">public/sfx/</code> diputar acak anti-ulang (teriakan, tabrakan, huruf, angka). Jika folder ada file, TTS otomatis dilewati agar 100% terekam.
          </p>
          <div className="grid grid-cols-3 gap-1">
            {SFX_BUTTONS.map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => onTestSfx(k)}
                className="py-1 px-1.5 rounded bg-slate-800 hover:bg-rose-500/25 border border-slate-600/40 hover:border-rose-400/50 text-[10px] font-semibold text-slate-100 cursor-pointer transition-colors"
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
}
