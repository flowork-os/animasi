import {
  VCLIP_CAMERAS,
  VCLIP_COLOR_GRADES,
  VCLIP_SETPIECE_OPTIONS,
  VCLIP_SPOT_FILTER_OPTIONS,
  type VClipProjectConfig,
  type VClipSegment,
  type VClipSetpieceId,
} from '../../../sim/vclip/index.ts';
import { MAP_IDS, MAP_MANIFESTS } from '../../../maps/registry.generated.ts';
import {
  VCLIP_ACTIONS_PLUGINS,
  VCLIP_STAGES_PLUGINS,
  VCLIP_WEATHER_PLUGINS,
} from '../../../vclip/registry.generated.ts';

interface Props {
  config: VClipProjectConfig;
  activeSegmentIndex: number;
  onSeekToSegment: (seg: VClipSegment) => void;
  onUpdateSegment: (segmentId: string, patch: Partial<VClipSegment>) => void;
}

function fmtSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function VClipStoryboardTab({ config, activeSegmentIndex, onSeekToSegment, onUpdateSegment }: Props) {
  const activeSeg = config.segments[Math.min(config.segments.length - 1, Math.max(0, activeSegmentIndex))];

  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {config.segments.map((seg, idx) => {
          const active = idx === activeSegmentIndex;
          return (
            <button
              key={seg.id}
              type="button"
              onClick={() => onSeekToSegment(seg)}
              className={`shrink-0 w-36 text-left p-2 rounded-lg border transition-colors cursor-pointer ${
                active ? 'bg-amber-500/15 border-amber-400/70' : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] font-semibold text-slate-100">
                <span className="truncate">{seg.label}</span>
                <span className="font-mono-num text-slate-400">{fmtSec(seg.startSec)}</span>
              </div>
              <div className="text-[10px] text-slate-400 truncate mt-0.5">
                {VCLIP_ACTIONS_PLUGINS.find((a) => a.id === seg.action)?.label ?? seg.action}
              </div>
            </button>
          );
        })}
      </div>

      {activeSeg && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
            <select
              aria-label={`Peta Asli (${MAP_IDS.length} Map)`}
              value={activeSeg.worldMapId ?? ''}
              onChange={(e) => onUpdateSegment(activeSeg.id, { worldMapId: e.target.value || undefined, setpieceId: e.target.value ? 'none' : activeSeg.setpieceId })}
              className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-amber-400/40 text-xs text-slate-100"
            >
              <option value="">{MAP_IDS.length} Peta: Auto / Stage</option>
              {MAP_IDS.map((id) => (
                <option key={id} value={id}>{MAP_MANIFESTS[id]?.name ?? id}</option>
              ))}
            </select>
            <select
              aria-label="Setpiece / Interior MV"
              value={activeSeg.setpieceId ?? 'none'}
              onChange={(e) => onUpdateSegment(activeSeg.id, { setpieceId: e.target.value as VClipSetpieceId })}
              className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-amber-400/30 text-xs text-slate-100"
            >
              {VCLIP_SETPIECE_OPTIONS.map((sp) => (
                <option key={sp.id} value={sp.id}>Set: {sp.label}</option>
              ))}
            </select>
            <select
              aria-label="Aksi adegan"
              value={activeSeg.action}
              onChange={(e) => onUpdateSegment(activeSeg.id, { action: e.target.value as VClipSegment['action'] })}
              className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
            >
              {VCLIP_ACTIONS_PLUGINS.map((a) => <option key={a.id} value={a.id}>Aksi: {a.label}</option>)}
            </select>
            <select
              aria-label="Cuaca adegan"
              value={activeSeg.weather}
              onChange={(e) => onUpdateSegment(activeSeg.id, { weather: e.target.value as VClipSegment['weather'] })}
              className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
            >
              {VCLIP_WEATHER_PLUGINS.map((w) => <option key={w.id} value={w.id}>Cuaca: {w.label}</option>)}
            </select>
            <select
              aria-label="Color grading adegan"
              value={activeSeg.colorGrade}
              onChange={(e) => onUpdateSegment(activeSeg.id, { colorGrade: e.target.value as VClipSegment['colorGrade'] })}
              className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
            >
              {VCLIP_COLOR_GRADES.map((g) => <option key={g.id} value={g.id}>Warna: {g.label}</option>)}
            </select>
            <select
              aria-label="Kamera adegan"
              value={activeSeg.camera}
              onChange={(e) => onUpdateSegment(activeSeg.id, { camera: e.target.value as VClipSegment['camera'] })}
              className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
            >
              {VCLIP_CAMERAS.map((c) => <option key={c.id} value={c.id}>Kam: {c.label}</option>)}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter Spot Peta"
              value={activeSeg.spotZone ?? 'auto'}
              onChange={(e) => onUpdateSegment(activeSeg.id, { spotZone: e.target.value as VClipSegment['spotZone'], spotId: undefined })}
              className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-sky-400/35 text-xs text-slate-100"
            >
              {VCLIP_SPOT_FILTER_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>Spot: {opt.label}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => onUpdateSegment(activeSeg.id, { spotOffset: (activeSeg.spotOffset ?? 0) + 1, spotId: undefined })}
              className="px-2.5 py-1.5 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-xs font-medium text-sky-200 cursor-pointer"
            >
              Acak Spot Berikutnya
            </button>
            {(activeSeg.spotOffset ?? 0) > 0 && (
              <span className="text-[11px] font-mono-num text-slate-400">
                Geser Spot #{activeSeg.spotOffset}
              </span>
            )}
            {!activeSeg.worldMapId && (
              <select
                aria-label="Map adegan"
                value={activeSeg.mapId}
                onChange={(e) => onUpdateSegment(activeSeg.id, { mapId: e.target.value as VClipSegment['mapId'], worldMapId: undefined, setpieceId: 'none' })}
                className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/10 text-xs text-slate-300"
              >
                {VCLIP_STAGES_PLUGINS.map((m) => <option key={m.id} value={m.id}>Stage Fallback: {m.label}</option>)}
              </select>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

