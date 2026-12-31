import { Pause, Play, Repeat, RotateCcw, Square, Volume2, VolumeX, Zap } from 'lucide-react';
import type { EscapeRunHudSnapshot } from '../sim/escapeRun/index.ts';
import { ShowEndCtaBanner, ShowGuessCard } from './ShowEngagementBanner.tsx';

interface EscapeRunHUDProps {
  hud: EscapeRunHudSnapshot;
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

const STATUS_COLOR: Record<string, string> = {
  running: '#38bdf8',
  escaped: '#22c55e',
  crushed: '#ef4444',
};

export function EscapeRunHUD({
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
}: EscapeRunHUDProps) {
  const isId = hud.lang === 'id';
  const threatLabel = isId
    ? hud.chaserKind === 'physics_ball' ? 'JARAK BOLA' : 'JARAK BATU'
    : hud.chaserKind === 'physics_ball' ? 'BALL GAP' : 'BOULDER GAP';
  const dangerColor = hud.chaserDanger01 > 0.7 ? '#ef4444' : hud.chaserDanger01 > 0.45 ? '#f97316' : '#22c55e';

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-30 flex flex-col justify-between px-3 pb-3 sm:px-4 sm:pb-4 ${
        compactTop ? 'pt-3 sm:pt-4' : 'pt-16 sm:pt-16'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex flex-col gap-1.5 rounded-xl border border-orange-400/50 bg-[#0d131c]/90 px-3 py-2 shadow-xl backdrop-blur-sm ${
            shortMode ? 'w-[196px]' : 'w-[248px]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-black tracking-wide text-orange-400">ESCAPE RUN</span>
            {hud.slowMoActive && (
              <span className="inline-flex items-center gap-0.5 rounded bg-rose-600/90 px-1.5 py-0.5 text-[9px] font-black text-white">
                <Zap className="h-2.5 w-2.5 fill-current" />
                0.35×
              </span>
            )}
          </div>
          <div className="space-y-1">
            {hud.standings.map((row) => (
              <div
                key={row.slotIndex}
                className={`flex items-center justify-between gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] ${
                  row.isHero ? 'bg-orange-500/20 text-white' : 'text-slate-200'
                }`}
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  <span className={`font-black ${row.rank === 1 ? 'text-amber-300' : 'text-slate-400'}`}>
                    #{row.rank}
                  </span>
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/50"
                    style={{ backgroundColor: row.colorHex }}
                  />
                  <span className="truncate font-semibold">{row.label}</span>
                </div>
                <span className="shrink-0 text-[9px] font-extrabold" style={{ color: STATUS_COLOR[row.status] ?? '#38bdf8' }}>
                  {isId ? (row.status === 'escaped' ? 'SELAMAT' : row.status === 'crushed' ? 'KO' : 'LARI') : row.status.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={onToggleAutoLoop}
            aria-pressed={autoLoop}
            aria-label={autoLoop ? 'Matikan Auto-Loop Map Acak' : 'Aktifkan Auto-Loop Map Acak'}
            title={autoLoop ? 'Loop aktif: otomatis lanjut map random setelah selesai' : 'Loop mati: berhenti setelah 1 ronde'}
            className={`flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-extrabold shadow-xl cursor-pointer transition-colors ${
              autoLoop
                ? 'border-emerald-300/80 bg-emerald-600/95 text-white hover:bg-emerald-500'
                : 'border-slate-500/50 bg-[#0d131c]/90 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Repeat className={`h-3.5 w-3.5 ${autoLoop ? 'text-white' : 'text-slate-400'}`} />
            <span className="hidden sm:inline">{autoLoop ? 'Loop' : 'Sekali'}</span>
          </button>
          <button
            type="button"
            onClick={onToggleMuted}
            aria-label={muted ? 'Aktifkan suara Escape Run' : 'Bisukan suara Escape Run'}
            className="flex items-center gap-1 rounded-xl border border-slate-500/50 bg-[#0d131c]/90 px-2.5 py-2 text-xs font-bold text-slate-100 shadow-xl hover:bg-slate-800 cursor-pointer"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-400" />}
            <span className="hidden sm:inline">{muted ? 'Bisu' : 'Suara'}</span>
          </button>
          <button
            type="button"
            onClick={onTogglePaused}
            aria-label={paused ? 'Lanjutkan Escape Run' : 'Jeda Escape Run'}
            className="flex items-center gap-1 rounded-xl border border-slate-500/50 bg-[#0d131c]/90 px-2.5 py-2 text-xs font-bold text-slate-100 shadow-xl hover:bg-slate-800 cursor-pointer"
          >
            {paused ? <Play className="h-3.5 w-3.5 fill-current text-emerald-400" /> : <Pause className="h-3.5 w-3.5 text-amber-300" />}
            <span className="hidden sm:inline">{paused ? 'Lanjut' : 'Jeda'}</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            aria-label="Main Lagi Escape Run"
            className="flex items-center gap-1 rounded-xl border border-orange-400/70 bg-orange-500 px-2.5 py-2 text-xs font-extrabold text-slate-950 shadow-xl hover:bg-orange-400 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Main Lagi</span>
          </button>
          {onStop && (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop Escape Run"
              className="flex items-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-600/92 px-3 py-2 text-xs font-extrabold text-white shadow-xl transition hover:bg-rose-500 active:scale-95 cursor-pointer"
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

      <div className="flex items-end justify-between gap-2">
        <div className="w-[228px] rounded-xl border border-slate-500/45 bg-[#0d131c]/90 px-3 py-2 shadow-xl backdrop-blur-sm">
          <div className="mb-1 flex items-center justify-between text-[10px] font-extrabold text-slate-200">
            <span>{threatLabel}</span>
            <span style={{ color: dangerColor }}>{hud.chaserGapMeters}m</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-150"
              style={{ width: `${Math.max(4, Math.min(100, hud.chaserDanger01 * 100))}%`, backgroundColor: dangerColor }}
            />
          </div>
        </div>
        <div className="w-[140px] rounded-xl border border-slate-500/45 bg-[#0d131c]/90 px-3 py-2 shadow-xl backdrop-blur-sm">
          <div className="mb-1 flex items-center justify-between text-[10px] font-extrabold text-slate-200">
            <span>{isId ? 'PROGRES' : 'FINISH'}</span>
            <span className="text-emerald-400">{Math.round(hud.heroProgress01 * 100)}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-400 transition-all duration-150"
              style={{ width: `${Math.max(2, Math.min(100, hud.heroProgress01 * 100))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
