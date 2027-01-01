import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  analyzeLyricsToStoryboard, applyRandomStyleRoll, buildDefaultVClipStoryboard, buildStoryArcStoryboard, buildSyntheticBeatGrid, DEFAULT_BOY_STYLE, DEFAULT_GIRL_STYLE,
  DEFAULT_SAMPLE_LYRICS_ID, DEFAULT_VCLIP_DIRECTOR_SETTINGS, DEFAULT_VCLIP_SPONSOR_SETTINGS,
  evaluatePreExportQc, evaluateVClipFrameState, getColorGradeSpec, parseVClipLyrics, rollUniqueDirectorForQc, VCLIP_ACTIONS, VCLIP_MOOD_PRESETS,
  type VClipCastMode, type VClipDirectorSettings, type VClipMoodPresetId, type VClipMultiShortPlan, type VClipProjectConfig, type VClipSegment, type VClipSponsorSettings, type VClipStoryArcId,
} from '../../sim/vclip/index.ts';
import { MAP_MANIFESTS } from '../../maps/registry.generated.ts';
import type { VideoGenAspect, VideoGenFps, VideoGenResolution } from '../../sim/videoGen/index.ts';
import { loadAdBillboardsConfig } from '../../engine/adMediaStore.ts';
import {
  clearVClipFingerprintHistory, decodeVClipAudioFile, decodeVClipAudioUrl, exportVClipToMp4, fetchBuiltInMusicTracks,
  loadVClipFingerprintHistory, recordVClipExportFingerprint,
  type BuiltInMusicTrack, type DecodedVClipAudio, type VClipExportProgress, type VClipExportResult,
} from '../../engine/vclip/index.ts';
import { supportsFileSystemStreaming } from '../../engine/videoGen/streamTarget.ts';
import { useVClipBatch } from './useVClipBatch.ts';
import { useVClipPersistence } from './useVClipPersistence.ts';
import { useVClipPreviewLoop } from './useVClipPreviewLoop.ts';
import { VClipDockTabs, type VClipDockTab } from './VClipDockTabs.tsx';
import { VClipExportBar } from './VClipExportBar.tsx';
import { VClipStudioHeader } from './VClipStudioHeader.tsx';
import { VClipTimelineBar } from './VClipTimelineBar.tsx';

interface VClipStudioViewProps { onClose: () => void; }
const INITIAL_DURATION = 120;

function createDefaultProjectConfig(): VClipProjectConfig {
  const mood = VCLIP_MOOD_PRESETS.galau_hujan;
  return {
    title: 'Senja di Ujung Malam', artist: 'VClip Studio', moodId: 'galau_hujan', cast: 'girl',
    girlStyle: { ...DEFAULT_GIRL_STYLE }, boyStyle: { ...DEFAULT_BOY_STYLE },
    vehicleId: 'sedan', carColor: mood.carColor, letterbox: false, lyricPosition: 'bottom_center',
    showTitleCard: true, lyrics: parseVClipLyrics(DEFAULT_SAMPLE_LYRICS_ID, INITIAL_DURATION),
    segments: buildDefaultVClipStoryboard(INITIAL_DURATION, 'galau_hujan', 'girl'),
    durationSec: INITIAL_DURATION, bpm: mood.defaultBpm,
    beatTimesSec: buildSyntheticBeatGrid(INITIAL_DURATION, mood.defaultBpm),
    sponsor: { ...DEFAULT_VCLIP_SPONSOR_SETTINGS },
    director: { ...DEFAULT_VCLIP_DIRECTOR_SETTINGS },
    audioReactive: true, kineticLyrics: true, visualizerStyle: 'bars',
  };
}

