import { Download, Film, Flame, Sparkles, X } from 'lucide-react';
import {
  formatHighlightReelText,
  formatTimeMmSs,
  selectTopHighlights,
  type HighlightEvent,
} from '../sim/highlightReel.ts';

interface HighlightReelModalProps {
  open: boolean;
  events: readonly HighlightEvent[];
  sceneName: string;
  onClose: () => void;
  onClear?: () => void;
  onToast?: (msg: string) => void;
}

const KIND_BADGE: Record<HighlightEvent['kind'], { label: string; color: string }> = {
  boss_summon: { label: 'BOSS SKILL', color: 'bg-rose-500/25 text-rose-300 border-rose-400/50' },
  boss_ko: { label: 'BOSS KO', color: 'bg-rose-600/30 text-rose-200 border-rose-400/60' },
  parry: { label: 'PARRY CLASH', color: 'bg-amber-500/25 text-amber-300 border-amber-400/50' },
  explosion: { label: 'LEDAKAN', color: 'bg-orange-500/25 text-orange-300 border-orange-400/50' },
  ko: { label: 'KO', color: 'bg-sky-500/25 text-sky-300 border-sky-400/50' },
  ramming: { label: 'TABRAKAN', color: 'bg-fuchsia-500/25 text-fuchsia-300 border-fuchsia-400/50' },
  streak: { label: 'STREAK', color: 'bg-emerald-500/25 text-emerald-300 border-emerald-400/50' },
  jump: { label: 'LOMPATAN', color: 'bg-cyan-500/25 text-cyan-300 border-cyan-400/50' },
  crash: { label: 'CRASH', color: 'bg-red-500/25 text-red-300 border-red-400/50' },
  edu_correct: { label: 'BENAR!', color: 'bg-lime-500/25 text-lime-300 border-lime-400/50' },
  finale: { label: 'FINALE', color: 'bg-violet-500/25 text-violet-300 border-violet-400/50' },
};

export function HighlightReelModal({
  open,
  events,
  sceneName,
  onClose,
  onClear,
  onToast,
}: HighlightReelModalProps) {
  if (!open) return null;

  const top3 = selectTopHighlights(events, 3);

  const handleDownload = () => {
    const content = formatHighlightReelText(top3, sceneName);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `highlight-reel-${sceneName.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'clip'}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast?.('Highlight Pack & chapter YouTube berhasil diunduh!');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/78 backdrop-blur-sm p-4 pointer-events-auto"
      role="dialog"
      aria-label="Auto-Cut Highlight Reel"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-amber-400/50 bg-[#0d131c] shadow-2xl overflow-hidden p-5 space-y-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup Highlight Reel"
          className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex flex-col items-center gap-1 text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[11px] font-extrabold uppercase tracking-wider">
            <Film className="w-3.5 h-3.5" />
            <span>Auto-Cut & Highlight Reel</span>
          </div>
          <div className="text-xs text-slate-400">
            {events.length} momen tercatat · Memilih otomatis 3 momen paling seru
          </div>
        </div>

        {top3.length === 0 ? (
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/60 p-6 text-center space-y-2">
            <Sparkles className="w-8 h-8 text-amber-400 mx-auto" />
            <div className="text-sm font-bold text-slate-200">Belum ada momen aksi tercatat</div>
            <div className="text-xs text-slate-400">
              Jalankan Mode Tempur, Melee Duel, Police Chase, atau Convoy Escape dulu agar sistem otomatis memilih 3 momen terbaik!
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            {top3.map((ev, idx) => {
              const badge = KIND_BADGE[ev.kind];
              return (
                <div
                  key={ev.id}
                  className="rounded-xl border border-slate-700 bg-slate-900/80 p-3 flex items-start gap-3"
                >
                  <div className="w-8 h-8 shrink-0 rounded-lg bg-amber-500 text-slate-950 font-black text-sm flex items-center justify-center">
                    #{idx + 1}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono-num text-[11px] font-extrabold text-amber-300">
                        {formatTimeMmSs(ev.timeSec)}
                      </span>
                      <span
                        className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded border uppercase ${badge.color}`}
                      >
                        {badge.label}
                      </span>
                      <span className="ml-auto flex items-center gap-0.5 text-[10px] font-bold text-emerald-300">
                        <Flame className="w-3 h-3" /> {ev.score}
                      </span>
                    </div>
                    <div className="text-xs font-extrabold text-white truncate">{ev.title}</div>
                    <div className="text-[11px] text-slate-400">{ev.detail}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          {onClear && events.length > 0 ? (
            <button
              type="button"
              onClick={onClear}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[11px] font-bold text-slate-300 cursor-pointer"
            >
              Reset Momen
            </button>
          ) : (
            <div />
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-200 cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh Highlight Pack</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
