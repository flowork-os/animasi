import { BadgeDollarSign, Film, Layers, Music, Palette, Sparkles, Wand2 } from 'lucide-react';
import type { AdBillboardsConfig } from '../../sim/adBillboards.ts';
import type {
  VClipBatchEntry, VClipBatchOutputPreset, VClipCastMode, VClipDirectorSettings,
  VClipMoodPresetId, VClipMultiShortPlan, VClipPreExportQcReport, VClipProjectConfig, VClipSegment, VClipSponsorSettings, VClipStoryArcId,
} from '../../sim/vclip/index.ts';
import type { VideoGenFps, VideoGenResolution } from '../../sim/videoGen/index.ts';
import type { BuiltInMusicTrack, VClipExportResult } from '../../engine/vclip/index.ts';
import { VClipAudioTab } from './tabs/VClipAudioTab.tsx';
import { VClipBatchTab } from './tabs/VClipBatchTab.tsx';
import { VClipCastTab } from './tabs/VClipCastTab.tsx';
import { VClipDirectorTab } from './tabs/VClipDirectorTab.tsx';
import { VClipLyricsExportTab } from './tabs/VClipLyricsExportTab.tsx';
import { VClipSponsorTab } from './tabs/VClipSponsorTab.tsx';
import { VClipStoryboardTab } from './tabs/VClipStoryboardTab.tsx';

export type VClipDockTab = 'audio' | 'cast' | 'storyboard' | 'director' | 'sponsor' | 'lyrics' | 'batch';

interface VClipDockTabsProps {
  tab: VClipDockTab;
  onChangeTab: (tab: VClipDockTab) => void;
  config: VClipProjectConfig;
  qcReport: VClipPreExportQcReport;
  rawLyrics: string;
  builtInTracks: BuiltInMusicTrack[];
  activeTrackName: string;
  savedLabel?: string;
  isDecoding: boolean;
  activeSegmentIndex: number;
  chorusStartSec: number;
  chorusEndSec: number;
  exportClipMode: 'full' | 'chorus_shorts';
  exportResolution: VideoGenResolution;
  exportFps: VideoGenFps;
  useDiskStream: boolean;
  supportsStream: boolean;
  onUploadAudio: (file: File) => void;
  onSelectBuiltInTrack: (track: BuiltInMusicTrack) => void;
  onUpdateConfig: (patch: Partial<VClipProjectConfig>) => void;
  onSelectMood: (moodId: VClipMoodPresetId) => void;
  onResetProject?: () => void;
  onSelectCast: (cast: VClipCastMode) => void;
  onUpdateSegment: (segmentId: string, patch: Partial<VClipSegment>) => void;
  onSeekToSegment: (seg: VClipSegment) => void;
  onChangeRawLyrics: (text: string) => void;
  onImportLyricFile: (file: File) => void;
  onChangeExportClipMode: (mode: 'full' | 'chorus_shorts') => void;
  onChangeExportResolution: (res: VideoGenResolution) => void;
  onChangeExportFps: (fps: VideoGenFps) => void;
  onToggleDiskStream: () => void;
  onStartExport: () => void;
  onDirectFromLyrics: () => void;
  onExportShortPlan: (plan: VClipMultiShortPlan) => void;
  exporting: boolean;
  adConfig: AdBillboardsConfig;
  lastExport: VClipExportResult | null;
  onUpdateSponsor: (patch: Partial<VClipSponsorSettings>) => void;
  onUpdateDirector: (patch: Partial<VClipDirectorSettings>) => void;
  onApplyStoryArc: (arcId: VClipStoryArcId) => void;
  onRollUnique: () => void;
  onClearHistory: () => void;
  onRefreshAds: () => void;
  batchEntries: VClipBatchEntry[];
  batchOutputPreset: VClipBatchOutputPreset;
  batchRunning: boolean;
  onChangeBatchPreset: (preset: VClipBatchOutputPreset) => void;
  onAddBatchFiles: (files: FileList) => void;
  onStartBatch: () => void;
  onCancelBatch: () => void;
  onClearBatch: () => void;
}

