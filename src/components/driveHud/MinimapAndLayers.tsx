import { Circle, Compass, Square, Trash2 } from 'lucide-react';
import type { HudTelemetry, RecordedLayer, SceneObject } from '../../sim/types.ts';

export function MinimapAndLayers({
  telemetry,
  objects,
  terrainSize,
  isRecordingLayer,
  recordedLayers,
  onToggleRecordLayer,
  onDeleteLayer,
}: {
  telemetry: HudTelemetry;
  objects: SceneObject[];
  terrainSize: number;
  isRecordingLayer: boolean;
  recordedLayers: RecordedLayer[];
  onToggleRecordLayer: () => void;
  onDeleteLayer: (id: string) => void;
}) {
  const half = terrainSize / 2;
  const toRadar = (v: number) => `${Math.max(4, Math.min(96, ((v + half) / terrainSize) * 100))}%`;

  return (
    <>
      <div className="fixed top-[72px] left-3 w-32 h-32 rounded-lg bg-[#0d131c]/88 border border-slate-500/30 shadow-xl overflow-hidden pointer-events-auto">
        <div className="absolute inset-0">
          {objects.map((o) => {
            if (o.name === telemetry.activeObjectName) return null;
            return (
              <span
                key={o.id}
                className={`absolute w-1.5 h-1.5 rounded-full -translate-x-1/2 -translate-y-1/2 ${
                  o.interaction === 'vehicle' || o.interaction === 'aircraft'
                    ? 'bg-sky-400'
                    : o.interaction === 'dynamic'
                      ? 'bg-pink-400'
                      : 'bg-slate-400/60'
                }`}
                style={{ left: toRadar(o.position.x), top: toRadar(o.position.z) }}
              />
            );
          })}
          <span
            className="absolute w-2.5 h-2.5 rounded-full bg-amber-400 border border-slate-950 -translate-x-1/2 -translate-y-1/2"
            style={{
              left: toRadar(telemetry.playerPos.x),
              top: toRadar(telemetry.playerPos.z),
            }}
          />
        </div>
        <div className="absolute bottom-1 left-1.5 right-1.5 flex items-center justify-between text-[9px] font-mono-num text-slate-300">
          <span className="flex items-center gap-0.5">
            <Compass className="w-2.5 h-2.5 text-amber-400" />
            {Math.round(telemetry.headingDeg)}°
          </span>
          <span>{telemetry.fps} FPS</span>
        </div>
      </div>

      <div className="fixed top-[210px] left-3 w-44 rounded-lg bg-[#0d131c]/88 border border-slate-500/30 p-2 space-y-1.5 pointer-events-auto">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
            Multi-Layer ({recordedLayers.length})
          </span>
          <button
            type="button"
            onClick={onToggleRecordLayer}
            className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold cursor-pointer ${
              isRecordingLayer
                ? 'bg-rose-600 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-amber-300'
            }`}
          >
            {isRecordingLayer ? (
              <>
                <Square className="w-2.5 h-2.5 fill-current" /> Stop
              </>
            ) : (
              <>
                <Circle className="w-2.5 h-2.5 fill-rose-500 text-rose-500" /> Rekam
              </>
            )}
          </button>
        </div>
        {recordedLayers.length > 0 && (
          <div className="space-y-1 max-h-20 overflow-y-auto studio-scroll">
            {recordedLayers.map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between px-1.5 py-0.5 rounded bg-slate-800/80 text-[10px] text-slate-200"
              >
                <span className="truncate">{l.name}</span>
                <button
                  type="button"
                  onClick={() => onDeleteLayer(l.id)}
                  className="text-slate-400 hover:text-red-300 cursor-pointer"
                  aria-label="Hapus layer"
                >
                  <Trash2 className="w-2.5 h-2.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
