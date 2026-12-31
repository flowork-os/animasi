import { Pause, Play, Repeat, RotateCcw, Square, Trophy, Volume2, VolumeX, Zap } from 'lucide-react';
import type { TugHudSnapshot } from '../sim/tugOfWar/index.ts';
import { ShowEndCtaBanner, ShowGuessCard } from './ShowEngagementBanner.tsx';

interface TugOfWarHUDProps {
  hud: TugHudSnapshot;
  shortMode?: boolean;
  compactTop?: boolean;
  paused: boolean;
  muted: boolean;
  autoLoop: boolean;
  onToggleAutoLoop: () => void;
  onTogglePaused: () => void;
  onToggleMuted: () => void;
  onRestart: () => void;
  onStop?: () => void;
}

export function TugOfWarHUD({
  hud,
  shortMode = false,
  compactTop = false,
  paused,
  muted,
  autoLoop,
  onToggleAutoLoop,
  onTogglePaused,
  onToggleMuted,
  onRestart,
  onStop,
}: TugOfWarHUDProps) {
  const isId = hud.lang === 'id';
  const modeTitle =
    hud.clashStyle === 'push'
      ? isId ? 'ADU DORONG' : 'POWER PUSH'
      : isId ? 'TARIK TAMBANG' : 'TUG OF WAR';
  const leftWidthPct = Math.max(4, Math.min(96, (1 - hud.balance01) * 100));

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-30 flex flex-col justify-between px-3 pb-3 sm:px-4 sm:pb-4 ${
        compactTop ? 'pt-3 sm:pt-4' : 'pt-16 sm:pt-16'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex flex-col gap-1.5 rounded-xl border border-amber-400/50 bg-[#0d131c]/92 px-3 py-2 shadow-xl backdrop-blur-sm ${
            shortMode ? 'w-[186px]' : 'w-[244px]'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-black tracking-wide text-amber-400">
              <Trophy className="h-3.5 w-3.5" />
              {modeTitle}
            </span>
            {hud.slowMoActive && (
              <span className="inline-flex items-center gap-0.5 rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-black text-white">
                <Zap className="h-2.5 w-2.5 fill-current" />
                0.35×
              </span>
            )}
          </div>
          <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
            <span>{hud.stageLabel}</span>
            <span className="text-slate-400">
              {hud.matchNumber}/{hud.totalMatches}
            </span>
          </div>
          {hud.championLabel && (
            <div className="rounded-md bg-amber-500/20 px-2 py-1 text-[10px] font-black text-amber-200">
              {isId ? 'JUARA:' : 'CHAMP:'} {hud.championLabel}
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={onToggleAutoLoop}
            aria-pressed={autoLoop}
            aria-label={autoLoop ? 'Matikan Auto-Loop Tarik Tambang' : 'Aktifkan Auto-Loop Tarik Tambang'}
            className={`flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-extrabold shadow-xl cursor-pointer transition-colors ${
              autoLoop
                ? 'border-emerald-300/80 bg-emerald-600/95 text-white hover:bg-emerald-500'
                : 'border-slate-500/50 bg-[#0d131c]/90 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Repeat className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{autoLoop ? 'Loop' : 'Sekali'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleMuted}
            aria-label={muted ? 'Aktifkan suara Tarik Tambang' : 'Bisukan suara Tarik Tambang'}
            className="flex items-center gap-1 rounded-xl border border-slate-500/50 bg-[#0d131c]/90 px-2.5 py-2 text-xs font-bold text-slate-100 shadow-xl hover:bg-slate-800 cursor-pointer"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-400" />}
            <span className="hidden sm:inline">{muted ? 'Bisu' : 'Suara'}</span>
          </button>
          <button
            type="button"
            onClick={onTogglePaused}
            aria-label={paused ? 'Lanjutkan Tarik Tambang' : 'Jeda Tarik Tambang'}
            className="flex items-center gap-1 rounded-xl border border-slate-500/50 bg-[#0d131c]/90 px-2.5 py-2 text-xs font-bold text-slate-100 shadow-xl hover:bg-slate-800 cursor-pointer"
          >
            {paused ? <Play className="h-3.5 w-3.5 fill-current text-emerald-400" /> : <Pause className="h-3.5 w-3.5 text-amber-300" />}
            <span className="hidden sm:inline">{paused ? 'Lanjut' : 'Jeda'}</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            aria-label="Main Lagi Tarik Tambang"
            className="flex items-center gap-1 rounded-xl border border-amber-400/70 bg-amber-500 px-2.5 py-2 text-xs font-extrabold text-slate-950 shadow-xl hover:bg-amber-400 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Main Lagi</span>
          </button>
          {onStop && (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop Tarik Tambang"
              className="flex items-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-600/95 px-3 py-2 text-xs font-extrabold text-white shadow-xl hover:bg-rose-500 cursor-pointer"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>Stop</span>
            </button>
          )}
        </div>
      </div>

      {hud.guessPrompt ? (
        <ShowGuessCard prompt={hud.guessPrompt} shortMode={shortMode} compactTop={compactTop} />
      ) : (hud.countdownValue > 0 || hud.calloutText) && (
        <div className="pointer-events-none mx-auto my-auto text-center">
          <div
            className={`font-black tracking-wide drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)] ${
              hud.countdownValue > 0 ? 'text-7xl sm:text-8xl' : shortMode ? 'text-2xl' : 'text-3xl sm:text-4xl'
            }`}
            style={{
              color: hud.calloutColor || '#facc15',
              WebkitTextStroke: hud.countdownValue > 0 ? '3px rgba(15,23,42,0.9)' : '1.5px rgba(15,23,42,0.9)',
            }}
          >
            {hud.countdownValue > 0 ? hud.countdownValue : hud.calloutText}
          </div>
        </div>
      )}

      {hud.endCta && <ShowEndCtaBanner cta={hud.endCta} shortMode={shortMode} />}

      <div className="flex flex-col items-center gap-2">
        <div className={`w-full rounded-xl border border-slate-500/45 bg-[#0d131c]/92 px-3.5 py-2.5 shadow-xl backdrop-blur-sm ${shortMode ? 'max-w-[360px]' : 'max-w-[620px]'}`}>
          <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-black">
            <span className="truncate" style={{ color: hud.left.colorHex }}>
              {hud.left.label} · {hud.left.weightTons}t · {hud.left.forcePct}%
            </span>
            <span className="shrink-0 text-[10px] font-bold text-slate-400">VS</span>
            <span className="truncate" style={{ color: hud.right.colorHex }}>
              {hud.right.forcePct}% · {hud.right.weightTons}t · {hud.right.label}
            </span>
          </div>
          <div className="relative flex h-3 w-full overflow-hidden rounded-full bg-slate-800">
            <div className="h-full transition-all duration-100" style={{ width: `${leftWidthPct}%`, backgroundColor: hud.left.colorHex }} />
            <div className="h-full flex-1 transition-all duration-100" style={{ backgroundColor: hud.right.colorHex }} />
            <div className="absolute top-0 bottom-0 left-1/2 w-0.5 -translate-x-1/2 bg-white/85" />
          </div>
        </div>

        {hud.format === 'tournament' && !shortMode && (
          <div className="flex flex-wrap items-center justify-center gap-1 rounded-xl border border-slate-600/45 bg-[#0d131c]/88 px-2.5 py-1.5 shadow-lg">
            {hud.bracket.map((b) => (
              <div
                key={b.index}
                className={`rounded-md px-2 py-0.5 text-[9px] font-bold ${
                  b.active
                    ? 'bg-amber-500 text-slate-950'
                    : b.winnerLabel
                      ? 'bg-emerald-900/70 text-emerald-200'
                      : 'bg-slate-800/80 text-slate-400'
                }`}
              >
                {b.stage.toUpperCase()}: {b.winnerLabel ?? `${b.leftLabel.split(' ')[0]} vs ${b.rightLabel.split(' ')[0]}`}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
