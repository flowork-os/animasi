import { useState } from 'react';
import {
  VCLIP_CAMEO_ENTITY_IDS,
  VCLIP_REAL_VEHICLE_IDS,
  type VClipCastMode,
  type VClipProjectConfig,
  type VClipSegment,
  type VClipVehicleId,
} from '../../../sim/vclip/index.ts';
import { ENTITY_MANIFESTS } from '../../../entities/registry.generated.ts';
import { VCLIP_ACTIONS_PLUGINS, VCLIP_VEHICLES_PLUGINS } from '../../../vclip/registry.generated.ts';
import { VClipStyleControls } from './VClipStyleControls.tsx';

interface Props {
  config: VClipProjectConfig;
  activeSeg?: VClipSegment;
  onSelectCast: (cast: VClipCastMode) => void;
  onUpdateConfig: (patch: Partial<VClipProjectConfig>) => void;
  onUpdateSegment: (segmentId: string, patch: Partial<VClipSegment>) => void;
}

const CAR_COLORS = ['#374151', '#9f3b32', '#1e293b', '#cbd5e1', '#1f4e5f', '#d97706'];

export function VClipCastTab({ config, activeSeg, onSelectCast, onUpdateConfig, onUpdateSegment }: Props) {
  const [editTarget, setEditTarget] = useState<'girl' | 'boy'>(config.cast === 'boy' ? 'boy' : 'girl');
  const shownTarget = config.cast === 'duo' ? editTarget : config.cast;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
      <div className="lg:col-span-4 space-y-2.5">
        <div>
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-1.5">Pemeran Utama</div>
          <div className="grid grid-cols-3 gap-1.5">
            {([['girl', 'Cewek'], ['boy', 'Cowok'], ['duo', 'Duo']] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => { onSelectCast(id); if (id !== 'duo') setEditTarget(id); }}
                className={`py-1.5 rounded-md text-xs font-medium border cursor-pointer ${
                  config.cast === id ? 'bg-amber-500 text-slate-950 border-amber-400' : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <label className="mt-2 flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-white/[0.03] border border-white/10 text-[11px] text-slate-200 cursor-pointer">
            <span>Mode Scenery (Tanpa Karakter)</span>
            <input type="checkbox" aria-label="Mode Scenery tanpa karakter" checked={Boolean(config.sceneryOnly)} onChange={(e) => onUpdateConfig({ sceneryOnly: e.target.checked })} className="accent-amber-500" />
          </label>
        </div>

        <div className="p-2.5 rounded-lg bg-white/[0.03] border border-white/10 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">Mobil</span>
            <select
              aria-label="Model mobil"
              value={config.vehicleId ?? 'sedan'}
              onChange={(e) => onUpdateConfig({ vehicleId: e.target.value as VClipVehicleId })}
              className="px-2 py-1 rounded bg-[#181e2a] border border-white/15 text-[11px] text-slate-100"
            >
              {VCLIP_VEHICLES_PLUGINS.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            {CAR_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Warna mobil ${hex}`}
                onClick={() => onUpdateConfig({ carColor: hex })}
                className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                  config.carColor.toLowerCase() === hex ? 'border-amber-400 scale-110' : 'border-white/20'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
            <input
              type="color"
              aria-label="Pilih warna mobil bebas"
              value={config.carColor}
              onChange={(e) => onUpdateConfig({ carColor: e.target.value })}
              className="w-6 h-6 rounded cursor-pointer bg-transparent border-0 p-0 ml-auto"
            />
          </div>
          <select
            aria-label="Entitas Kendaraan Asli"
            value={config.entityVehicleId ?? ''}
            onChange={(e) => onUpdateConfig({ entityVehicleId: e.target.value || undefined })}
            className="w-full px-2 py-1 rounded bg-[#181e2a] border border-white/15 text-[11px] text-slate-100"
          >
            <option value="">Entitas Asli: Standar MV</option>
            {VCLIP_REAL_VEHICLE_IDS.map((id) => (
              <option key={id} value={id}>{ENTITY_MANIFESTS[id]?.name ?? id}</option>
            ))}
          </select>
          <select
            aria-label="Cameo Latar"
            value={config.cameoEntityId ?? ''}
            onChange={(e) => onUpdateConfig({ cameoEntityId: e.target.value || undefined })}
            className="w-full px-2 py-1 rounded bg-[#181e2a] border border-white/15 text-[11px] text-slate-100"
          >
            <option value="">Cameo Latar: Kosong</option>
            {VCLIP_CAMEO_ENTITY_IDS.map((id) => (
              <option key={id} value={id}>Cameo: {ENTITY_MANIFESTS[id]?.name ?? id}</option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Uji Aksi ({activeSeg?.label ?? 'Shot'})
          </div>
          <div className="grid grid-cols-2 gap-1">
            {VCLIP_ACTIONS_PLUGINS.filter((a) => !a.duoOnly || config.cast === 'duo').slice(0, 4).map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => activeSeg && onUpdateSegment(activeSeg.id, { action: a.id as VClipSegment['action'] })}
                className={`px-2 py-1 rounded text-[11px] text-left truncate border cursor-pointer ${
                  activeSeg?.action === a.id
                    ? 'bg-amber-500/20 text-amber-200 border-amber-400/50'
                    : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                }`}
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="lg:col-span-8 space-y-2">
        {config.cast === 'duo' && (
          <div className="flex items-center gap-1.5">
            {(['girl', 'boy'] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setEditTarget(g)}
                className={`px-2.5 py-1 rounded text-xs border cursor-pointer ${
                  editTarget === g ? 'bg-amber-500/20 text-amber-200 border-amber-400/50' : 'bg-white/5 text-slate-400 border-white/10'
                }`}
              >
                {g === 'girl' ? 'Kustom Cewek' : 'Kustom Cowok'}
              </button>
            ))}
          </div>
        )}
        {shownTarget === 'girl' ? (
          <VClipStyleControls
            label="Gaya Cewek (Baju, Topi, Sepatu, Prop)"
            style={config.girlStyle}
            onChange={(next) => onUpdateConfig({ girlStyle: next })}
          />
        ) : (
          <VClipStyleControls
            label="Gaya Cowok (Baju, Topi, Sepatu, Prop)"
            style={config.boyStyle}
            onChange={(next) => onUpdateConfig({ boyStyle: next })}
          />
        )}
      </div>
    </div>
  );
}
