import {
  CheckCircle2,
  Circle,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
  Waves,
  XCircle,
  Zap,
} from 'lucide-react';
import type { FragileBridgeHudSnapshot } from '../sim/fragileBridge/index.ts';
import { VehicleChoiceIllustration } from './VehicleChoiceIllustration.tsx';

interface FragileBridgeHUDProps {
  hud: FragileBridgeHudSnapshot;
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

export function FragileBridgeHUD({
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
}: FragileBridgeHUDProps) {
  return (
    <div
      data-testid="fragile-bridge-hud"
      className={`pointer-events-none fixed inset-0 z-30 flex flex-col justify-between px-3 pb-3 sm:px-4 sm:pb-4 ${
        compactTop ? 'pt-3 sm:pt-4' : 'pt-16 sm:pt-16'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex flex-col gap-1.5 rounded-xl border border-sky-400/55 bg-[#0d131c]/92 px-3 py-2 shadow-xl backdrop-blur-sm ${
            shortMode ? 'w-[196px]' : 'w-[248px]'
          }`}
        >
          <div className="flex items-center justify-between gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] font-black tracking-wide text-sky-300">
              <Waves className="h-3.5 w-3.5" />
              {hud.lang === 'id' ? 'JEMBATAN RAPUH' : 'FRAGILE BRIDGE'}
            </span>
            {hud.slowMoActive ? (
              <span className="inline-flex items-center gap-0.5 rounded bg-rose-600 px-1.5 py-0.5 text-[9px] font-black text-white">
                <Zap className="h-2.5 w-2.5 fill-current" />
                0.36×
              </span>
            ) : (
              <span className="text-[10px] font-extrabold text-amber-300">
                {hud.intactPlanks}/{hud.totalPlanks}
              </span>
            )}
          </div>

          <ul className="space-y-0.5" aria-label="Daftar kendaraan uji jembatan">
            {hud.checklist.map((item) => (
              <li
                key={item.index}
                className={`flex items-center justify-between gap-1.5 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                  item.active ? 'bg-sky-500/20 text-white' : 'text-slate-300'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 truncate">
                  <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.colorHex }} />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.result === 'pass' ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-label="Lolos" />
                ) : item.result === 'splash' ? (
                  <XCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" aria-label="Nyebur" />
                ) : (
                  <Circle className="h-3 w-3 shrink-0 text-slate-500" aria-label="Menunggu" />
                )}
              </li>
            ))}
          </ul>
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
          className={`pointer-events-none mx-auto mt-[20vh] mb-auto w-full rounded-2xl border-2 border-amber-400/85 bg-[#0d131c]/82 px-3 py-2.5 text-center shadow-2xl backdrop-blur-sm ${
            shortMode ? 'max-w-[336px]' : 'max-w-[420px]'
          }`}
        >
          <div className={`${shortMode ? 'text-sm' : 'text-base sm:text-xl'} font-black tracking-wide text-amber-300`}>
            {hud.guessPrompt.title}
          </div>
          <div className="mt-0.5 text-[10px] font-bold text-slate-200">{hud.guessPrompt.subtitle}</div>
          <div className="mt-2 grid grid-cols-3 gap-1.5">
            {hud.guessPrompt.choices.map((c) => (
              <div
                key={c.action}
                className="flex flex-col items-center rounded-xl border border-slate-600/60 bg-slate-900/90 px-1.5 py-1.5"
                style={{ borderColor: c.colorHex }}
              >
                <div className="text-[10px] font-black text-amber-300">{c.badgeText}</div>
                <VehicleChoiceIllustration
                  assetId={c.assetId}
                  colorHex={c.colorHex}
                  className="my-1 h-10 w-full max-w-[92px]"
                />
                <div className="w-full truncate text-[10px] font-extrabold" style={{ color: c.colorHex }}>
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
              hud.countdownValue > 0 ? 'text-6xl sm:text-7xl' : shortMode ? 'text-2xl' : 'text-3xl sm:text-4xl'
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
        <div className={`flex items-center justify-center gap-4 rounded-full border border-slate-500/45 bg-[#0d131c]/92 px-5 py-1.5 text-xs font-black shadow-xl backdrop-blur-sm ${shortMode ? 'max-w-[300px]' : ''}`}>
          <span className="text-emerald-400">LOLOS: {hud.passCount}</span>
          <span className="text-slate-500">·</span>
          <span className="text-rose-400">CEBUR: {hud.splashCount}</span>
          <span className="text-slate-500">·</span>
          <span className="text-sky-300">{hud.surfaceKind.toUpperCase()}</span>
        </div>
      </div>
    </div>
  );
}
