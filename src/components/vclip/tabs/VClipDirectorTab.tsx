import { Lock, Shuffle, Trash2, Unlock } from 'lucide-react';
import {
  buildMoodEmotionPool,
  DEFAULT_VCLIP_DIRECTOR_SETTINGS,
  resolveChaosScenePlan,
  VCLIP_ACTIONS,
  VCLIP_FABRIC_PATTERNS,
  VCLIP_SETPIECE_OPTIONS,
  VCLIP_STORY_ARCS,
  VCLIP_TRANSITION_STYLES,
  VCLIP_TYPOGRAPHY_STYLES,
  VCLIP_VISUAL_STYLES,
  type VClipDirectorSettings,
  type VClipFabricPatternId,
  type VClipPreExportQcReport,
  type VClipProjectConfig,
  type VClipRandomLocks,
  type VClipSetpieceId,
  type VClipStoryArcId,
  type VClipTransitionStyleId,
  type VClipTypographyStyleId,
  type VClipVisualStyleId,
} from '../../../sim/vclip/index.ts';
import { VClipWallpaperPanel } from './VClipWallpaperPanel.tsx';
import { VClipIntroTestPanel } from './VClipIntroTestPanel.tsx';

const LOCK_ITEMS: readonly { key: keyof VClipRandomLocks; label: string }[] = [
  { key: 'mood', label: 'Mood' },
  { key: 'storyArc', label: 'Alur' },
  { key: 'outfit', label: 'Baju' },
  { key: 'shoe', label: 'Sepatu' },
  { key: 'hat', label: 'Topi' },
  { key: 'prop', label: 'Prop' },
  { key: 'vehicle', label: 'Mobil' },
];

interface Props {
  config: VClipProjectConfig;
  qcReport: VClipPreExportQcReport;
  onUpdateDirector: (patch: Partial<VClipDirectorSettings>) => void;
  onApplyStoryArc: (arcId: VClipStoryArcId) => void;
  onRollUnique: () => void;
  onClearHistory: () => void;
  onSeekToIntro?: () => void;
}

const ACTION_LABEL = new Map<string, string>(VCLIP_ACTIONS.map((a) => [a.id, a.label]));
const ROLE_TAG: Record<string, string> = { anchor: 'A', memory_solo: 'S', memory_duo: 'D', emotion_burst: 'E' };

export function VClipDirectorTab({ config, qcReport, onUpdateDirector, onApplyStoryArc, onRollUnique, onClearHistory, onSeekToIntro }: Props) {
  const dir = config.director ?? DEFAULT_VCLIP_DIRECTOR_SETTINGS;
  const scoreColor = qcReport.level === 'risk' ? 'text-rose-300' : qcReport.level === 'warn' ? 'text-amber-300' : 'text-emerald-300';
  const moodEmotions = buildMoodEmotionPool(config.moodId).slice(0, 3).join(' · ');
  const scenePlan = dir.chaosMode4s ? resolveChaosScenePlan(config) : [];
  const duoCount = scenePlan.filter((s) => s.role === 'memory_duo').length;
  const preview = scenePlan.slice(0, 6).map((s) => `${ACTION_LABEL.get(s.actionId) ?? s.actionId} [${ROLE_TAG[s.role] ?? 'A'}]`).join(' → ');

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-white/[0.03] border border-white/10">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 min-w-0">
          <div className="text-xs font-semibold text-amber-300">Seed #{dir.seed}</div>
          <div className={`text-[11px] font-mono-num ${scoreColor}`}>Skor Unik {qcReport.uniquenessPercent}%</div>
          <div className="text-[11px] text-slate-400">Riwayat {qcReport.historyCount} export</div>
          {dir.chaosMode4s && (
            <div className="text-[11px] font-medium text-sky-300">Acak 4–24 dtk aktif</div>
          )}
          {config.storyArcId && config.storyArcId !== 'none' && (
            <div className="text-[11px] font-medium text-amber-200">
              Alur: {VCLIP_STORY_ARCS.find((a) => a.id === config.storyArcId)?.label ?? config.storyArcId}
            </div>
          )}
          {qcReport.level !== 'pass' && (
            <div className={`text-[11px] ${scoreColor} truncate max-w-[280px]`}>{qcReport.message}</div>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          {qcReport.historyCount > 0 && (
            <button
              type="button"
              onClick={onClearHistory}
              title="Hapus riwayat fingerprint export"
              className="flex items-center gap-1 px-2 py-1 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-slate-300 text-[11px] cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Reset Riwayat</span>
            </button>
          )}
          <button
            type="button"
            onClick={onRollUnique}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Acak Unik Baru</span>
          </button>
        </div>
      </div>

      {dir.chaosMode4s && scenePlan.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-2.5 py-1.5 rounded-lg bg-white/[0.02] border border-white/10 text-[11px]">
          <span className="text-slate-400">Emosi: <strong className="text-slate-200 font-medium">{moodEmotions}</strong></span>
          <span className="text-emerald-300 font-medium">Selingan 2 Orang: Aktif — Wajib ({duoCount}×)</span>
          <span className="text-slate-400 truncate max-w-full" title={preview}>Urutan: <span className="text-slate-200">{preview}</span></span>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2">
        <select
          aria-label="Alur Cerita (Story Arc)"
          value={config.storyArcId ?? 'none'}
          onChange={(e) => onApplyStoryArc(e.target.value as VClipStoryArcId)}
          className="px-2 py-1.5 rounded-md bg-[#181e2a] border border-amber-400/40 text-xs text-amber-100"
        >
          {VCLIP_STORY_ARCS.map((a) => <option key={a.id} value={a.id}>Alur: {a.label}</option>)}
        </select>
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
        <label className="flex items-center gap-1.5 cursor-pointer text-amber-200 font-medium">
          <input
            type="checkbox"
            checked={Boolean(dir.chaosMode4s)}
            onChange={(e) => onUpdateDirector({ chaosMode4s: e.target.checked, chaosIntervalSec: 4 })}
          />
          <span>Acak Dinamis (4/8/12/16/20/24 dtk)</span>
        </label>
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
        <label className="flex items-center gap-1.5 cursor-pointer text-sky-200">
          <input type="checkbox" checked={Boolean(dir.mixWorldVehicles)} onChange={(e) => onUpdateDirector({ mixWorldVehicles: e.target.checked })} />
          <span>Campur Kendaraan Dunia</span>
        </label>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="text-slate-400 mr-1">Kunci Acak:</span>
        {LOCK_ITEMS.map(({ key, label }) => {
          const locked = Boolean(dir.locks?.[key]);
          return (
            <button
              key={key}
              type="button"
              aria-pressed={locked}
              aria-label={`Kunci acak ${label}`}
              onClick={() => onUpdateDirector({ locks: { ...(dir.locks ?? {}), [key]: !locked } })}
              className={`flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] cursor-pointer ${
                locked
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'bg-white/[0.03] border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              {locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3 opacity-60" />}
              <span>{label}</span>
            </button>
          );
        })}
      </div>

      <VClipIntroTestPanel
        value={dir.introTest}
        onChange={(introTest) => onUpdateDirector({ introTest })}
        onSeekToIntro={() => onSeekToIntro?.()}
      />

      <VClipWallpaperPanel
        value={dir.wallpaper}
        onChange={(wallpaper) => onUpdateDirector({ wallpaper })}
      />
    </div>
  );
}
