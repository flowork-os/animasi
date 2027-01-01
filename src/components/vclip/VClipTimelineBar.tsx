import { ChevronDown, ChevronUp, Pause, Play } from 'lucide-react';
import type { VClipProjectConfig } from '../../sim/vclip/index.ts';

interface Props {
  config: VClipProjectConfig;
  playing: boolean;
  timeSec: number;
  chorusStartSec: number;
  chorusEndSec: number;
  dockOpen: boolean;
  onTogglePlay: () => void;
  onSeek: (nextSec: number) => void;
  onToggleDock: () => void;
}

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function VClipTimelineBar(p: Props) {
  const dur = Math.max(1, p.config.durationSec);
  return (
    <div className="w-full shrink-0 flex items-center gap-3 px-3 py-1 bg-[#0b0d12]">
      <button
        type="button"
        onClick={p.onTogglePlay}
        aria-label={p.playing ? 'Pause' : 'Play'}
        className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0 cursor-pointer"
      >
        {p.playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
      </button>

      <span className="text-xs font-mono-num text-slate-300 whitespace-nowrap">
        {fmtTime(p.timeSec)} / {fmtTime(p.config.durationSec)}
      </span>

      <div className="relative flex-1 h-7 flex items-center">
        <div className="absolute inset-x-0 h-1.5 rounded-full bg-white/10 overflow-hidden pointer-events-none">
          <div
            className="absolute inset-y-0 bg-amber-500/35"
            style={{
              left: `${(p.chorusStartSec / dur) * 100}%`,
              width: `${((p.chorusEndSec - p.chorusStartSec) / dur) * 100}%`,
            }}
          />
          {p.config.segments.slice(1).map((seg) => (
            <span
              key={seg.id}
              className="absolute inset-y-0 w-px bg-white/30"
              style={{ left: `${(seg.startSec / dur) * 100}%` }}
            />
          ))}
        </div>
        <input
          type="range"
          min={0}
          max={p.config.durationSec}
          step={0.1}
          value={p.timeSec}
          onChange={(e) => p.onSeek(Number(e.target.value))}
          aria-label="Timeline video klip"
          className="relative w-full accent-amber-500 cursor-pointer bg-transparent"
        />
      </div>

      <button
        type="button"
        onClick={p.onToggleDock}
        className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/12 text-xs text-slate-300 cursor-pointer whitespace-nowrap"
      >
        <span>{p.dockOpen ? 'Tutup Panel' : 'Buka Panel'}</span>
        {p.dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}
