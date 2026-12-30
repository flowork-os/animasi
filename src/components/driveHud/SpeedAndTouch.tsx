import type { HudTelemetry } from '../../sim/types.ts';

export function SpeedAndTouch({
  telemetry,
  onTouchInput,
}: {
  telemetry: HudTelemetry;
  onTouchInput: (patch: Partial<{ throttle: number; steer: number; brake: boolean; ascend: number }>) => void;
}) {
  return (
    <>
      <div className="fixed bottom-3 right-3 rounded-lg bg-[#0d131c]/92 border border-slate-500/30 shadow-2xl px-4 py-2.5 flex items-end gap-4 pointer-events-auto">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-slate-400 truncate max-w-[140px]">
            {telemetry.activeObjectName}
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-4xl font-bold font-mono-num text-amber-400 leading-none">
              {telemetry.speedKmh}
            </span>
            <span className="text-xs font-mono-num text-slate-300">km/j</span>
          </div>
        </div>
        <div className="flex flex-col items-end justify-between border-l border-slate-600/40 pl-3 gap-1">
          {telemetry.isAircraft ? (
            <>
              <span className="text-[9px] uppercase tracking-wider text-sky-400">ALT</span>
              <span className="text-lg font-bold font-mono-num text-sky-300 leading-none">
                {telemetry.altitudeM}m
              </span>
            </>
          ) : (
            <>
              <span className="text-[9px] uppercase tracking-wider text-slate-400">GEAR</span>
              <span className="text-xl font-bold font-mono-num text-emerald-400 leading-none">
                {telemetry.gear}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="hidden [@media(pointer:coarse)]:flex fixed bottom-24 left-3 right-3 justify-between pointer-events-none">
        <div className="flex gap-2 pointer-events-auto">
          <button
            type="button"
            onPointerDown={() => onTouchInput({ steer: 1 })}
            onPointerUp={() => onTouchInput({ steer: 0 })}
            onPointerCancel={() => onTouchInput({ steer: 0 })}
            className="w-12 h-12 rounded-lg bg-[#0d131c]/80 border border-slate-500/40 text-lg font-bold text-white"
          >
            ◀
          </button>
          <button
            type="button"
            onPointerDown={() => onTouchInput({ steer: -1 })}
            onPointerUp={() => onTouchInput({ steer: 0 })}
            onPointerCancel={() => onTouchInput({ steer: 0 })}
            className="w-12 h-12 rounded-lg bg-[#0d131c]/80 border border-slate-500/40 text-lg font-bold text-white"
          >
            ▶
          </button>
        </div>
        <div className="flex gap-2 pointer-events-auto">
          <button
            type="button"
            onPointerDown={() => onTouchInput({ throttle: -1 })}
            onPointerUp={() => onTouchInput({ throttle: 0 })}
            onPointerCancel={() => onTouchInput({ throttle: 0 })}
            className="w-12 h-12 rounded-lg bg-rose-600/80 border border-rose-300/40 text-xs font-bold text-white"
          >
            R
          </button>
          <button
            type="button"
            onPointerDown={() => onTouchInput({ throttle: 1 })}
            onPointerUp={() => onTouchInput({ throttle: 0 })}
            onPointerCancel={() => onTouchInput({ throttle: 0 })}
            className="w-14 h-12 rounded-lg bg-emerald-600/85 border border-emerald-300/40 text-xs font-bold text-white"
          >
            GAS
          </button>
        </div>
      </div>
    </>
  );
}
