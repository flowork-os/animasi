import { Shuffle } from 'lucide-react';
import {
  buildUniqueDirectorSettings,
  computeVClipUniquenessScore,
  DEFAULT_VCLIP_DIRECTOR_SETTINGS,
  VCLIP_FABRIC_PATTERNS,
  VCLIP_SETPIECE_OPTIONS,
  VCLIP_TRANSITION_STYLES,
  VCLIP_TYPOGRAPHY_STYLES,
  VCLIP_VISUAL_STYLES,
  type VClipDirectorSettings,
  type VClipFabricPatternId,
  type VClipProjectConfig,
  type VClipSetpieceId,
  type VClipTransitionStyleId,
  type VClipTypographyStyleId,
  type VClipVisualStyleId,
} from '../../../sim/vclip/index.ts';

interface Props {
  config: VClipProjectConfig;
  onUpdateDirector: (patch: Partial<VClipDirectorSettings>) => void;
  onReplaceDirector: (next: VClipDirectorSettings) => void;
}

export function VClipDirectorTab({ config, onUpdateDirector, onReplaceDirector }: Props) {
  const dir = config.director ?? DEFAULT_VCLIP_DIRECTOR_SETTINGS;
  const uniq = computeVClipUniquenessScore(config);

  const rollSeed = () => {
    const nextSeed = ((dir.seed * 1664525 + 1013904223 + Date.now()) >>> 0) || 202607;
    onReplaceDirector(buildUniqueDirectorSettings(nextSeed));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-white/[0.03] border border-white/10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="text-xs font-semibold text-amber-300">Seed #{dir.seed}</div>
          <div className="text-[11px] font-mono-num text-emerald-300">Skor Unik {uniq.percent}%</div>
        </div>
        <button
          type="button"
          onClick={rollSeed}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer"
        >
          <Shuffle className="w-3.5 h-3.5" />
          <span>Acak Unik Baru</span>
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
        <select
          aria-label="Gaya Visual / Shader"
          value={dir.visualStyle}
          onChange={(e) => onUpdateDirector({ visualStyle: e.target.value as VClipVisualStyleId })}
          className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
        >
          {VCLIP_VISUAL_STYLES.map((s) => <option key={s.id} value={s.id}>Gaya: {s.label}</option>)}
        </select>
        <select
          aria-label="Tipografi Editorial"
          value={dir.typographyStyle}
          onChange={(e) => onUpdateDirector({ typographyStyle: e.target.value as VClipTypographyStyleId })}
          className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
        >
          {VCLIP_TYPOGRAPHY_STYLES.map((s) => <option key={s.id} value={s.id}>Teks: {s.label}</option>)}
        </select>
        <select
          aria-label="Transisi Antar Adegan"
          value={dir.transitionStyle}
          onChange={(e) => onUpdateDirector({ transitionStyle: e.target.value as VClipTransitionStyleId })}
          className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
        >
          {VCLIP_TRANSITION_STYLES.map((s) => <option key={s.id} value={s.id}>Transisi: {s.label}</option>)}
        </select>
        <select
          aria-label="Motif Kain Baju"
          value={dir.wardrobePattern}
          onChange={(e) => onUpdateDirector({ wardrobePattern: e.target.value as VClipFabricPatternId })}
          className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
        >
          {VCLIP_FABRIC_PATTERNS.map((s) => <option key={s.id} value={s.id}>Kain: {s.label}</option>)}
        </select>
        <select
          aria-label="Setpiece Flashback"
          value={dir.flashbackSetpieceId}
          onChange={(e) => onUpdateDirector({ flashbackSetpieceId: e.target.value as VClipSetpieceId })}
          className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-amber-400/30 text-xs text-slate-100"
        >
          {VCLIP_SETPIECE_OPTIONS.filter((s) => s.id !== 'none').map((s) => (
            <option key={s.id} value={s.id}>Memori: {s.label}</option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap gap-4 text-xs text-slate-300">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={dir.timeProgression} onChange={(e) => onUpdateDirector({ timeProgression: e.target.checked })} />
          <span>Perpindahan Waktu</span>
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={dir.multiCamCuts} onChange={(e) => onUpdateDirector({ multiCamCuts: e.target.checked })} />
          <span>Multi-Cam Cut Otomatis</span>
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={dir.flashbackEnabled} onChange={(e) => onUpdateDirector({ flashbackEnabled: e.target.checked })} />
          <span>Flashback Memori</span>
        </label>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={dir.microEventsEnabled} onChange={(e) => onUpdateDirector({ microEventsEnabled: e.target.checked })} />
          <span>Micro-Event Hidup</span>
        </label>
      </div>
    </div>
  );
}
