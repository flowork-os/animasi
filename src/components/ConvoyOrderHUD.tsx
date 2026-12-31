import { Square, TrainFront } from 'lucide-react';
import type { ConvoyOrderHudSnapshot } from '../sim/convoyOrder/index.ts';

interface ConvoyOrderHUDProps {
  hud: ConvoyOrderHudSnapshot;
  shortMode?: boolean;
  compactTop?: boolean;
  onStop?: () => void;
}

export function ConvoyOrderHUD({ hud, shortMode = false, compactTop = false, onStop }: ConvoyOrderHUDProps) {
  const topPad = compactTop ? 'top-3' : 'top-14';
  const collectedCount = hud.collectedTokens.length;
  const showFullSlots = hud.sequenceMode === 'custom' && hud.allTokens.length <= 14;

  return (
    <div className={`pointer-events-none fixed inset-x-0 z-30 flex flex-col items-center gap-2 px-3 ${topPad}`}>
      <div className="flex w-full max-w-xl items-center justify-between gap-2 rounded-2xl border-2 border-amber-400/80 bg-slate-950/92 px-3 py-1.5 shadow-xl">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-400 text-slate-950">
            <TrainFront className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <div className="flex items-center gap-1.5 text-[10px] font-black tracking-wider text-amber-300">
              <span>{hud.customWord ? `KONVOI · ${hud.customWord}` : 'KONVOI RAKIT'}</span>
              {hud.customQueueTotal !== undefined && hud.customQueueTotal > 1 && hud.customQueueIndex !== undefined && (
                <span className="rounded bg-amber-400/20 px-1 py-0.2 text-[9px] text-amber-200">
                  {hud.customQueueIndex + 1}/{hud.customQueueTotal}
                </span>
              )}
            </div>
            <div className="text-[11px] font-bold text-white">
              {hud.leaderEmoji} {hud.leaderLabel}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-slate-800 px-2 py-0.5 text-[11px] font-black text-emerald-300">
            {collectedCount} / {hud.totalCount}
          </span>
          {onStop && (
            <button
              type="button"
              onClick={onStop}
              className="pointer-events-auto flex items-center gap-1 rounded-lg bg-rose-500 px-2 py-1 text-[10px] font-extrabold text-white transition hover:bg-rose-400"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>Stop</span>
            </button>
          )}
        </div>
      </div>

      <div className={`w-full max-w-xl rounded-2xl border-2 border-sky-400/80 bg-slate-950/92 px-3 py-2 text-center shadow-2xl ${shortMode ? 'max-w-[340px]' : ''}`}>
        <div className="text-sm font-black text-white sm:text-base">{hud.headline}</div>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
          {showFullSlots ? (
            hud.allTokens.map((tok, i) => {
              const isDone = i < collectedCount;
              const isNext = i === collectedCount;
              return (
                <span
                  key={`${tok}-${i}`}
                  className={`inline-flex items-center justify-center rounded-lg border-2 px-1.5 font-black shadow ${
                    isDone
                      ? 'h-8 min-w-8 border-emerald-300 bg-emerald-500 text-sm text-slate-950'
                      : isNext
                        ? 'h-9 min-w-9 border-amber-300 bg-amber-400 text-base text-slate-950 shadow-lg'
                        : 'h-8 min-w-8 border-slate-700 bg-slate-800 text-sm text-slate-400'
                  }`}
                >
                  {tok}
                </span>
              );
            })
          ) : (
            <>
              {hud.collectedTokens.slice(-8).map((tok, i) => (
                <span
                  key={`${tok}-${i}`}
                  className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg border-2 border-emerald-300 bg-emerald-500 px-1.5 text-sm font-black text-slate-950 shadow"
                >
                  {tok}
                </span>
              ))}
              {hud.nextToken && (
                <span className="inline-flex h-9 min-w-9 items-center justify-center rounded-lg border-2 border-amber-300 bg-amber-400 px-2 text-base font-black text-slate-950 shadow-lg">
                  {hud.nextToken}
                </span>
              )}
            </>
          )}
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-amber-400 transition-all duration-150"
            style={{ width: `${Math.round(hud.progress * 100)}%` }}
          />
        </div>
      </div>
    </div>
  );
}
