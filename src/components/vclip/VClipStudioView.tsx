import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Clapperboard, Download, X } from 'lucide-react';
import {
  buildDefaultVClipStoryboard, buildSyntheticBeatGrid, DEFAULT_BOY_STYLE, DEFAULT_GIRL_STYLE,
  DEFAULT_SAMPLE_LYRICS_ID, DEFAULT_VCLIP_DIRECTOR_SETTINGS, DEFAULT_VCLIP_SPONSOR_SETTINGS,
  evaluatePreExportQc, evaluateVClipFrameState, parseVClipLyrics, rollUniqueDirectorForQc, VCLIP_MOOD_PRESETS,
  type VClipCastMode, type VClipDirectorSettings, type VClipMoodPresetId, type VClipProjectConfig, type VClipSegment, type VClipSponsorSettings,
} from '../../sim/vclip/index.ts';
import type { VideoGenAspect, VideoGenFps, VideoGenResolution } from '../../sim/videoGen/index.ts';
import { loadAdBillboardsConfig } from '../../engine/adMediaStore.ts';
import {
  clearVClipFingerprintHistory, decodeVClipAudioFile, decodeVClipAudioUrl, exportVClipToMp4, fetchBuiltInMusicTracks,
  loadVClipFingerprintHistory, recordVClipExportFingerprint,
  type BuiltInMusicTrack, type DecodedVClipAudio, type VClipExportProgress, type VClipExportResult,
} from '../../engine/vclip/index.ts';
import { supportsFileSystemStreaming } from '../../engine/videoGen/streamTarget.ts';
import { useVClipPreviewLoop } from './useVClipPreviewLoop.ts';
import { VClipDockTabs, type VClipDockTab } from './VClipDockTabs.tsx';
import { VClipExportBar } from './VClipExportBar.tsx';
import { VClipTimelineBar } from './VClipTimelineBar.tsx';

interface VClipStudioViewProps { onClose: () => void; }
const INITIAL_DURATION = 120;