export function VClipStudioView({ onClose }: VClipStudioViewProps) {
  const [config, setConfig] = useState<VClipProjectConfig>(() => createDefaultProjectConfig());

  const [rawLyrics, setRawLyrics] = useState(DEFAULT_SAMPLE_LYRICS_ID);
  const [previewAspect, setPreviewAspect] = useState<VideoGenAspect>('16:9');
  const [dockOpen, setDockOpen] = useState(true);
  const [dockTab, setDockTab] = useState<VClipDockTab>('cast');
  const [playing, setPlaying] = useState(true);
  const [timeSec, setTimeSec] = useState(2.2);
  const [contextLost, setContextLost] = useState(false);

  const [builtInTracks, setBuiltInTracks] = useState<BuiltInMusicTrack[]>([]);
  const [decodedAudio, setDecodedAudio] = useState<DecodedVClipAudio | null>(null);
  const [isDecoding, setIsDecoding] = useState(false);
  const [chorusWindow, setChorusWindow] = useState({ startSec: 36, endSec: 76 });
  const [exportClipMode, setExportClipMode] = useState<'full' | 'chorus_shorts'>('full');
  const [exportResolution, setExportResolution] = useState<VideoGenResolution>('1080p');
  const [exportFps, setExportFps] = useState<VideoGenFps>(30);
  const [useDiskStream, setUseDiskStream] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<VClipExportProgress | null>(null);
  const [exportResult, setExportResult] = useState<VClipExportResult | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const supportsStream = useMemo(() => supportsFileSystemStreaming(), []);

  const [adConfig, setAdConfig] = useState(() => loadAdBillboardsConfig());
  const [fpHistory, setFpHistory] = useState(() => loadVClipFingerprintHistory());
  const qcReport = useMemo(() => evaluatePreExportQc(config, fpHistory), [config, fpHistory]);
  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ovCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);

  const { timeRef } = useVClipPreviewLoop({
    glCanvasRef, ovCanvasRef, audioElRef, config, adConfig, playing, timeSec, previewAspect,
    onSyncTime: setTimeSec, onContextLost: setContextLost,
  });

  const handleUpdateSponsor = (patch: Partial<VClipSponsorSettings>) =>
    setConfig((prev) => ({ ...prev, sponsor: { ...DEFAULT_VCLIP_SPONSOR_SETTINGS, ...(prev.sponsor ?? {}), ...patch } }));
  const handleUpdateDirector = (patch: Partial<VClipDirectorSettings>) =>
    setConfig((prev) => ({ ...prev, director: { ...DEFAULT_VCLIP_DIRECTOR_SETTINGS, ...(prev.director ?? {}), ...patch } }));
  const handleApplyStoryArc = (arcId: VClipStoryArcId) => setConfig((prev) => ({
    ...prev, storyArcId: arcId,
    director: { ...DEFAULT_VCLIP_DIRECTOR_SETTINGS, ...(prev.director ?? {}), chaosMode4s: false },
    segments: arcId === 'none' ? buildDefaultVClipStoryboard(prev.durationSec, prev.moodId, prev.cast, decodedAudio?.analysis) : buildStoryArcStoryboard(arcId, prev.durationSec, prev.moodId, prev.cast, decodedAudio?.analysis),
  }));
  const handleRollUnique = () =>
    setConfig((prev) => {
      const seedBase = (((prev.director?.seed ?? 202601) * 1664525 + 1013904223 + Date.now()) >>> 0) || 202607;
      const locks = prev.director?.locks ?? {};
      const mixWorldVehicles = prev.director?.mixWorldVehicles ?? false;
      const wallpaper = prev.director?.wallpaper;
      const nextDir = { ...rollUniqueDirectorForQc(prev, fpHistory, seedBase), chaosMode4s: true, chaosIntervalSec: 4, locks, mixWorldVehicles, wallpaper };
      return applyRandomStyleRoll({ ...prev, director: nextDir }, nextDir.seed, locks);
    });
  const handleClearFpHistory = () => { clearVClipFingerprintHistory(); setFpHistory([]); };
  const handleRestoreProject = useCallback((restoredCfg: VClipProjectConfig, restoredLyrics: string, restoredAudio: DecodedVClipAudio | null) => {
    setConfig(restoredCfg);
    setRawLyrics(restoredLyrics);
    if (restoredAudio) {
      setDecodedAudio(restoredAudio);
      setChorusWindow({ startSec: restoredAudio.analysis.peakChorusStartSec, endSec: restoredAudio.analysis.peakChorusEndSec });
    }
  }, []);
  const persistence = useVClipPersistence({ config, rawLyrics, decodedAudio, onRestore: handleRestoreProject });
  const batch = useVClipBatch({
    config, resolution: exportResolution, fps: exportFps, useDiskStream,
    onFingerprintRecorded: () => setFpHistory(loadVClipFingerprintHistory()),
  });

  useEffect(() => { void fetchBuiltInMusicTracks().then(setBuiltInTracks); return () => { if (abortRef.current) abortRef.current.abort(); }; }, []);
  useEffect(() => () => { if (decodedAudio?.isBlobUrl) URL.revokeObjectURL(decodedAudio.objectUrl); }, [decodedAudio]);
  useEffect(() => {
    const el = audioElRef.current; if (!el || !decodedAudio) return;
    if (playing) { el.currentTime = Math.min(decodedAudio.analysis.durationSec, timeRef.current); void el.play().catch(() => undefined); } else el.pause();
  }, [playing, decodedAudio, timeRef]);

  const applyDecodedAudio = useCallback((decoded: DecodedVClipAudio) => {
    setDecodedAudio(decoded);
    setChorusWindow({ startSec: decoded.analysis.peakChorusStartSec, endSec: decoded.analysis.peakChorusEndSec });
    setConfig((prev) => {
      const dur = Math.max(20, Math.round(decoded.analysis.durationSec));
      return {
        ...prev, title: decoded.name, durationSec: dur, bpm: decoded.analysis.bpm,
        beatTimesSec: decoded.analysis.beatTimesSec, multiBand: decoded.analysis.multiBand, lyrics: parseVClipLyrics(rawLyrics, dur),
        segments: buildDefaultVClipStoryboard(dur, prev.moodId, prev.cast, decoded.analysis),
      };
    });
    timeRef.current = 0; setTimeSec(0); setPlaying(true);
  }, [rawLyrics, timeRef]);

  const handleUploadAudio = async (file: File) => {
    setIsDecoding(true); setExportError(null);
    try {
      const decoded = await decodeVClipAudioFile(file);
      persistence.setUploadedAudioBlob(file, file.name);
      applyDecodedAudio(decoded);
    } catch (err) { setExportError(err instanceof Error ? err.message : 'Gagal membaca file audio.'); }
    finally { setIsDecoding(false); }
  };

  const handleResetProject = async () => {
    await persistence.resetSavedProject();
    setDecodedAudio(null);
    setRawLyrics(DEFAULT_SAMPLE_LYRICS_ID);
    setConfig(createDefaultProjectConfig());
  };

  const handleSelectBuiltInTrack = async (track: BuiltInMusicTrack) => {
    setIsDecoding(true); setExportError(null);
    try { applyDecodedAudio(await decodeVClipAudioUrl(track.url, track.name)); }
    catch (err) { setExportError(err instanceof Error ? err.message : 'Gagal memuat lagu contoh.'); }
    finally { setIsDecoding(false); }
  };

  const handleSelectMood = (moodId: VClipMoodPresetId) => {
    const mood = VCLIP_MOOD_PRESETS[moodId];
    setConfig((prev) => ({
      ...prev, moodId, carColor: mood.carColor,
      bpm: decodedAudio ? decodedAudio.analysis.bpm : mood.defaultBpm,
      beatTimesSec: decodedAudio ? decodedAudio.analysis.beatTimesSec : buildSyntheticBeatGrid(prev.durationSec, mood.defaultBpm),
      segments: buildDefaultVClipStoryboard(prev.durationSec, moodId, prev.cast, decodedAudio?.analysis),
    }));
  };

  const handleSelectCast = (cast: VClipCastMode) =>
    setConfig((prev) => ({ ...prev, cast, segments: buildDefaultVClipStoryboard(prev.durationSec, prev.moodId, cast, decodedAudio?.analysis) }));

  const handleUpdateSegment = (segmentId: string, patch: Partial<VClipSegment>) =>
    setConfig((prev) => ({ ...prev, segments: prev.segments.map((s) => (s.id === segmentId ? { ...s, ...patch } : s)) }));

  const handleSeek = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(config.durationSec, nextSec));
    timeRef.current = clamped; setTimeSec(clamped);
    if (audioElRef.current && decodedAudio) audioElRef.current.currentTime = clamped;
  };

  const handleChangeRawLyrics = (text: string) => {
    setRawLyrics(text);
    setConfig((prev) => ({ ...prev, lyrics: parseVClipLyrics(text, prev.durationSec) }));
  };

  const handleDirectFromLyrics = () => setConfig((prev) => ({ ...prev, storyArcId: 'none', director: { ...DEFAULT_VCLIP_DIRECTOR_SETTINGS, ...(prev.director ?? {}), chaosMode4s: false }, segments: analyzeLyricsToStoryboard(rawLyrics, prev.durationSec, prev.cast) }));
  const handleStartExport = async (shortPlan?: VClipMultiShortPlan) => {
    setPlaying(false); setExportError(null); setExportResult(null); setExporting(true);
    setExportProgress({ frame: 0, totalFrames: 1, percent: 0, storageMode: useDiskStream && supportsStream ? 'stream' : 'memory', codecLabel: 'H.264' });
    const controller = new AbortController(); abortRef.current = controller;
    const isShort = Boolean(shortPlan) || exportClipMode === 'chorus_shorts';
    const expCfg: VClipProjectConfig = shortPlan ? { ...config, title: `${config.title} — ${shortPlan.title}`, director: { ...DEFAULT_VCLIP_DIRECTOR_SETTINGS, ...(config.director ?? {}), seed: shortPlan.uniqueSeed }, activeShortOverlay: { startSec: shortPlan.startSec, endSec: shortPlan.endSec, teaserText: shortPlan.teaserText, ctaText: shortPlan.ctaText } } : config;
    try {
      const expAspect: VideoGenAspect = isShort ? '9:16' : previewAspect === '21:9' ? '21:9' : '16:9';
      const res = await exportVClipToMp4({ config: expCfg, audioBuffer: decodedAudio?.audioBuffer ?? null, aspect: expAspect, resolution: exportResolution, fps: exportFps, clipMode: isShort ? 'chorus_shorts' : 'full', chorusStartSec: shortPlan ? shortPlan.startSec : chorusWindow.startSec, chorusEndSec: shortPlan ? shortPlan.endSec : chorusWindow.endSec, useDiskStream }, (p) => setExportProgress(p), controller.signal);
      setExportResult(res); setFpHistory(recordVClipExportFingerprint(expCfg));
    } catch (err) { setExportError(err instanceof Error ? err.message : 'Export MP4 gagal.'); }
    finally { setExporting(false); abortRef.current = null; }
  };

  const activeFrame = evaluateVClipFrameState(config, timeSec);
  const activeSegIdx = Math.max(0, config.segments.findIndex((s) => s.id === activeFrame.segment.id));

  const activeActionLabel = VCLIP_ACTIONS.find((a) => a.id === activeFrame.segment.action)?.label ?? activeFrame.segment.action;
  const activeGradeLabel = getColorGradeSpec(activeFrame.segment.colorGrade).label;
  const spId = activeFrame.segment.setpieceId;
  const wmId = activeFrame.segment.worldMapId;
  const activeLocLabel = spId && spId !== 'none' ? spId.replace(/_/g, ' ') : wmId ? (MAP_MANIFESTS[wmId]?.name ?? wmId) : activeFrame.segment.mapId;
  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0b0d12] text-slate-100 select-none">
      <audio ref={audioElRef} src={decodedAudio?.objectUrl} onEnded={() => setPlaying(false)} className="hidden" />
      <VClipStudioHeader segmentLabel={`${activeLocLabel} · ${activeActionLabel} · ${activeGradeLabel}`} bpm={config.bpm} moodId={config.moodId} previewAspect={previewAspect} letterbox={config.letterbox} exporting={exporting} onChangeAspect={(asp) => { setPreviewAspect(asp); setConfig((prev) => ({ ...prev, letterbox: false })); }} onToggleLetterbox={() => setConfig((prev) => ({ ...prev, letterbox: !prev.letterbox }))} onExportClick={() => { setDockOpen(true); setDockTab('lyrics'); void handleStartExport(); }} onClose={onClose} />
      <VClipExportBar exporting={exporting} progress={exportProgress} lastResult={exportResult} error={exportError} onCancel={() => abortRef.current?.abort()} onDismiss={() => { setExportError(null); setExportResult(null); }} />
      <main className="flex-1 min-h-0 flex flex-col items-center justify-start p-0 gap-0 overflow-hidden bg-black">
        <div className="flex-1 min-h-0 w-full flex items-center justify-center overflow-hidden bg-black [container-type:size]">
          <div className={`relative overflow-hidden bg-black ${previewAspect === '9:16' ? 'w-[min(100cqw,calc(100cqh*9/16))] h-[min(100cqh,calc(100cqw*16/9))] border-x border-white/10' : previewAspect === '21:9' ? 'w-[min(100cqw,calc(100cqh*21/9))] h-[min(100cqh,calc(100cqw*9/21))] border border-white/10' : 'w-[min(100cqw,calc(100cqh*16/9))] h-[min(100cqh,calc(100cqw*9/16))] border-x border-white/10'}`}>
            <canvas ref={glCanvasRef} data-testid="vclip-gl-canvas" className="absolute inset-0 w-full h-full block" />
            <canvas ref={ovCanvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />
            {contextLost && <div className="absolute inset-0 flex items-center justify-center bg-black/80 text-sm text-amber-300">Koneksi WebGL terputus, memuat ulang tampilan 3D…</div>}
          </div>
        </div>
        <VClipTimelineBar config={config} playing={playing} timeSec={timeSec} chorusStartSec={chorusWindow.startSec} chorusEndSec={chorusWindow.endSec} dockOpen={dockOpen} onTogglePlay={() => setPlaying((v) => !v)} onSeek={handleSeek} onToggleDock={() => setDockOpen((o) => !o)} />
      </main>
      {dockOpen && (
        <VClipDockTabs
          tab={dockTab} onChangeTab={setDockTab} config={config} qcReport={qcReport} rawLyrics={rawLyrics} builtInTracks={builtInTracks}
          activeTrackName={decodedAudio?.name ?? ''} savedLabel={persistence.savedLabel} isDecoding={isDecoding} activeSegmentIndex={activeSegIdx}
          chorusStartSec={chorusWindow.startSec} chorusEndSec={chorusWindow.endSec} exportClipMode={exportClipMode}
          exportResolution={exportResolution} exportFps={exportFps} useDiskStream={useDiskStream} supportsStream={supportsStream}
          onUploadAudio={(f) => void handleUploadAudio(f)} onSelectBuiltInTrack={(tr) => void handleSelectBuiltInTrack(tr)}
          onUpdateConfig={(patch) => setConfig((prev) => ({ ...prev, ...patch }))} onSelectMood={handleSelectMood}
          onResetProject={() => void handleResetProject()}
          onSelectCast={handleSelectCast} onUpdateSegment={handleUpdateSegment} onSeekToSegment={(seg) => handleSeek(seg.startSec + 0.1)}
          onChangeRawLyrics={handleChangeRawLyrics} onImportLyricFile={async (f) => handleChangeRawLyrics(await f.text())}
          onChangeExportClipMode={setExportClipMode} onChangeExportResolution={setExportResolution} onChangeExportFps={setExportFps}
          onToggleDiskStream={() => setUseDiskStream((v) => !v)} onStartExport={() => void handleStartExport()} onDirectFromLyrics={handleDirectFromLyrics} onExportShortPlan={(pl) => void handleStartExport(pl)} exporting={exporting}
          adConfig={adConfig} lastExport={exportResult} onUpdateSponsor={handleUpdateSponsor}
          onUpdateDirector={handleUpdateDirector} onApplyStoryArc={handleApplyStoryArc} onRollUnique={handleRollUnique} onClearHistory={handleClearFpHistory}
          onRefreshAds={() => setAdConfig(loadAdBillboardsConfig())}
          batchEntries={batch.entries} batchOutputPreset={batch.outputPreset} batchRunning={batch.running}
          onChangeBatchPreset={batch.changeOutputPreset} onAddBatchFiles={batch.addFiles}
          onStartBatch={() => void batch.startBatch()} onCancelBatch={batch.cancelBatch} onClearBatch={batch.clearBatch}
        />
      )}
    </div>
  );
}
