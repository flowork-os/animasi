import { AlertTriangle, CheckCircle2, Shuffle } from 'lucide-react';
import type { VClipLyricPosition, VClipMultiShortPlan, VClipPreExportQcReport, VClipProjectConfig, VClipVisualizerStyleId } from '../../../sim/vclip/index.ts';
import type { VideoGenFps, VideoGenResolution } from '../../../sim/videoGen/index.ts';
import { VClipMultiShortsSection } from './VClipMultiShortsSection.tsx';
import { VClipVisualDnaPanel } from './VClipVisualDnaPanel.tsx';

interface Props {
  config: VClipProjectConfig;
  qcReport: VClipPreExportQcReport;
  rawLyrics: string;
  chorusStartSec: number;
  chorusEndSec: number;
  exportClipMode: 'full' | 'chorus_shorts';
  exportResolution: VideoGenResolution;
  exportFps: VideoGenFps;
  useDiskStream: boolean;
  supportsStream: boolean;
  exporting: boolean;
  onUpdateConfig: (patch: Partial<VClipProjectConfig>) => void;
  onChangeRawLyrics: (text: string) => void;
  onImportLyricFile: (file: File) => void;
  onChangeExportClipMode: (mode: 'full' | 'chorus_shorts') => void;
  onChangeExportResolution: (res: VideoGenResolution) => void;
  onChangeExportFps: (fps: VideoGenFps) => void;
  onToggleDiskStream: () => void;
  onRollUnique: () => void;
  onStartExport: () => void;
  onDirectFromLyrics: () => void;
  onExportShortPlan: (plan: VClipMultiShortPlan) => void;
}

function fmtSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function VClipLyricsExportTab(p: Props) {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
      <div className="lg:col-span-6 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Lirik (.LRC / .SRT / Teks)</span>
          <div className="flex items-center gap-2">
            <select
              aria-label="Posisi lirik"
              value={p.config.lyricPosition}
              onChange={(e) => p.onUpdateConfig({ lyricPosition: e.target.value as VClipLyricPosition })}
              className="px-2 py-1 rounded bg-[#181e2a] border border-white/15 text-[11px] text-slate-100"
            >
              <option value="bottom_center">Bawah Tengah</option>
              <option value="left_editorial">Editorial Kiri</option>
              <option value="center_lyric_video">Tengah Fokus</option>
            </select>
            <label className="px-2 py-1 rounded bg-white/10 hover:bg-white/15 text-[11px] text-slate-200 cursor-pointer whitespace-nowrap">
              Impor File
              <input
                type="file"
                accept=".lrc,.srt,.txt"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) p.onImportLyricFile(f);
                  e.currentTarget.value = '';
                }}
              />
            </label>
          </div>
        </div>
        <textarea
          rows={4}
          value={p.rawLyrics}
          onChange={(e) => p.onChangeRawLyrics(e.target.value)}
          placeholder="Tempel lirik di sini atau impor file .LRC/.SRT…"
          className="w-full rounded-md bg-white/5 border border-white/10 px-2.5 py-2 text-xs text-slate-100 placeholder:text-slate-500 outline-none focus:border-amber-500/60 resize-none"
        />
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-300">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={p.config.kineticLyrics !== false}
              onChange={(e) => p.onUpdateConfig({ kineticLyrics: e.target.checked })}
              className="accent-amber-500"
            />
            <span>Lirik Karaoke</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={p.config.audioReactive !== false}
              onChange={(e) => p.onUpdateConfig({ audioReactive: e.target.checked })}
              className="accent-amber-500"
            />
            <span>Reaktif 3-Band</span>
          </label>
          <select
            aria-label="Visualizer audio"
            value={p.config.visualizerStyle ?? 'bars'}
            onChange={(e) => p.onUpdateConfig({ visualizerStyle: e.target.value as VClipVisualizerStyleId })}
            className="px-2 py-0.5 rounded bg-[#181e2a] border border-white/15 text-[11px] text-slate-100"
          >
            <option value="bars">Visualizer: Bars</option>
            <option value="ring">Visualizer: Ring</option>
            <option value="none">Visualizer: Mati</option>
          </select>
        </div>
        <VClipVisualDnaPanel config={p.config} onUpdateConfig={p.onUpdateConfig} />
      </div>

      <div className="lg:col-span-6 space-y-2.5">
        <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">Export MP4 Sinematik</div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => p.onChangeExportClipMode('full')}
            className={`p-2 rounded-lg border text-left text-xs cursor-pointer ${
              p.exportClipMode === 'full' ? 'bg-amber-500/15 border-amber-400/60 text-amber-200' : 'bg-white/5 border-white/10 text-slate-300'
            }`}
          >
            <div className="font-semibold">Full MV 16:9</div>
            <div className="text-[10px] text-slate-400 font-mono-num">{fmtSec(p.config.durationSec)} penuh</div>
          </button>
          <button
            type="button"
            onClick={() => p.onChangeExportClipMode('chorus_shorts')}
            className={`p-2 rounded-lg border text-left text-xs cursor-pointer ${
              p.exportClipMode === 'chorus_shorts' ? 'bg-amber-500/15 border-amber-400/60 text-amber-200' : 'bg-white/5 border-white/10 text-slate-300'
            }`}
          >
            <div className="font-semibold">Auto-Clip Chorus 9:16</div>
            <div className="text-[10px] text-slate-400 font-mono-num">{fmtSec(p.chorusStartSec)}–{fmtSec(p.chorusEndSec)} Shorts</div>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Resolusi export" value={p.exportResolution} onChange={(e) => p.onChangeExportResolution(e.target.value as VideoGenResolution)} className="px-2.5 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100">
            <option value="720p">720p HD</option><option value="1080p">1080p Full HD</option><option value="2k">2K QHD</option><option value="4k">4K UHD</option><option value="8k">8K UHD</option>
          </select>
          <select aria-label="FPS export" value={p.exportFps} onChange={(e) => p.onChangeExportFps(Number(e.target.value) as VideoGenFps)} className="px-2.5 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100">
            <option value={30}>30 FPS</option><option value={60}>60 FPS</option>
          </select>
          <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
            <input type="checkbox" checked={p.config.showTitleCard} onChange={(e) => p.onUpdateConfig({ showTitleCard: e.target.checked })} className="accent-amber-500" />
            <span>Kartu Judul 5d</span>
          </label>
          {p.supportsStream && (
            <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
              <input type="checkbox" checked={p.useDiskStream} onChange={p.onToggleDiskStream} className="accent-amber-500" />
              <span>Stream Disk</span>
            </label>
          )}
        </div>

        <div
          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] ${
            p.qcReport.level === 'risk'
              ? 'bg-rose-500/10 border-rose-400/40 text-rose-200'
              : p.qcReport.level === 'warn'
                ? 'bg-amber-500/10 border-amber-400/40 text-amber-200'
                : 'bg-emerald-500/10 border-emerald-400/35 text-emerald-200'
          }`}
        >
          <div className="flex items-center gap-1.5 min-w-0">
            {p.qcReport.level === 'pass' ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="font-mono-num font-semibold shrink-0">{p.qcReport.uniquenessPercent}%</span>
            <span className="truncate">{p.qcReport.message}</span>
          </div>
          {p.qcReport.level !== 'pass' && (
            <button
              type="button"
              onClick={p.onRollUnique}
              className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold whitespace-nowrap cursor-pointer shrink-0"
            >
              <Shuffle className="w-3 h-3" />
              <span>Acak</span>
            </button>
          )}
        </div>

        <button
          type="button"
          disabled={p.exporting}
          onClick={p.onStartExport}
          className="w-full py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-semibold text-xs cursor-pointer"
        >
          {p.exporting ? 'Sedang Merender Video…' : p.exportClipMode === 'chorus_shorts' ? 'Render Shorts Chorus 9:16 MP4' : `Render Full MV ${p.exportResolution.toUpperCase()} MP4`}
        </button>
      </div>
      <VClipMultiShortsSection
        config={p.config}
        chorusStartSec={p.chorusStartSec}
        chorusEndSec={p.chorusEndSec}
        exporting={p.exporting}
        onDirectFromLyrics={p.onDirectFromLyrics}
        onExportShortPlan={p.onExportShortPlan}
      />
    </div>
  );
}
