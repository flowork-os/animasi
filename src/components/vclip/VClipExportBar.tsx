import { X } from 'lucide-react';
import type { VClipExportProgress, VClipExportResult } from '../../engine/vclip/index.ts';

interface VClipExportBarProps {
  exporting: boolean;
  progress: VClipExportProgress | null;
  lastResult: VClipExportResult | null;
  error: string | null;
  onCancel: () => void;
  onDismiss: () => void;
}

export function VClipExportBar({
  exporting,
  progress,
  lastResult,
  error,
  onCancel,
  onDismiss,
}: VClipExportBarProps) {
  if (!exporting && !lastResult && !error) return null;

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,520px)] rounded-xl bg-[#12161f] border border-white/15 px-4 py-2.5 shadow-2xl">
      {exporting && progress && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-3 text-xs">
            <span className="font-medium text-slate-100 whitespace-nowrap">
              Merender MP4 · {progress.codecLabel} · {progress.storageMode === 'stream' ? 'Stream Disk' : 'Memori'}
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-mono-num text-amber-400 font-semibold">
                {progress.percent}% ({progress.frame}/{progress.totalFrames})
              </span>
              <button
                type="button"
                onClick={onCancel}
                className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 text-[11px] font-medium cursor-pointer"
              >
                Batal
              </button>
            </div>
          </div>
          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-amber-500 transition-[width] duration-150"
              style={{ width: `${Math.max(2, progress.percent)}%` }}
            />
          </div>
        </div>
      )}

      {!exporting && error && (
        <div className="flex items-center justify-between gap-3 text-xs text-rose-300">
          <span className="truncate">{error}</span>
          <button type="button" onClick={onDismiss} className="text-slate-400 hover:text-white cursor-pointer" aria-label="Tutup pesan">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {!exporting && lastResult && !error && (
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="text-emerald-300 truncate">
            {lastResult.cancelled
              ? 'Export dibatalkan.'
              : `Selesai · ${lastResult.fileName} (${lastResult.codecLabel}${lastResult.storageMode === 'stream' ? ' · Disk' : ''}${lastResult.sponsorDeck.length > 0 ? ` · ${lastResult.sponsorDeck.length} PNG Deck` : ''})`}
          </span>
          <button type="button" onClick={onDismiss} className="text-slate-400 hover:text-white cursor-pointer" aria-label="Tutup pesan">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
