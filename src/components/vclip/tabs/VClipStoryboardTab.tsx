import { useState } from 'react';
import { Lock, RotateCcw, Shuffle, Unlock } from 'lucide-react';
import {
  filterVClipActionsByCategory,
  getVClipUniversalMapIds,
  VCLIP_ACTION_FILTER_CHIPS,
  VCLIP_ANGLE_CLASS_SPECS,
  VCLIP_ANGLE_CLASSES,
  VCLIP_CAMERAS,
  VCLIP_COLOR_GRADES,
  VCLIP_SETPIECE_OPTIONS,
  VCLIP_SPOT_FILTER_OPTIONS,
  type VClipActionFilterCategory,
  type VClipAngleClass,
  type VClipProjectConfig,
  type VClipSegment,
  type VClipSetpieceId,
} from '../../../sim/vclip/index.ts';
import { MAP_MANIFESTS } from '../../../maps/registry.generated.ts';
import {
  VCLIP_ACTIONS_PLUGINS,
  VCLIP_WEATHER_PLUGINS,
} from '../../../vclip/registry.generated.ts';
import { VCLIP_WALLPAPERS } from '../../../vclip/wallpapers.generated.ts';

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
  const [actionCat, setActionCat] = useState<VClipActionFilterCategory>('all');
  const activeSeg = config.segments[Math.min(config.segments.length - 1, Math.max(0, activeSegmentIndex))];
  const universalMaps = getVClipUniversalMapIds();
  const ov = activeSeg?.overrides ?? {};
  const filteredActions = filterVClipActionsByCategory(VCLIP_ACTIONS_PLUGINS, actionCat);
  const actionOptions = activeSeg && !filteredActions.some((a) => a.id === activeSeg.action)
    ? [...filteredActions, ...VCLIP_ACTIONS_PLUGINS.filter((a) => a.id === activeSeg.action)]
    : filteredActions;

  const updateOv = (patch: Partial<NonNullable<VClipSegment['overrides']>>) => {
    if (!activeSeg) return;
    onUpdateSegment(activeSeg.id, { overrides: { ...ov, ...patch } });
  };

  const cycleAngle = () => {
    if (!activeSeg) return;
    const currIdx = Math.max(0, VCLIP_ANGLE_CLASSES.indexOf((ov.angleClass ?? 'medium_story') as VClipAngleClass));
    const nextClass = VCLIP_ANGLE_CLASSES[(currIdx + 1) % VCLIP_ANGLE_CLASSES.length];
    updateOv({ angleClass: nextClass });
  };

  const applyToAll = () => {
    if (!activeSeg) return;
    for (const seg of config.segments) {
      if (seg.overrides?.locked) continue;
      onUpdateSegment(seg.id, {
        worldMapId: activeSeg.worldMapId,
        weather: activeSeg.weather,
        colorGrade: activeSeg.colorGrade,
        overrides: { ...(seg.overrides ?? {}), wallpaperId: ov.wallpaperId, ambientEnabled: ov.ambientEnabled },
      });
    }
  };

  const resetAuto = () => {
    if (!activeSeg) return;
    onUpdateSegment(activeSeg.id, { worldMapId: undefined, setpieceId: 'none', spotZone: 'auto', spotId: undefined, spotOffset: 0, overrides: {} });
  };

  return (
    <div className="space-y-2.5">
      <div className="flex gap-2 overflow-x-auto pb-1">
        {config.segments.map((seg, idx) => {
          const active = idx === activeSegmentIndex;
          const locked = Boolean(seg.overrides?.locked);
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
                <span className="truncate flex items-center gap-1">
                  {locked && <Lock className="w-2.5 h-2.5 text-amber-300 shrink-0" />}
                  {seg.label}
                </span>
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
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-1.5">
            <select
              aria-label={`Peta Universal (${universalMaps.length} Map)`}
              value={activeSeg.worldMapId ?? ''}
              onChange={(e) => onUpdateSegment(activeSeg.id, { worldMapId: e.target.value || undefined, setpieceId: e.target.value ? 'none' : activeSeg.setpieceId })}
              className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-amber-400/40 text-xs text-slate-100"
            >
              <option value="">{universalMaps.length} Map: Auto</option>
              {universalMaps.map((id) => <option key={id} value={id}>{MAP_MANIFESTS[id]?.name ?? id}</option>)}
            </select>
            <select
              aria-label="Setpiece / Interior MV"
              value={activeSeg.setpieceId ?? 'none'}
              onChange={(e) => onUpdateSegment(activeSeg.id, { setpieceId: e.target.value as VClipSetpieceId })}
              className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-amber-400/30 text-xs text-slate-100"
            >
              {VCLIP_SETPIECE_OPTIONS.map((sp) => <option key={sp.id} value={sp.id}>Set: {sp.label}</option>)}
            </select>
            <select
              aria-label="Aksi adegan"
              value={activeSeg.action}
              onChange={(e) => onUpdateSegment(activeSeg.id, { action: e.target.value as VClipSegment['action'] })}
              className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
            >
              {actionOptions.map((a) => <option key={a.id} value={a.id}>Aksi: {a.label}</option>)}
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

          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter kategori aksi">
            {VCLIP_ACTION_FILTER_CHIPS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setActionCat(c.id)}
                className={`px-2 py-0.5 rounded text-[10px] font-medium border cursor-pointer transition-colors ${
                  actionCat === c.id
                    ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                    : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
            <select
              aria-label="Kelas Angle Kamera"
              value={ov.angleClass ?? ''}
              onChange={(e) => updateOv({ angleClass: e.target.value || undefined })}
              className="px-2 py-1 rounded-md bg-[#181e2a] border border-sky-400/40 text-xs text-slate-100"
            >
              <option value="">Angle: Auto Anti-Radius</option>
              {VCLIP_ANGLE_CLASSES.map((ac) => (
                <option key={ac} value={ac}>Angle: {VCLIP_ANGLE_CLASS_SPECS[ac].label}</option>
              ))}
            </select>
            <select
              aria-label="Wallpaper Langit Sesi"
              value={ov.wallpaperId ?? ''}
              onChange={(e) => updateOv({ wallpaperId: e.target.value || undefined })}
              className="px-2 py-1 rounded-md bg-[#181e2a] border border-indigo-400/35 text-xs text-slate-100 max-w-[180px]"
            >
              <option value="">Langit: Ikut Global</option>
              {VCLIP_WALLPAPERS.map((w) => <option key={w.id} value={w.id}>{w.label}</option>)}
            </select>
            <select
              aria-label="Filter Spot Peta"
              value={activeSeg.spotZone ?? 'auto'}
              onChange={(e) => onUpdateSegment(activeSeg.id, { spotZone: e.target.value as VClipSegment['spotZone'], spotId: undefined })}
              className="px-2 py-1 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
            >
              {VCLIP_SPOT_FILTER_OPTIONS.map((opt) => <option key={opt.id} value={opt.id}>Spot: {opt.label}</option>)}
            </select>
            <button type="button" onClick={cycleAngle}
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-sky-200 cursor-pointer">
              <Shuffle className="w-3 h-3" /> Acak Angle
            </button>
            <button type="button" onClick={() => onUpdateSegment(activeSeg.id, { spotOffset: (activeSeg.spotOffset ?? 0) + 1, spotId: undefined })}
              className="px-2 py-1 rounded-md bg-white/[0.04] hover:bg-white/10 border border-white/15 text-slate-200 cursor-pointer">
              Acak Spot
            </button>
            <button type="button" onClick={() => updateOv({ ambientEnabled: ov.ambientEnabled === false ? true : false })}
              className={`px-2 py-1 rounded-md border cursor-pointer ${
                ov.ambientEnabled === false ? 'bg-white/[0.02] border-white/10 text-slate-500' : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
              }`}>
              Ambient {ov.ambientEnabled === false ? 'Off' : 'On'}
            </button>
            <button type="button" onClick={() => updateOv({ locked: !ov.locked })}
              className={`flex items-center gap-1 px-2 py-1 rounded-md border cursor-pointer ${
                ov.locked ? 'bg-amber-500/20 border-amber-400/60 text-amber-200' : 'bg-white/[0.03] border-white/10 text-slate-300'
              }`}>
              {ov.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3 opacity-60" />} Kunci
            </button>
            <button type="button" onClick={applyToAll}
              className="px-2 py-1 rounded-md bg-white/[0.04] hover:bg-white/10 border border-white/15 text-slate-200 cursor-pointer">
              Terapkan Semua
            </button>
            <button type="button" onClick={resetAuto}
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/[0.03] hover:bg-rose-500/15 border border-white/10 text-slate-300 hover:text-rose-200 cursor-pointer">
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
