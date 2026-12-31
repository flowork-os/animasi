import {
  CheckCircle2,
  Circle,
  Flame,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Square,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { RescueTeamHudSnapshot } from '../sim/rescueTeam/index.ts';
import { VehicleChoiceIllustration } from './VehicleChoiceIllustration.tsx';

interface RescueTeamHUDProps {
  hud: RescueTeamHudSnapshot;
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

export function RescueTeamHUD({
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
}: RescueTeamHUDProps) {
  return (
    <div
      data-testid="rescue-team-hud"
      className={`pointer-events-none fixed inset-0 z-30 flex flex-col justify-between px-3 pb-3 sm:px-4 sm:pb-4 ${
        compactTop ? 'pt-3 sm:pt-4' : 'pt-16 sm:pt-16'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex flex-col gap-1.5 rounded-xl border border-red-400/60 bg-[#0d131c]/92 px-3 py-2 shadow-xl backdrop-blur-sm ${
            shortMode ? 'w-[200px]' : 'w-[252px]'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 text-[10px] font-black tracking-wide text-red-300">
              <ShieldAlert className="h-3.5 w-3.5" />
              {hud.actLabel}
            </span>
          </div>

          <ul className="space-y-0.5" aria-label="Daftar tim penyelamat">
            {hud.units.map((u) => (
              <li
                key={u.index}
                className={`flex items-center justify-between gap-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                  u.isFirst ? 'bg-emerald-500/20 text-white' : 'text-slate-300'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: u.colorHex }} />
                  <span className="truncate">{u.label}</span>
                </span>
                {u.arrived ? (
                  <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${u.isFirst ? 'text-amber-300' : 'text-emerald-400'}`} />
                ) : (
                  <Circle className="h-3 w-3 shrink-0 text-slate-500" />
                )}
              </li>
            ))}
          </ul>

          <div className="flex items-center gap-2 pt-0.5 text-[9px] font-black">
            <span className="inline-flex items-center gap-1 text-orange-300">
              <Flame className="h-3 w-3" /> {hud.firePct}%
            </span>
            <span className="inline-flex items-center gap-1 text-cyan-300">
              <Sparkles className="h-3 w-3" /> {hud.washPct}%
            </span>
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={onToggleAutoLoop}
            aria-pressed={autoLoop}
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
            className="flex items-center gap-1 rounded-xl border border-slate-500/50 bg-[#0d131c]/90 px-2.5 py-2 text-xs font-bold text-slate-100 shadow-xl hover:bg-slate-800 cursor-pointer"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-400" />}
          </button>
          <button
            type="button"
            onClick={onTogglePaused}
            className="flex items-center gap-1 rounded-xl border border-slate-500/50 bg-[#0d131c]/90 px-2.5 py-2 text-xs font-bold text-slate-100 shadow-xl hover:bg-slate-800 cursor-pointer"
          >
            {paused ? <Play className="h-3.5 w-3.5 fill-current text-emerald-400" /> : <Pause className="h-3.5 w-3.5 text-amber-300" />}
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex items-center gap-1 rounded-xl border border-amber-400/70 bg-amber-500 px-2.5 py-2 text-xs font-extrabold text-slate-950 shadow-xl hover:bg-amber-400 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          {onStop && (
            <button
              type="button"
              onClick={onStop}
              className="flex items-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-600/95 px-3 py-2 text-xs font-extrabold text-white shadow-xl hover:bg-rose-500 cursor-pointer"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>Stop</span>
            </button>
          )}
        </div>
      </div>

      {hud.guessPrompt ? (
        <div
          className={`pointer-events-none mx-auto mt-1 mb-auto w-full rounded-2xl border-2 border-amber-400/85 bg-[#0d131c]/88 px-2.5 py-2 text-center shadow-2xl backdrop-blur-sm sm:fixed sm:left-1/2 sm:m-0 sm:-translate-x-1/2 ${
            compactTop ? 'sm:top-3' : 'sm:top-[64px]'
          } ${
            shortMode ? 'max-w-[330px]' : 'max-w-[400px]'
          }`}
        >
          <div className={`${shortMode ? 'text-xs sm:text-[13px]' : 'text-sm sm:text-base'} font-black tracking-wide text-amber-300 leading-tight`}>
            {hud.guessPrompt.title}
          </div>
          <div className="mt-0.5 text-[9.5px] font-bold text-slate-200">{hud.guessPrompt.subtitle}</div>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            {hud.guessPrompt.choices.map((c) => (
              <div
                key={c.action}
                className="flex flex-col items-center rounded-xl border border-slate-600/60 bg-slate-900/92 px-1 py-1"
                style={{ borderColor: c.colorHex }}
              >
                <div className="text-[9.5px] font-black text-amber-300 leading-none">{c.badgeText}</div>
                <VehicleChoiceIllustration
                  assetId={c.assetId}
                  colorHex={c.colorHex}
                  className="my-0.5 h-8 w-full max-w-[84px]"
                />
                <div className="w-full truncate text-[9.5px] font-extrabold leading-tight" style={{ color: c.colorHex }}>
                  {c.vehicleLabel}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : hud.endCta ? (
        <div className="pointer-events-none mx-auto my-auto max-w-[420px] rounded-2xl border-2 border-emerald-400/85 bg-[#0d131c]/86 px-5 py-3.5 text-center shadow-2xl backdrop-blur-sm">
          <div className="text-2xl font-black text-emerald-300 sm:text-3xl">{hud.endCta.headline}</div>
          <div className="mt-1 text-xs font-extrabold text-white sm:text-sm">{hud.endCta.subline}</div>
        </div>
      ) : (hud.countdownValue > 0 || hud.calloutText) && (
        <div className="pointer-events-none mx-auto mt-2 mb-auto text-center">
          <div
            className={`font-black tracking-wide drop-shadow-[0_4px_12px_rgba(0,0,0,0.95)] ${
              hud.countdownValue > 0 ? 'text-6xl sm:text-7xl' : shortMode ? 'text-xl' : 'text-3xl sm:text-4xl'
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

      <div className="flex flex-col items-center">
        <div className={`flex items-center justify-center gap-3 rounded-full border border-slate-500/45 bg-[#0d131c]/92 px-4 py-1.5 text-[11px] font-black shadow-xl backdrop-blur-sm ${shortMode ? 'max-w-[310px]' : ''}`}>
          <span className="text-orange-300">API {hud.firePct}%</span>
          <span className="text-slate-500">·</span>
          <span className="text-cyan-300">CUCI {hud.washPct}%</span>
          <span className="text-slate-500">·</span>
          <span className="text-amber-300 truncate max-w-[110px]">{hud.victimLabel}</span>
        </div>
      </div>
    </div>
  );
}