export function VClipStudioView({ onClose }: VClipStudioViewProps) {
  const [config, setConfig] = useState<VClipProjectConfig>(() => {
    const mood = VCLIP_MOOD_PRESETS.galau_hujan;
    return {
      title: 'Senja di Ujung Malam', artist: 'VClip Studio', moodId: 'galau_hujan', cast: 'girl',
      girlStyle: { ...DEFAULT_GIRL_STYLE }, boyStyle: { ...DEFAULT_BOY_STYLE },
      vehicleId: 'sedan', carColor: mood.carColor, letterbox: true, lyricPosition: 'bottom_center',
      showTitleCard: true, lyrics: parseVClipLyrics(DEFAULT_SAMPLE_LYRICS_ID, INITIAL_DURATION),
      segments: buildDefaultVClipStoryboard(INITIAL_DURATION, 'galau_hujan', 'girl'),
      durationSec: INITIAL_DURATION, bpm: mood.defaultBpm,
      beatTimesSec: buildSyntheticBeatGrid(INITIAL_DURATION, mood.defaultBpm),
      sponsor: { ...DEFAULT_VCLIP_SPONSOR_SETTINGS },
      director: { ...DEFAULT_VCLIP_DIRECTOR_SETTINGS },
    };
  });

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
  const handleRollUnique = () =>
    setConfig((prev) => {
      const seedBase = (((prev.director?.seed ?? 202601) * 1664525 + 1013904223 + Date.now()) >>> 0) || 202607;
      return { ...prev, director: rollUniqueDirectorForQc(prev, fpHistory, seedBase) };
    });
  const handleClearFpHistory = () => { clearVClipFingerprintHistory(); setFpHistory([]); };

  useEffect(() => {
    void fetchBuiltInMusicTracks().then(setBuiltInTracks);
    return () => { if (abortRef.current) abortRef.current.abort(); };
  }, []);

  useEffect(() => () => { if (decodedAudio?.isBlobUrl) URL.revokeObjectURL(decodedAudio.objectUrl); }, [decodedAudio]);

  useEffect(() => {
    const el = audioElRef.current;
    if (!el || !decodedAudio) return;
    if (playing) { el.currentTime = Math.min(decodedAudio.analysis.durationSec, timeRef.current); void el.play().catch(() => undefined); }
    else el.pause();
  }, [playing, decodedAudio, timeRef]);

  const applyDecodedAudio = useCallback((decoded: DecodedVClipAudio) => {
    setDecodedAudio(decoded);
    setChorusWindow({ startSec: decoded.analysis.peakChorusStartSec, endSec: decoded.analysis.peakChorusEndSec });
    setConfig((prev) => {
      const dur = Math.max(20, Math.round(decoded.analysis.durationSec));
      return {
        ...prev, title: decoded.name, durationSec: dur, bpm: decoded.analysis.bpm,
        beatTimesSec: decoded.analysis.beatTimesSec, lyrics: parseVClipLyrics(rawLyrics, dur),
        segments: buildDefaultVClipStoryboard(dur, prev.moodId, prev.cast, decoded.analysis),
      };
    });
    timeRef.current = 0; setTimeSec(0); setPlaying(true);
  }, [rawLyrics, timeRef]);

  const handleUploadAudio = async (file: File) => {
    setIsDecoding(true); setExportError(null);
    try { applyDecodedAudio(await decodeVClipAudioFile(file)); }
    catch (err) { setExportError(err instanceof Error ? err.message : 'Gagal membaca file audio.'); }
    finally { setIsDecoding(false); }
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

  const handleStartExport = async () => {
    setPlaying(false); setExportError(null); setExportResult(null); setExporting(true);
    setExportProgress({ frame: 0, totalFrames: 1, percent: 0, storageMode: useDiskStream && supportsStream ? 'stream' : 'memory', codecLabel: 'H.264' });
    const controller = new AbortController(); abortRef.current = controller;
    try {
      const res = await exportVClipToMp4({
        config, audioBuffer: decodedAudio?.audioBuffer ?? null,
        aspect: exportClipMode === 'chorus_shorts' ? '9:16' : '16:9',
        resolution: exportResolution, fps: exportFps, clipMode: exportClipMode,
        chorusStartSec: chorusWindow.startSec, chorusEndSec: chorusWindow.endSec, useDiskStream,
      }, (p) => setExportProgress(p), controller.signal);
      setExportResult(res);
      setFpHistory(recordVClipExportFingerprint(config));
    } catch (err) { setExportError(err instanceof Error ? err.message : 'Export MP4 gagal.'); }
    finally { setExporting(false); abortRef.current = null; }
  };

  const activeFrame = evaluateVClipFrameState(config, timeSec);
  const activeSegIdx = Math.max(0, config.segments.findIndex((s) => s.id === activeFrame.segment.id));

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0b0d12] text-slate-100 select-none">
      <audio ref={audioElRef} src={decodedAudio?.objectUrl} onEnded={() => setPlaying(false)} className="hidden" />
      <header className="h-12 shrink-0 px-4 flex items-center justify-between gap-3 bg-[#10141c] border-b border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-md bg-amber-500 text-slate-950 flex items-center justify-center shrink-0"><Clapperboard className="w-4 h-4" /></div>
          <div className="min-w-0">
            <div className="text-sm font-semibold leading-tight tracking-tight whitespace-nowrap">VClip Studio</div>
            <div className="text-[11px] text-slate-400 truncate font-mono-num">{activeFrame.segment.label} · {config.bpm} BPM · {VCLIP_MOOD_PRESETS[config.moodId].label}</div>
          </div>
        </div>
        <div className="hidden sm:flex items-center gap-1.5">
          {(['16:9', '9:16'] as const).map((asp) => (
            <button key={asp} type="button" onClick={() => setPreviewAspect(asp)} className={`px-2.5 py-1 rounded text-xs font-mono-num border cursor-pointer ${previewAspect === asp ? 'bg-amber-500/20 text-amber-300 border-amber-400/50' : 'bg-white/5 text-slate-400 border-white/10 hover:text-slate-200'}`}>{asp}</button>
          ))}
          <button type="button" onClick={() => setConfig((prev) => ({ ...prev, letterbox: !prev.letterbox }))} className={`px-2.5 py-1 rounded text-xs border cursor-pointer whitespace-nowrap ${config.letterbox ? 'bg-white/12 text-slate-100 border-white/25' : 'bg-white/5 text-slate-400 border-white/10'}`}>21:9</button>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" disabled={exporting} onClick={() => { setDockOpen(true); setDockTab('lyrics'); void handleStartExport(); }} className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"><Download className="w-3.5 h-3.5" /><span>Export MP4</span></button>
          <button type="button" onClick={onClose} aria-label="Tutup VClip" className="p-1.5 rounded-md bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"><X className="w-4 h-4" /></button>
        </div>
      </header>
      <VClipExportBar exporting={exporting} progress={exportProgress} lastResult={exportResult} error={exportError} onCancel={() => abortRef.current?.abort()} onDismiss={() => { setExportError(null); setExportResult(null); }} />
      <main className="flex-1 min-h-0 flex flex-col items-center justify-center p-3 gap-2.5 overflow-hidden">
        <div className={`relative overflow-hidden rounded-lg border border-white/12 bg-black shadow-2xl ${previewAspect === '9:16' ? 'h-full max-h-[calc(100%-40px)] aspect-[9/16]' : 'w-full max-w-[1040px] max-h-[calc(100%-40px)] aspect-video'}`}>
          <canvas ref={glCanvasRef} data-testid="vclip-gl-canvas" className="absolute inset-0 w-full h-full block" />
          <canvas ref={ovCanvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />
          {contextLost && <div className="absolute inset-0 flex items-center justify-center bg-black/80 text-sm text-amber-300">Koneksi WebGL terputus, memuat ulang tampilan 3D…</div>}
        </div>
        <VClipTimelineBar config={config} playing={playing} timeSec={timeSec} chorusStartSec={chorusWindow.startSec} chorusEndSec={chorusWindow.endSec} dockOpen={dockOpen} onTogglePlay={() => setPlaying((v) => !v)} onSeek={handleSeek} onToggleDock={() => setDockOpen((o) => !o)} />
      </main>
      {dockOpen && (
        <VClipDockTabs
          tab={dockTab} onChangeTab={setDockTab} config={config} qcReport={qcReport} rawLyrics={rawLyrics} builtInTracks={builtInTracks}
          activeTrackName={decodedAudio?.name ?? ''} isDecoding={isDecoding} activeSegmentIndex={activeSegIdx}
          chorusStartSec={chorusWindow.startSec} chorusEndSec={chorusWindow.endSec} exportClipMode={exportClipMode}
          exportResolution={exportResolution} exportFps={exportFps} useDiskStream={useDiskStream} supportsStream={supportsStream}
          onUploadAudio={(f) => void handleUploadAudio(f)} onSelectBuiltInTrack={(tr) => void handleSelectBuiltInTrack(tr)}
          onUpdateConfig={(patch) => setConfig((prev) => ({ ...prev, ...patch }))} onSelectMood={handleSelectMood}
          onSelectCast={handleSelectCast} onUpdateSegment={handleUpdateSegment} onSeekToSegment={(seg) => handleSeek(seg.startSec + 0.1)}
          onChangeRawLyrics={handleChangeRawLyrics} onImportLyricFile={async (f) => handleChangeRawLyrics(await f.text())}
          onChangeExportClipMode={setExportClipMode} onChangeExportResolution={setExportResolution} onChangeExportFps={setExportFps}
          onToggleDiskStream={() => setUseDiskStream((v) => !v)} onStartExport={() => void handleStartExport()} exporting={exporting}
          adConfig={adConfig} lastExport={exportResult} onUpdateSponsor={handleUpdateSponsor}
          onUpdateDirector={handleUpdateDirector} onRollUnique={handleRollUnique} onClearHistory={handleClearFpHistory}
          onRefreshAds={() => setAdConfig(loadAdBillboardsConfig())}
        />
      )}
    </div>
  );
}
