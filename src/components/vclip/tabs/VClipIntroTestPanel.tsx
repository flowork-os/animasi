import { Play, RotateCcw } from 'lucide-react';
import {
  filterActionsForIntroTest,
  isOneShotVClipAction,
  VCLIP_ACTIONS,
  VCLIP_CAMERAS,
  VCLIP_SETPIECE_OPTIONS,
  type VClipAction,
  type VClipCameraStyle,
  type VClipIntroTestFilter,
  type VClipIntroTestOverride,
  type VClipSetpieceId,
} from '../../../sim/vclip/index.ts';

interface Props {
  value?: VClipIntroTestOverride;
  onChange: (next: VClipIntroTestOverride | undefined) => void;
  onSeekToIntro: () => void;
}

const FILTERS: readonly { id: VClipIntroTestFilter; label: string }[] = [
  { id: 'all', label: 'Semua' },
  { id: 'once', label: '[SEKALI]' },
  { id: 'loop', label: '[LOOP]' },
  { id: 'solo', label: 'Solo' },
  { id: 'duo', label: 'Duo' },
];

export function VClipIntroTestPanel({ value, onChange, onSeekToIntro }: Props) {
  const filterMode: VClipIntroTestFilter = value?.filterMode ?? 'all';
  const enabled = Boolean(value?.enabled);
  const filtered = filterActionsForIntroTest(VCLIP_ACTIONS, filterMode);
  const selectedAction: VClipAction = value?.action ?? (filtered[0]?.id ?? 'open_gate');

  const apply = (patch: Partial<VClipIntroTestOverride>, jumpToIntro = false) => {
    const next: VClipIntroTestOverride = {
      enabled: patch.enabled ?? enabled,
      action: patch.action ?? selectedAction,
      camera: 'camera' in patch ? patch.camera : value?.camera,
      setpieceId: 'setpieceId' in patch ? patch.setpieceId : value?.setpieceId,
      filterMode: patch.filterMode ?? filterMode,
    };
    onChange(next);
    if (jumpToIntro) onSeekToIntro();
  };

  return (
    <div className="p-2.5 rounded-lg bg-sky-500/[0.06] border border-sky-400/25 space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-sky-200">Uji Aksi Intro</span>
          <span className="text-[11px] text-slate-400">
            {enabled ? 'Slot Intro terkunci (bypass Acak Dinamis)' : `Total ${VCLIP_ACTIONS.length} aksi`}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {enabled && (
            <button
              type="button"
              onClick={() => onChange(undefined)}
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] text-slate-300 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Lepas Kunci</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => apply({ enabled: true, action: selectedAction }, true)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-sky-500 hover:bg-sky-400 text-slate-950 text-[11px] font-semibold cursor-pointer"
          >
            <Play className="w-3 h-3" />
            <span>Putar di Intro</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1">
        {FILTERS.map((f) => {
          const active = filterMode === f.id;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => {
                const list = filterActionsForIntroTest(VCLIP_ACTIONS, f.id);
                const keepAction = list.some((a) => a.id === selectedAction) ? selectedAction : (list[0]?.id ?? selectedAction);
                apply({ filterMode: f.id, action: keepAction });
              }}
              className={`px-2 py-0.5 rounded border text-[11px] cursor-pointer ${
                active
                  ? 'bg-sky-500/25 border-sky-400/70 text-sky-100'
                  : 'bg-white/[0.03] border-white/10 text-slate-400 hover:text-slate-200'
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <select
          aria-label="Pilih aksi uji intro"
          value={selectedAction}
          onChange={(e) => apply({ enabled: true, action: e.target.value as VClipAction }, true)}
          className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-sky-400/35 text-xs text-slate-100"
        >
          {filtered.map((a) => (
            <option key={a.id} value={a.id}>
              {isOneShotVClipAction(a.id) ? '[1x] ' : '[∞] '}{a.duoOnly ? '👥 ' : ''}{a.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Kamera uji intro"
          value={value?.camera ?? ''}
          onChange={(e) => apply({ camera: (e.target.value || undefined) as VClipCameraStyle | undefined })}
          className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
        >
          <option value="">Kamera: Default Intro</option>
          {VCLIP_CAMERAS.map((c) => <option key={c.id} value={c.id}>Kam: {c.label}</option>)}
        </select>
        <select
          aria-label="Setpiece uji intro"
          value={value?.setpieceId ?? 'none'}
          onChange={(e) => apply({ setpieceId: e.target.value as VClipSetpieceId })}
          className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
        >
          {VCLIP_SETPIECE_OPTIONS.map((sp) => (
            <option key={sp.id} value={sp.id}>Set: {sp.label}</option>
          ))}
        </select>
      </div>
    </div>
  );
}
