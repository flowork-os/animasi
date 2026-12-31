import { Scissors, Sparkles } from 'lucide-react';
import { generateMultiShortsPlans, type VClipMultiShortPlan, type VClipProjectConfig } from '../../../sim/vclip/index.ts';

interface Props {
  config: VClipProjectConfig;
  chorusStartSec: number;
  chorusEndSec: number;
  exporting: boolean;
  onDirectFromLyrics: () => void;
  onExportShortPlan: (plan: VClipMultiShortPlan) => void;
}

function fmt(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function VClipMultiShortsSection({
  config,
  chorusStartSec,
  chorusEndSec,
  exporting,
  onDirectFromLyrics,
  onExportShortPlan,
}: Props) {
  const plans = generateMultiShortsPlans(config, chorusStartSec, chorusEndSec);

  return (
    <div className="lg:col-span-12 pt-2 border-t border-white/10 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-medium uppercase tracking-wider text-amber-300">
          Multi-Shorts 9:16 Otomatis & Sutradara Lirik
        </span>
        <button
          type="button"
          onClick={onDirectFromLyrics}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/10 hover:bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[11px] font-medium cursor-pointer"
        >
          <Sparkles className="w-3 h-3" />
          <span>Susun Storyboard dari Lirik</span>
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {plans.map((pl) => (
          <div key={pl.id} className="p-2 rounded-lg bg-white/[0.03] border border-white/10 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-slate-100 truncate">
                {pl.title} <span className="text-[10px] font-mono-num text-slate-400">({fmt(pl.startSec)}–{fmt(pl.endSec)})</span>
              </div>
              <div className="text-[10px] italic text-slate-400 truncate">“{pl.teaserText}”</div>
            </div>
            <button
              type="button"
              disabled={exporting}
              onClick={() => onExportShortPlan(pl)}
              className="flex items-center gap-1 px-2 py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-[10px] font-semibold whitespace-nowrap cursor-pointer shrink-0"
            >
              <Scissors className="w-3 h-3" />
              <span>Export</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
