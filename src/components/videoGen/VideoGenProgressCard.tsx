import { AlertCircle, CheckCircle2, Clapperboard, Square, X } from 'lucide-react';
import type { VideoGenProgress } from '../../sim/videoGen/index.ts';

interface VideoGenProgressCardProps {
  progress: VideoGenProgress;
  onCancel: () => void;
  onDismiss: () => void;
}

const PHASE_LABEL: Record<VideoGenProgress['phase'], string> = {
  idle: 'Siap',
  preparing: 'Menyiapkan',
  rendering_frames: 'Merender Frame',
  mixing_audio: 'Meracik Audio',
  muxing: 'Menggabungkan MP4',
  downloading: 'Mengunduh',
  done: 'Selesai',
  cancelled: 'Dibatalkan',
  error: 'Gagal',
};

function formatEta(sec: number): string {
  if (sec <= 0) return '—';
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s}d` : `${s}d`;
}

export function VideoGenProgressCard({ progress, onCancel, onDismiss }: VideoGenProgressCardProps) {
  if (progress.phase === 'idle') return null;
  const isTerminal = progress.phase === 'done' || progress.phase === 'cancelled' || progress.phase === 'error';
  const isError = progress.phase === 'error';
  const isDone = progress.phase === 'done';

  return (
    <div
      className="fixed bottom-4 right-4 z-50 w-[320px] max-w-[calc(100vw-2rem)] rounded-2xl bg-[#0f1622]/96 border border-slate-600/50 shadow-2xl p-4 text-slate-100 backdrop-blur-md"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2">
          {isDone ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : isError ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <Clapperboard className="w-4 h-4 text-amber-400 shrink-0 animate-pulse" />
          )}
          <div className="min-w-0">
            <span className="text-xs font-extrabold tracking-wide text-white">
              {PHASE_LABEL[progress.phase]} · {progress.percent}%
            </span>
            <div className="mt-0.5 flex flex-wrap items-center gap-1">
              {progress.batchIndex && progress.batchTotal && (
                <span className="inline-block rounded bg-cyan-500/20 border border-cyan-400/40 px-1.5 py-0.5 text-[9.5px] font-black text-cyan-300">
                  Seri {progress.batchIndex}/{progress.batchTotal}
                </span>
              )}
              {progress.storageMode && (
                <span className={`inline-block rounded border px-1.5 py-0.5 text-[9.5px] font-bold ${
                  progress.storageMode === 'stream'
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                    : 'bg-slate-800 border-slate-600/60 text-slate-300'
                }`}>
                  {progress.storageMode === 'stream' ? 'Stream Disk' : 'RAM'}
                </span>
              )}
              {typeof progress.batchCompleted === 'number' && progress.batchTotal && progress.batchTotal > 1 && (
                <span className="text-[9.5px] text-slate-400 font-semibold">
                  ✓{progress.batchCompleted}{progress.batchFailed ? ` · ✕${progress.batchFailed}` : ''}
                </span>
              )}
            </div>
          </div>
        </div>
        {isTerminal ? (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Tutup status generate video"
            className="p-0.5 rounded text-slate-400 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        ) : (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Batalkan generate video"
            className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600/85 hover:bg-rose-500 text-[10px] font-bold text-white cursor-pointer"
          >
            <Square className="w-2.5 h-2.5 fill-current" />
            <span>Batal</span>
          </button>
        )}
      </div>

      <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden mb-2">
        <div
          className={`h-full transition-all duration-150 ${
            isDone ? 'bg-emerald-400' : isError ? 'bg-rose-500' : 'bg-amber-400'
          }`}
          style={{ width: `${Math.max(2, progress.percent)}%` }}
        />
      </div>

      <div className="text-[11px] text-slate-300 leading-snug mb-1.5">{progress.message}</div>

      {!isTerminal && (
        <div className="flex items-center justify-between text-[10px] font-mono-num text-slate-400">
          <span>
            Frame {progress.frame.toLocaleString('id-ID')} / {progress.totalFrames.toLocaleString('id-ID')}
          </span>
          <span>ETA: {formatEta(progress.etaSec)}</span>
        </div>
      )}
    </div>
  );
}
