import { Clapperboard, Download, X } from 'lucide-react';
import { VCLIP_MOOD_PRESETS, type VClipMoodPresetId } from '../../sim/vclip/index.ts';
import type { VideoGenAspect } from '../../sim/videoGen/index.ts';

interface VClipStudioHeaderProps {
  segmentLabel: string;
  bpm: number;
  moodId: VClipMoodPresetId;
  previewAspect: VideoGenAspect;
  letterbox: boolean;
  exporting: boolean;
  onChangeAspect: (aspect: VideoGenAspect) => void;
  onToggleLetterbox: () => void;
  onExportClick: () => void;
  onClose: () => void;
}

export function VClipStudioHeader(p: VClipStudioHeaderProps) {
  return (
    <header className="h-12 shrink-0 px-4 flex items-center justify-between gap-3 bg-[#10141c] border-b border-white/10">
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-7 h-7 rounded-md bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
          <Clapperboard className="w-4 h-4" />
        </div>
        <div className="min-w-0">
          <div className="text-sm font-semibold leading-tight tracking-tight whitespace-nowrap">VClip Studio</div>
          <div className="text-[11px] text-slate-400 truncate font-mono-num">
            {p.segmentLabel} · {p.bpm} BPM · {VCLIP_MOOD_PRESETS[p.moodId].label}
          </div>
        </div>
      </div>
      <div className="hidden sm:flex items-center gap-1.5">
        {(['16:9', '9:16'] as const).map((asp) => (
          <button
            key={asp}
            type="button"
            onClick={() => p.onChangeAspect(asp)}
            className={`px-2.5 py-1 rounded text-xs font-mono-num border cursor-pointer ${
              p.previewAspect === asp
                ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                : 'bg-white/5 text-slate-400 border-white/10 hover:text-slate-200'
            }`}
          >
            {asp}
          </button>
        ))}
        <button
          type="button"
          onClick={p.onToggleLetterbox}
          className={`px-2.5 py-1 rounded text-xs border cursor-pointer whitespace-nowrap ${
            p.letterbox ? 'bg-white/12 text-slate-100 border-white/25' : 'bg-white/5 text-slate-400 border-white/10'
          }`}
        >
          21:9
        </button>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          disabled={p.exporting}
          onClick={p.onExportClick}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export MP4</span>
        </button>
        <button
          type="button"
          onClick={p.onClose}
          aria-label="Tutup VClip"
          className="p-1.5 rounded-md bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
