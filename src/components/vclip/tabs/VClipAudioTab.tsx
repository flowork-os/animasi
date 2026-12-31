import { Upload } from 'lucide-react';
import { VCLIP_MOOD_LIST, type VClipMoodPresetId, type VClipProjectConfig } from '../../../sim/vclip/index.ts';
import type { BuiltInMusicTrack } from '../../../engine/vclip/index.ts';

interface Props {
  config: VClipProjectConfig;
  builtInTracks: BuiltInMusicTrack[];
  activeTrackName: string;
  isDecoding: boolean;
  savedLabel?: string;
  onUploadAudio: (file: File) => void;
  onSelectBuiltInTrack: (track: BuiltInMusicTrack) => void;
  onUpdateConfig: (patch: Partial<VClipProjectConfig>) => void;
  onSelectMood: (moodId: VClipMoodPresetId) => void;
  onResetProject?: () => void;
}

export function VClipAudioTab(p: Props) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
      <div className="lg:col-span-5 space-y-2.5">
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            <span>{p.isDecoding ? 'Membaca…' : 'Upload Lagu'}</span>
            <input
              type="file"
              accept="audio/*,.mp3,.wav,.m4a"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) p.onUploadAudio(f);
                e.currentTarget.value = '';
              }}
            />
          </label>
          <span className="text-xs text-slate-300 truncate">{p.activeTrackName || 'Mode Simulasi Beat'}</span>
          {p.savedLabel && (
            <span className="ml-auto text-[10px] text-emerald-300/80 whitespace-nowrap shrink-0">{p.savedLabel}</span>
          )}
          {p.savedLabel && p.onResetProject && (
            <button
              type="button"
              onClick={p.onResetProject}
              className="text-[10px] text-slate-400 hover:text-rose-300 whitespace-nowrap cursor-pointer shrink-0"
            >
              Reset
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            aria-label="Judul Lagu"
            value={p.config.title}
            onChange={(e) => p.onUpdateConfig({ title: e.target.value })}
            placeholder="Judul Lagu"
            className="px-2.5 py-1.5 rounded-md bg-white/5 border border-white/10 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-amber-500/60"
          />
          <input
            type="text"
            aria-label="Nama Artis atau Channel"
            value={p.config.artist}
            onChange={(e) => p.onUpdateConfig({ artist: e.target.value })}
            placeholder="Nama Artis / Channel"
            className="px-2.5 py-1.5 rounded-md bg-white/5 border border-white/10 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-amber-500/60"
          />
        </div>

        {p.builtInTracks.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {p.builtInTracks.slice(0, 4).map((tr) => (
              <button
                key={tr.id}
                type="button"
                onClick={() => p.onSelectBuiltInTrack(tr)}
                className="px-2 py-1 rounded bg-white/5 hover:bg-white/12 border border-white/10 text-[11px] text-slate-300 whitespace-nowrap cursor-pointer"
              >
                {tr.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2">
        {VCLIP_MOOD_LIST.map((m) => {
          const selected = p.config.moodId === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => p.onSelectMood(m.id)}
              className={`text-left p-2.5 rounded-lg border transition-colors cursor-pointer ${
                selected ? 'bg-amber-500/12 border-amber-400/60' : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07]'
              }`}
            >
              <div className="flex items-center gap-1.5 mb-1">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: m.swatchHex }} />
                <span className="text-xs font-semibold text-slate-100 truncate">{m.label}</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-snug line-clamp-2">{m.subtitle}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