function fmtSec(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export function VClipDockTabs(p: VClipDockTabsProps) {
  const activeSeg = p.config.segments[Math.min(p.config.segments.length - 1, Math.max(0, p.activeSegmentIndex))];
  const tabs: { id: VClipDockTab; label: string; icon: typeof Music }[] = [
    { id: 'audio', label: 'Lagu & Mood', icon: Music },
    { id: 'cast', label: 'Cast & Kustom', icon: Sparkles },
    { id: 'storyboard', label: 'Storyboard', icon: Film },
    { id: 'director', label: 'Direktur', icon: Wand2 },
    { id: 'sponsor', label: 'Sponsor', icon: BadgeDollarSign },
    { id: 'lyrics', label: 'Lirik & Export', icon: Palette },
    { id: 'batch', label: 'Batch', icon: Layers },
  ];

  return (
    <div className="bg-[#10141c] border-t border-white/10">
      <div className="flex items-center gap-1 px-4 border-b border-white/10 overflow-x-auto">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = p.tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => p.onChangeTab(t.id)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
                active ? 'border-amber-500 text-amber-300' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
        <div className="ml-auto text-[11px] font-mono-num text-slate-400 whitespace-nowrap pl-4 hidden sm:block">
          {p.config.bpm} BPM · Chorus {fmtSec(p.chorusStartSec)}–{fmtSec(p.chorusEndSec)}
        </div>
      </div>

      <div className="p-3.5 max-h-[260px] overflow-y-auto">
        {p.tab === 'audio' && (
          <VClipAudioTab
            config={p.config}
            builtInTracks={p.builtInTracks}
            activeTrackName={p.activeTrackName}
            savedLabel={p.savedLabel}
            isDecoding={p.isDecoding}
            onUploadAudio={p.onUploadAudio}
            onSelectBuiltInTrack={p.onSelectBuiltInTrack}
            onUpdateConfig={p.onUpdateConfig}
            onSelectMood={p.onSelectMood}
            onResetProject={p.onResetProject}
          />
        )}
        {p.tab === 'cast' && (
          <VClipCastTab
            config={p.config}
            activeSeg={activeSeg}
            onSelectCast={p.onSelectCast}
            onUpdateConfig={p.onUpdateConfig}
            onUpdateSegment={p.onUpdateSegment}
          />
        )}
        {p.tab === 'storyboard' && (
          <VClipStoryboardTab
            config={p.config}
            activeSegmentIndex={p.activeSegmentIndex}
            onSeekToSegment={p.onSeekToSegment}
            onUpdateSegment={p.onUpdateSegment}
          />
        )}
        {p.tab === 'director' && (
          <VClipDirectorTab
            config={p.config}
            qcReport={p.qcReport}
            onUpdateDirector={p.onUpdateDirector}
            onApplyStoryArc={p.onApplyStoryArc}
            onRollUnique={p.onRollUnique}
            onClearHistory={p.onClearHistory}
            onSeekToIntro={() => { if (p.config.segments[0]) p.onSeekToSegment(p.config.segments[0]); }}
          />
        )}
        {p.tab === 'sponsor' && (
          <VClipSponsorTab
            config={p.config}
            adConfig={p.adConfig}
            lastExport={p.lastExport}
            onUpdateSponsor={p.onUpdateSponsor}
            onRefreshAds={p.onRefreshAds}
          />
        )}
        {p.tab === 'lyrics' && (
          <VClipLyricsExportTab
            config={p.config}
            qcReport={p.qcReport}
            rawLyrics={p.rawLyrics}
            chorusStartSec={p.chorusStartSec}
            chorusEndSec={p.chorusEndSec}
            exportClipMode={p.exportClipMode}
            exportResolution={p.exportResolution}
            exportFps={p.exportFps}
            useDiskStream={p.useDiskStream}
            supportsStream={p.supportsStream}
            exporting={p.exporting}
            onUpdateConfig={p.onUpdateConfig}
            onChangeRawLyrics={p.onChangeRawLyrics}
            onImportLyricFile={p.onImportLyricFile}
            onChangeExportClipMode={p.onChangeExportClipMode}
            onChangeExportResolution={p.onChangeExportResolution}
            onChangeExportFps={p.onChangeExportFps}
            onToggleDiskStream={p.onToggleDiskStream}
            onRollUnique={p.onRollUnique}
            onStartExport={p.onStartExport}
            onDirectFromLyrics={p.onDirectFromLyrics}
            onExportShortPlan={p.onExportShortPlan}
          />
        )}
        {p.tab === 'batch' && (
          <VClipBatchTab
            entries={p.batchEntries}
            outputPreset={p.batchOutputPreset}
            running={p.batchRunning}
            onChangeOutputPreset={p.onChangeBatchPreset}
            onAddFiles={p.onAddBatchFiles}
            onStartBatch={p.onStartBatch}
            onCancelBatch={p.onCancelBatch}
            onClearBatch={p.onClearBatch}
          />
        )}
      </div>
    </div>
  );
}
