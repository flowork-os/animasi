import { Pause, Play, RotateCcw, Route, Square, Trash2, Undo2 } from 'lucide-react';
import type { RunSettings } from '../../sim/types.ts';
import { TrafficToggle, WeaponPicker } from './SharedPickers.tsx';

export function FreePlaySection({
  run,
  targetAssetId,
  targetWeaponOverride,
  onChangeTargetWeapon,
  onStartFreePlay,
  onUpdate,
}: {
  run: RunSettings;
  targetAssetId?: string | null;
  targetWeaponOverride?: string | null;
  onChangeTargetWeapon?: (weaponId: string) => void;
  onStartFreePlay?: () => void;
  onUpdate: (patch: Partial<RunSettings>) => void;
}) {
  return (
    <div className="space-y-2.5">
      <WeaponPicker
        targetAssetId={targetAssetId}
        targetWeaponOverride={targetWeaponOverride}
        onChangeTargetWeapon={onChangeTargetWeapon}
      />

      {onStartFreePlay && (
        <button
          type="button"
          onClick={onStartFreePlay}
          className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer transition-colors shadow"
        >
          <Play className="w-3.5 h-3.5 fill-current" />
          <span>Mulai Main Bebas</span>
        </button>
      )}

      <div className="rounded-md bg-slate-900/75 border border-slate-700/50 p-2 text-[10px] text-slate-300 space-y-1">
        <div className="font-bold text-emerald-300 uppercase tracking-wider text-[9px]">Kontrol Cepat</div>
        <div><span className="font-bold text-slate-100">WASD / Panah</span> · Gerak &amp; Kemudi</div>
        <div><span className="font-bold text-amber-300">[F]</span> · Masuk / Keluar Kendaraan</div>
        <div><span className="font-bold text-sky-300">[E]</span> · Tembak · <span className="font-bold text-slate-100">Space</span> · Lompat / Terbang</div>
        <div><span className="font-bold text-slate-100">[C]</span> · Trailer · <span className="font-bold text-slate-100">[R]</span> · Repair</div>
      </div>

      <TrafficToggle autoTraffic={run.autoTraffic} onUpdate={onUpdate} />

      <label className="flex items-center justify-between text-[11px] text-sky-200 cursor-pointer">
        <span>Slow-Mo Tabrakan</span>
        <input
          type="checkbox"
          checked={run.crashSlowMo ?? true}
          onChange={(e) => onUpdate({ crashSlowMo: e.target.checked })}
          className="accent-sky-500 cursor-pointer"
        />
      </label>
    </div>
  );
}

export function TrackRunSection({
  run,
  waypointCount,
  lockDrawingTrack = false,
  onUpdate,
  onStartTrackRun,
  onUndoPoint,
  onClearTrack,
  onResetRunVehicles,
}: {
  run: RunSettings;
  waypointCount: number;
  lockDrawingTrack?: boolean;
  onUpdate: (patch: Partial<RunSettings>) => void;
  onStartTrackRun?: () => void;
  onUndoPoint: () => void;
  onClearTrack: () => void;
  onResetRunVehicles: () => void;
}) {
  const kmh = Math.round(run.speed * 3.6);
  const drawOn = lockDrawingTrack ? true : run.drawingTrack;
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>Titik Jalur Aktif</span>
        <span className="font-mono-num font-bold text-amber-300">{waypointCount} titik</span>
      </div>

      <div className="grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => {
            if (lockDrawingTrack) {
              onUpdate({ drawingTrack: true, loop: true });
              return;
            }
            onUpdate({ drawingTrack: !run.drawingTrack });
          }}
          className={`flex items-center justify-center gap-1 py-1.5 px-1 rounded text-[11px] font-semibold transition-colors ${
            lockDrawingTrack ? 'cursor-default' : 'cursor-pointer'
          } ${
            drawOn
              ? 'bg-sky-500 text-slate-950'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600/40'
          }`}
          title={lockDrawingTrack ? 'Mode jalur selalu aktif — klik tanah untuk menambah titik lintasan' : 'Klik tanah untuk menambah titik lintasan'}
        >
          <Route className="w-3 h-3" />
          <span>{drawOn ? 'Aktif' : 'Jalur'}</span>
        </button>
        <button
          type="button"
          onClick={onUndoPoint}
          className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-[11px] text-slate-200 cursor-pointer"
          title="Hapus titik terakhir"
        >
          <Undo2 className="w-3 h-3" />
          <span>Undo</span>
        </button>
        <button
          type="button"
          onClick={onClearTrack}
          className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-red-500/20 hover:text-red-300 border border-slate-600/40 text-[11px] text-slate-300 cursor-pointer"
          title="Hapus seluruh lintasan"
        >
          <Trash2 className="w-3 h-3" />
          <span>Hapus</span>
        </button>
      </div>

      <div className="grid grid-cols-3 gap-1">
        <button
          type="button"
          onClick={() => {
            if (!run.active && onStartTrackRun) {
              onStartTrackRun();
            } else {
              onUpdate({ active: !run.active, paused: false, drawingTrack: false });
            }
          }}
          className={`flex items-center justify-center gap-1 py-1.5 rounded text-xs font-bold cursor-pointer transition-colors ${
            run.active
              ? 'bg-red-500 hover:bg-red-400 text-white'
              : 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
          }`}
        >
          {run.active ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
          <span>{run.active ? 'Stop' : 'RUN'}</span>
        </button>
        <button
          type="button"
          disabled={!run.active}
          onClick={() => onUpdate({ paused: !run.paused })}
          className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-600/40 text-[11px] text-slate-200 cursor-pointer"
        >
          <Pause className="w-3 h-3" />
          <span>{run.paused ? 'Lanjut' : 'Jeda'}</span>
        </button>
        <button
          type="button"
          onClick={onResetRunVehicles}
          className="flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-[11px] text-slate-200 cursor-pointer"
          title="Kembalikan ke titik awal"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Awal</span>
        </button>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-slate-400">Kecepatan RUN</span>
          <span className="font-mono-num font-semibold text-amber-300">{kmh} km/j</span>
        </div>
        <input
          type="range"
          min={3}
          max={32}
          step={1}
          value={run.speed}
          onChange={(e) => onUpdate({ speed: Number(e.target.value) })}
          className="w-full studio-range"
          aria-label="Kecepatan RUN"
        />
      </div>

      <label className="flex items-center justify-between text-[11px] text-slate-300 cursor-pointer">
        <span>Putar Ulang (Loop)</span>
        <input
          type="checkbox"
          checked={run.loop}
          onChange={(e) => onUpdate({ loop: e.target.checked })}
          className="accent-emerald-500 cursor-pointer"
        />
      </label>

      <TrafficToggle autoTraffic={run.autoTraffic} onUpdate={onUpdate} />
    </div>
  );
}
