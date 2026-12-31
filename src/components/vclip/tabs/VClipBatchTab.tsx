import { Layers, Play, Square, Trash2, Upload } from 'lucide-react';
import {
  summarizeVClipBatch,
  type VClipBatchEntry,
  type VClipBatchOutputPreset,
} from '../../../sim/vclip/index.ts';

interface Props {
  entries: VClipBatchEntry[];
  outputPreset: VClipBatchOutputPreset;
  running: boolean;
  onChangeOutputPreset: (preset: VClipBatchOutputPreset) => void;
  onAddFiles: (files: FileList) => void;
  onStartBatch: () => void;
  onCancelBatch: () => void;
  onClearBatch: () => void;
}

const STATUS_BADGE: Record<VClipBatchEntry['status'], { label: string; cls: string }> = {
  pending: { label: 'Antre', cls: 'bg-white/10 text-slate-300' },
  active: { label: 'Render', cls: 'bg-amber-500/20 text-amber-300' },
  done: { label: 'Selesai', cls: 'bg-emerald-500/20 text-emerald-300' },
  failed: { label: 'Gagal', cls: 'bg-rose-500/20 text-rose-300' },
  cancelled: { label: 'Batal', cls: 'bg-slate-600/30 text-slate-400' },
};

export function VClipBatchTab(p: Props) {
  const sum = summarizeVClipBatch(p.entries);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap">
            <Upload className="w-3.5 h-3.5" />
            <span>Impor Lagu + Lirik</span>
            <input
              type="file"
              multiple
              accept="audio/*,.mp3,.wav,.m4a,.lrc,.srt,.txt"
              className="hidden"
              onChange={(e) => {
                if (e.target.files?.length) p.onAddFiles(e.target.files);
                e.currentTarget.value = '';
              }}
            />
          </label>
          <select
            aria-label="Format output batch"
            value={p.outputPreset}
            onChange={(e) => p.onChangeOutputPreset(e.target.value as VClipBatchOutputPreset)}
            className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
          >
            <option value="both">16:9 Full + Shorts 9:16</option>
            <option value="full_16x9">16:9 Full saja</option>
            <option value="chorus_9x16">Shorts 9:16 saja</option>
          </select>
          {sum.total > 0 && (
            <span className="text-[11px] font-mono-num text-slate-400">
              {sum.done}/{sum.total} selesai{sum.failed > 0 ? ` · ${sum.failed} gagal` : ''}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {p.running ? (
            <button
              type="button"
              onClick={p.onCancelBatch}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-rose-200 text-xs font-medium cursor-pointer"
            >
              <Square className="w-3 h-3" />
              <span>Batal</span>
            </button>
          ) : (
            <>
              {p.entries.length > 0 && (
                <button
                  type="button"
                  onClick={p.onClearBatch}
                  className="flex items-center gap-1 px-2 py-1.5 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 text-xs cursor-pointer"
                >
                  <Trash2 className="w-3 h-3" />
                  <span>Kosongkan</span>
                </button>
              )}
              <button
                type="button"
                disabled={p.entries.length === 0}
                onClick={p.onStartBatch}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 text-xs font-semibold cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>Mulai Batch</span>
              </button>
            </>
          )}
        </div>
      </div>

      {p.entries.length === 0 ? (
        <div className="flex items-center gap-2.5 px-3 py-4 rounded-lg bg-white/[0.02] border border-dashed border-white/10 text-xs text-slate-400">
          <Layers className="w-4 h-4 shrink-0 text-amber-400/80" />
          <span>Pilih banyak pasangan .mp3/.wav dan .lrc/.srt dengan nama sama. Tiap lagu otomatis diberi seed unik &amp; CSV Proof-of-Play.</span>
        </div>
      ) : (
        <div className="space-y-1.5 max-h-[140px] overflow-y-auto pr-1">
          {p.entries.map((entry) => {
            const badge = STATUS_BADGE[entry.status];
            return (
              <div
                key={entry.pair.id}
                className="flex items-center justify-between gap-3 px-2.5 py-1.5 rounded-md bg-white/[0.03] border border-white/10 text-xs"
              >
                <div className="min-w-0 flex items-center gap-2.5">
                  <span className="font-medium text-slate-100 truncate max-w-[200px]">{entry.pair.title}</span>
                  <span className="text-[10px] text-slate-400 truncate max-w-[140px]">
                    {entry.pair.lyricName ? `Lirik: ${entry.pair.lyricName}` : 'Tanpa lirik'}
                  </span>
                  <span className="text-[10px] font-mono-num text-amber-300/80 hidden sm:inline">#{entry.pair.seed}</span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {entry.status === 'active' && (
                    <span className="text-[10px] font-mono-num text-amber-300">{entry.progressPercent ?? 0}%</span>
                  )}
                  <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${badge.cls}`}>{badge.label}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
