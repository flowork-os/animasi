import { Pause, Play, Repeat, RotateCcw, Square, Volume2, VolumeX, Zap } from 'lucide-react';
import type { CrashRaceHudSnapshot } from '../sim/crashRace/index.ts';
import { VehicleChoiceIllustration } from './VehicleChoiceIllustration.tsx';

interface CrashRaceHUDProps {
  hud: CrashRaceHudSnapshot;
  shortMode?: boolean;
  compactTop?: boolean;
  paused: boolean;
  muted: boolean;
  autoLoop?: boolean;
  onToggleAutoLoop?: () => void;
  onTogglePaused: () => void;
  onToggleMuted: () => void;
  onRestart: () => void;
  onStop?: () => void;
}

const STAGE_LABEL_ID: Record<string, string> = {
  intact: 'AMAN',
  smoking: 'BERASAP',
  burning: 'TERBAKAR',
  exploded: 'KO',
};

const STAGE_COLOR: Record<string, string> = {
  intact: '#22c55e',
  smoking: '#eab308',
  burning: '#f97316',
  exploded: '#ef4444',
};

export function CrashRaceHUD({
  hud,
  shortMode = false,
  compactTop = false,
  paused,
  muted,
  autoLoop = true,
  onToggleAutoLoop,
  onTogglePaused,
  onToggleMuted,
  onRestart,
  onStop,
}: CrashRaceHUDProps) {
  const isId = hud.lang === 'id';
  const heroColor = STAGE_COLOR[hud.heroStage] ?? '#22c55e';
  const isEdu = hud.variant === 'edu';

  return (
    <div
      data-testid={isEdu ? 'crash-edu-race-hud' : 'crash-race-hud'}
      className={`pointer-events-none fixed inset-0 z-30 flex flex-col justify-between px-3 pb-3 sm:px-4 sm:pb-4 ${
        compactTop ? 'pt-3 sm:pt-4' : 'pt-16 sm:pt-16'
      }`}
    >
      {/* Top row: standings + controls */}
      <div className="flex items-start justify-between gap-2">
        <div
          className={`flex flex-col gap-1.5 rounded-xl border ${isEdu ? 'border-cyan-400/60' : 'border-orange-400/50'} bg-[#0d131c]/90 px-3 py-2 shadow-xl backdrop-blur-sm ${
            shortMode ? 'w-[196px]' : 'w-[248px]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className={`text-[11px] font-black tracking-wide ${isEdu ? 'text-cyan-300' : 'text-amber-400'}`}>
              {isEdu ? 'CRASH EDUKASI' : 'STUNT CRASH RACE'}
            </span>
            {hud.slowMoActive && (
              <span className="inline-flex items-center gap-0.5 rounded bg-rose-600/90 px-1.5 py-0.5 text-[9px] font-black text-white">
                <Zap className="h-2.5 w-2.5 fill-current" />
                0.35×
              </span>
            )}
            {isEdu && hud.edu && !hud.slowMoActive && (
              <span className={`rounded px-1.5 py-0.5 text-[9px] font-black ${hud.edu.heroTurboActive ? 'bg-amber-400 text-slate-950' : 'bg-emerald-600/85 text-white'}`}>
                {hud.edu.heroTurboActive ? 'TURBO!' : `${hud.edu.heroCorrect}/${hud.edu.totalQuestions}`}
              </span>
            )}
          </div>
          <div className="space-y-1">
            {hud.standings.map((row) => (
              <div
                key={row.slotIndex}
                className={`flex items-center justify-between gap-1.5 rounded-md px-1.5 py-0.5 text-[11px] ${
                  row.isHero ? 'bg-sky-500/20 text-white' : 'text-slate-200'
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
                <span
                  className="shrink-0 text-[9px] font-extrabold"
                  style={{ color: STAGE_COLOR[row.stage] ?? '#22c55e' }}
                >
                  {isId ? (STAGE_LABEL_ID[row.stage] ?? row.stage.toUpperCase()) : row.stage.toUpperCase()}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
          {onToggleAutoLoop && (
            <button
              type="button"
              onClick={onToggleAutoLoop}
              aria-pressed={autoLoop}
              aria-label={autoLoop ? 'Matikan Auto-Loop' : 'Aktifkan Auto-Loop'}
              className={`flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-extrabold shadow-xl cursor-pointer transition-colors ${
                autoLoop
                  ? 'border-emerald-300/80 bg-emerald-600/95 text-white hover:bg-emerald-500'
                  : 'border-slate-500/50 bg-[#0d131c]/90 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Repeat className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{autoLoop ? 'Loop' : 'Sekali'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleMuted}
            aria-label={muted ? 'Aktifkan suara Crash Race' : 'Bisukan suara Crash Race'}
            className="flex items-center gap-1 rounded-xl border border-slate-500/50 bg-[#0d131c]/90 px-2.5 py-2 text-xs font-bold text-slate-100 shadow-xl hover:bg-slate-800 cursor-pointer"
          >
            {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-emerald-400" />}
            <span className="hidden sm:inline">{muted ? 'Bisu' : 'Suara'}</span>
          </button>
          <button
            type="button"
            onClick={onTogglePaused}
            aria-label={paused ? 'Lanjutkan Crash Race' : 'Jeda Crash Race'}
            className="flex items-center gap-1 rounded-xl border border-slate-500/50 bg-[#0d131c]/90 px-2.5 py-2 text-xs font-bold text-slate-100 shadow-xl hover:bg-slate-800 cursor-pointer"
          >
            {paused ? <Play className="h-3.5 w-3.5 fill-current text-emerald-400" /> : <Pause className="h-3.5 w-3.5 text-amber-300" />}
            <span className="hidden sm:inline">{paused ? 'Lanjut' : 'Jeda'}</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            aria-label="Balap Ulang Crash Race"
            className="flex items-center gap-1 rounded-xl border border-amber-400/70 bg-amber-500 px-2.5 py-2 text-xs font-extrabold text-slate-950 shadow-xl hover:bg-amber-400 cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Balap Ulang</span>
          </button>
          {onStop && (
            <button
              type="button"
              onClick={onStop}
              aria-label="Stop Crash Race"
              className="flex items-center gap-1.5 rounded-xl border border-rose-400/60 bg-rose-600/92 px-3 py-2 text-xs font-extrabold text-white shadow-xl transition hover:bg-rose-500 active:scale-95 cursor-pointer"
            >
              <Square className="h-3 w-3 fill-current" />
              <span>Stop</span>
            </button>
          )}
        </div>
      </div>

      {/* Center pre-start hook / active edu question / countdown / callout / ending CTA */}
      {hud.guessPrompt ? (
        <div
          className={`pointer-events-none mx-auto mt-1 mb-auto w-full rounded-2xl border-2 border-amber-400/85 bg-[#0d131c]/88 px-2.5 py-2 text-center shadow-2xl backdrop-blur-sm sm:fixed sm:left-1/2 sm:m-0 sm:-translate-x-1/2 ${
            compactTop ? 'sm:top-3' : 'sm:top-[64px]'
          } ${shortMode ? 'max-w-[330px]' : 'max-w-[420px]'}`}
        >
          <div className={`${shortMode ? 'text-xs sm:text-[13px]' : 'text-sm sm:text-base'} font-black tracking-wide text-amber-300 leading-tight`}>
            {hud.guessPrompt.title}
          </div>
          <div className="mt-0.5 text-[9.5px] font-bold text-slate-200">{hud.guessPrompt.subtitle}</div>
          <div className="mt-1.5 grid grid-cols-3 gap-1.5">
            {hud.guessPrompt.choices.map((c) => (
              <div
                key={c.action}
                className="flex flex-col items-center rounded-xl border bg-slate-900/92 px-1 py-1"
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
        <div className="pointer-events-none mx-auto my-auto max-w-[420px] rounded-2xl border-2 border-emerald-400/85 bg-[#0d131c]/88 px-5 py-3.5 text-center shadow-2xl backdrop-blur-sm">
          <div className="text-2xl font-black text-emerald-300 sm:text-3xl">{hud.endCta.headline}</div>
          <div className="mt-1 text-xs font-extrabold text-white sm:text-sm">{hud.endCta.subline}</div>
        </div>
      ) : (
        <>
          {isEdu && hud.edu?.activeQuestion && hud.countdownValue <= 0 && (
            <div
              className={`pointer-events-none mx-auto mt-1 mb-auto w-full rounded-2xl border-2 bg-[#0d131c]/88 px-3 py-1.5 text-center shadow-xl backdrop-blur-sm sm:fixed sm:left-1/2 sm:m-0 sm:-translate-x-1/2 ${
                compactTop ? 'sm:top-3' : 'sm:top-[64px]'
              } ${shortMode ? 'max-w-[330px]' : 'max-w-[450px]'}`}
              style={{ borderColor: hud.edu.activeQuestion.targetColorHex }}
            >
              <div className={`${shortMode ? 'text-xs' : 'text-sm'} font-black text-amber-300 leading-tight`}>
                {isId ? hud.edu.activeQuestion.promptId : hud.edu.activeQuestion.promptEn}
              </div>
              <div className="mt-1 grid grid-cols-3 gap-1.5">
                {hud.edu.gates.map((g) => (
                  <div
                    key={g.laneIndex}
                    className="rounded-lg px-1 py-0.5 text-[9.5px] font-black text-slate-950 truncate"
                    style={{ backgroundColor: g.colorHex }}
                  >
                    {g.badge}: {g.label}
                  </div>
                ))}
              </div>
            </div>
          )}
          {(hud.countdownValue > 0 || hud.calloutText) && (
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
        </>
      )}

      {/* Bottom-left hero damage card */}
      <div className="flex items-end justify-between">
        <div className="w-[220px] rounded-xl border border-slate-500/45 bg-[#0d131c]/90 px-3 py-2 shadow-xl backdrop-blur-sm">
          <div className="mb-1 flex items-center justify-between text-[10px] font-extrabold text-slate-200">
            <span>{isId ? 'KERUSAKAN JAGOAN' : 'HERO DAMAGE'}</span>
            <span className="text-amber-300">#{hud.heroRank}</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-150"
              style={{
                width: `${Math.max(0, Math.min(100, hud.heroDamagePct))}%`,
                backgroundColor: heroColor,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
