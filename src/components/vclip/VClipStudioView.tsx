import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, Clapperboard, Download, Pause, Play, X } from 'lucide-react';
import {
  buildDefaultVClipStoryboard,
  buildSyntheticBeatGrid,
  DEFAULT_BOY_STYLE,
  DEFAULT_GIRL_STYLE,
  DEFAULT_SAMPLE_LYRICS_ID,
  evaluateVClipFrameState,
  parseVClipLyrics,
  VCLIP_MOOD_PRESETS,
  type VClipCastMode,
  type VClipMoodPresetId,
  type VClipProjectConfig,
  type VClipSegment,
} from '../../sim/vclip/index.ts';
import type { VideoGenAspect, VideoGenFps, VideoGenResolution } from '../../sim/videoGen/index.ts';
import {
  createVClipStage,
  decodeVClipAudioFile,
  decodeVClipAudioUrl,
  drawVClipOverlay,
  exportVClipToMp4,
  fetchBuiltInMusicTracks,
  type BuiltInMusicTrack,
  type DecodedVClipAudio,
  type VClipExportProgress,
  type VClipExportResult,
  type VClipStageHandle,
} from '../../engine/vclip/index.ts';
import { supportsFileSystemStreaming } from '../../engine/videoGen/streamTarget.ts';
import { VClipDockTabs, type VClipDockTab } from './VClipDockTabs.tsx';
import { VClipExportBar } from './VClipExportBar.tsx';

interface VClipStudioViewProps {
  onClose: () => void;
}

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const INITIAL_DURATION = 120;

export function VClipStudioView({ onClose }: VClipStudioViewProps) {
  const [config, setConfig] = useState<VClipProjectConfig>(() => {
    const mood = VCLIP_MOOD_PRESETS.galau_hujan;
    return {
      title: 'Senja di Ujung Malam',
      artist: 'VClip Studio',
      moodId: 'galau_hujan',
      cast: 'girl',
      girlStyle: { ...DEFAULT_GIRL_STYLE },
      boyStyle: { ...DEFAULT_BOY_STYLE },
      carColor: mood.carColor,
      letterbox: true,
      lyricPosition: 'bottom_center',
      showTitleCard: true,
      lyrics: parseVClipLyrics(DEFAULT_SAMPLE_LYRICS_ID, INITIAL_DURATION),
      segments: buildDefaultVClipStoryboard(INITIAL_DURATION, 'galau_hujan', 'girl'),
      durationSec: INITIAL_DURATION,
      bpm: mood.defaultBpm,
      beatTimesSec: buildSyntheticBeatGrid(INITIAL_DURATION, mood.defaultBpm),
    };
  });

  const [rawLyrics, setRawLyrics] = useState(DEFAULT_SAMPLE_LYRICS_ID);
  const [previewAspect, setPreviewAspect] = useState<VideoGenAspect>('16:9');
  const [dockOpen, setDockOpen] = useState(true);
  const [dockTab, setDockTab] = useState<VClipDockTab>('audio');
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

  const glCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const ovCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<VClipStageHandle | null>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const timeRef = useRef(timeSec);
  timeRef.current = timeSec;
  const configRef = useRef(config);
  configRef.current = config;
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const renderNowRef = useRef<() => void>(() => {});

  useEffect(() => {
    void fetchBuiltInMusicTracks().then(setBuiltInTracks);
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (decodedAudio?.isBlobUrl) URL.revokeObjectURL(decodedAudio.objectUrl);
    };
  }, [decodedAudio]);

  // Mount Three.js stage + deterministic preview loop (with software WebGL afterDraw pacing)
  useEffect(() => {
    const glCanvas = glCanvasRef.current;
    const ovCanvas = ovCanvasRef.current;
    if (!glCanvas || !ovCanvas) return;

    const stage = createVClipStage(glCanvas, glCanvas.clientWidth || 960, glCanvas.clientHeight || 540, false);
    stageRef.current = stage;

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    glCanvas.addEventListener('webglcontextlost', onLost, false);
    glCanvas.addEventListener('webglcontextrestored', onRestored, false);

    let disposed = false;
    let rafId = 0;
    let timerId = 0;
    let lastPerf = performance.now();
    let lastUiSync = 0;

    const renderOnce = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.1, (now - lastPerf) / 1000);
      lastPerf = now;

      const cfg = configRef.current;
      let t = timeRef.current;
      const el = audioElRef.current;
      if (playingRef.current) {
        if (el && el.src && !el.paused && !el.ended) {
          t = el.currentTime;
        } else {
          t = (t + dt) % Math.max(1, cfg.durationSec);
        }
        timeRef.current = t;
        if (now - lastUiSync > 120) {
          lastUiSync = now;
          setTimeSec(t);
        }
      }

      const w = glCanvas.clientWidth || 960;
      const h = glCanvas.clientHeight || 540;
      if (glCanvas.width !== Math.round(w) || glCanvas.height !== Math.round(h)) {
        stage.resize(w, h, window.devicePixelRatio || 1);
      }
      if (ovCanvas.width !== Math.round(w) || ovCanvas.height !== Math.round(h)) {
        ovCanvas.width = Math.round(w);
        ovCanvas.height = Math.round(h);
      }

      const frame = evaluateVClipFrameState(cfg, t);
      stage.renderAt(cfg, frame);
      const ovCtx = ovCanvas.getContext('2d');
      if (ovCtx) drawVClipOverlay(ovCtx, ovCanvas.width, ovCanvas.height, cfg, frame);
    };

    const scheduleNext = () => {
      if (disposed) return;
      if (stage.isSoftwareGl) {
        const gl = stage.getContext();
        if ('fenceSync' in gl && typeof gl.fenceSync === 'function') {
          const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (fence) gl.deleteSync(fence);
              return;
            }
            const status = fence ? gl.getSyncParameter(fence, gl.SYNC_STATUS) : gl.SIGNALED;
            if (status === gl.SIGNALED) {
              if (fence) gl.deleteSync(fence);
              timerId = window.setTimeout(() => {
                renderOnce(performance.now());
                scheduleNext();
              }, 80);
            } else {
              timerId = window.setTimeout(poll, 16);
            }
          };
          timerId = window.setTimeout(poll, 16);
          return;
        }
        timerId = window.setTimeout(() => {
          renderOnce(performance.now());
          scheduleNext();
        }, 120);
      } else {
        rafId = window.requestAnimationFrame((now) => {
          renderOnce(now);
          scheduleNext();
        });
      }
    };

    renderNowRef.current = () => renderOnce(performance.now());
    renderOnce(performance.now());
    scheduleNext();

    return () => {
      disposed = true;
      renderNowRef.current = () => {};
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
      glCanvas.removeEventListener('webglcontextlost', onLost);
      glCanvas.removeEventListener('webglcontextrestored', onRestored);
      stage.dispose();
      stageRef.current = null;
    };
  }, []);

  useEffect(() => {
    renderNowRef.current();
  }, [config, previewAspect, timeSec]);

  // Sync HTMLAudioElement play/pause
  useEffect(() => {
    const el = audioElRef.current;
    if (!el || !decodedAudio) return;
    if (playing) {
      el.currentTime = Math.min(decodedAudio.analysis.durationSec, timeRef.current);
      void el.play().catch(() => undefined);
    } else {
      el.pause();
    }
  }, [playing, decodedAudio]);

  const applyDecodedAudio = useCallback((decoded: DecodedVClipAudio) => {
    setDecodedAudio(decoded);
    setChorusWindow({
      startSec: decoded.analysis.peakChorusStartSec,
      endSec: decoded.analysis.peakChorusEndSec,
    });
    setConfig((prev) => {
      const dur = Math.max(20, Math.round(decoded.analysis.durationSec));
      return {
        ...prev,
        title: decoded.name,
        durationSec: dur,
        bpm: decoded.analysis.bpm,
        beatTimesSec: decoded.analysis.beatTimesSec,
        lyrics: parseVClipLyrics(rawLyrics, dur),
        segments: buildDefaultVClipStoryboard(dur, prev.moodId, prev.cast, decoded.analysis),
      };
    });
    timeRef.current = 0;
    setTimeSec(0);
    setPlaying(true);
  }, [rawLyrics]);

  const handleUploadAudio = async (file: File) => {
    setIsDecoding(true);
    setExportError(null);
    try {
      const decoded = await decodeVClipAudioFile(file);
      applyDecodedAudio(decoded);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Gagal membaca file audio.');
    } finally {
      setIsDecoding(false);
    }
  };

  const handleSelectBuiltInTrack = async (track: BuiltInMusicTrack) => {
    setIsDecoding(true);
    setExportError(null);
    try {
      const decoded = await decodeVClipAudioUrl(track.url, track.name);
      applyDecodedAudio(decoded);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Gagal memuat lagu contoh.');
    } finally {
      setIsDecoding(false);
    }
  };

  const handleSelectMood = (moodId: VClipMoodPresetId) => {
    const mood = VCLIP_MOOD_PRESETS[moodId];
    setConfig((prev) => ({
      ...prev,
      moodId,
      carColor: mood.carColor,
      bpm: decodedAudio ? decodedAudio.analysis.bpm : mood.defaultBpm,
      beatTimesSec: decodedAudio ? decodedAudio.analysis.beatTimesSec : buildSyntheticBeatGrid(prev.durationSec, mood.defaultBpm),
      segments: buildDefaultVClipStoryboard(prev.durationSec, moodId, prev.cast, decodedAudio?.analysis),
    }));
  };

  const handleSelectCast = (cast: VClipCastMode) => {
    setConfig((prev) => ({
      ...prev,
      cast,
      segments: buildDefaultVClipStoryboard(prev.durationSec, prev.moodId, cast, decodedAudio?.analysis),
    }));
  };

  const handleUpdateSegment = (segmentId: string, patch: Partial<VClipSegment>) => {
    setConfig((prev) => ({
      ...prev,
      segments: prev.segments.map((s) => (s.id === segmentId ? { ...s, ...patch } : s)),
    }));
  };

  const handleSeek = (nextSec: number) => {
    const clamped = Math.max(0, Math.min(config.durationSec, nextSec));
    timeRef.current = clamped;
    setTimeSec(clamped);
    if (audioElRef.current && decodedAudio) {
      audioElRef.current.currentTime = clamped;
    }
  };

  const handleChangeRawLyrics = (text: string) => {
    setRawLyrics(text);
    setConfig((prev) => ({ ...prev, lyrics: parseVClipLyrics(text, prev.durationSec) }));
  };

  const handleImportLyricFile = async (file: File) => {
    const text = await file.text();
    handleChangeRawLyrics(text);
  };

  const handleStartExport = async () => {
    setPlaying(false);
    setExportError(null);
    setExportResult(null);
    setExporting(true);
    setExportProgress({ frame: 0, totalFrames: 1, percent: 0, storageMode: useDiskStream && supportsStream ? 'stream' : 'memory', codecLabel: 'H.264' });
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await exportVClipToMp4(
        {
          config,
          audioBuffer: decodedAudio?.audioBuffer ?? null,
          aspect: exportClipMode === 'chorus_shorts' ? '9:16' : '16:9',
          resolution: exportResolution,
          fps: exportFps,
          clipMode: exportClipMode,
          chorusStartSec: chorusWindow.startSec,
          chorusEndSec: chorusWindow.endSec,
          useDiskStream,
        },
        (p) => setExportProgress(p),
        controller.signal,
      );
      setExportResult(res);
    } catch (err) {
      setExportError(err instanceof Error ? err.message : 'Export MP4 gagal.');
    } finally {
      setExporting(false);
      abortRef.current = null;
    }
  };

  const activeFrame = evaluateVClipFrameState(config, timeSec);
  const activeSegIdx = Math.max(0, config.segments.findIndex((s) => s.id === activeFrame.segment.id));

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#0b0d12] text-slate-100 select-none">
      <audio
        ref={audioElRef}
        src={decodedAudio?.objectUrl}
        onEnded={() => setPlaying(false)}
        className="hidden"
      />

      {/* 3-Zone Top Bar */}
      <header className="h-12 shrink-0 px-4 flex items-center justify-between gap-3 bg-[#10141c] border-b border-white/10">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-md bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
            <Clapperboard className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold leading-tight tracking-tight whitespace-nowrap">VClip Studio</div>
            <div className="text-[11px] text-slate-400 truncate font-mono-num">
              {activeFrame.segment.label} · {config.bpm} BPM · {VCLIP_MOOD_PRESETS[config.moodId].label}
            </div>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-1.5">
          {(['16:9', '9:16'] as const).map((asp) => (
            <button
              key={asp}
              type="button"
              onClick={() => setPreviewAspect(asp)}
              className={`px-2.5 py-1 rounded text-xs font-mono-num border cursor-pointer ${
                previewAspect === asp
                  ? 'bg-amber-500/20 text-amber-300 border-amber-400/50'
                  : 'bg-white/5 text-slate-400 border-white/10 hover:text-slate-200'
              }`}
            >
              {asp}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setConfig((prev) => ({ ...prev, letterbox: !prev.letterbox }))}
            className={`px-2.5 py-1 rounded text-xs border cursor-pointer whitespace-nowrap ${
              config.letterbox
                ? 'bg-white/12 text-slate-100 border-white/25'
                : 'bg-white/5 text-slate-400 border-white/10'
            }`}
          >
            21:9
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={exporting}
            onClick={() => {
              setDockOpen(true);
              setDockTab('lyrics');
              void handleStartExport();
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export MP4</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup VClip"
            className="p-1.5 rounded-md bg-white/5 hover:bg-white/15 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      <VClipExportBar
        exporting={exporting}
        progress={exportProgress}
        lastResult={exportResult}
        error={exportError}
        onCancel={() => abortRef.current?.abort()}
        onDismiss={() => {
          setExportError(null);
          setExportResult(null);
        }}
      />

      {/* Screening Viewport */}
      <main className="flex-1 min-h-0 flex flex-col items-center justify-center p-3 gap-2.5 overflow-hidden">
        <div
          className={`relative overflow-hidden rounded-lg border border-white/12 bg-black shadow-2xl ${
            previewAspect === '9:16'
              ? 'h-full max-h-[calc(100%-40px)] aspect-[9/16]'
              : 'w-full max-w-[1040px] max-h-[calc(100%-40px)] aspect-video'
          }`}
        >
          <canvas ref={glCanvasRef} className="absolute inset-0 w-full h-full block" />
          <canvas ref={ovCanvasRef} className="absolute inset-0 w-full h-full block pointer-events-none" />
          {contextLost && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80 text-sm text-amber-300">
              Koneksi WebGL terputus, memuat ulang tampilan 3D…
            </div>
          )}
        </div>

        {/* Minimal Timeline Scrub Bar */}
        <div className="w-full max-w-[1040px] flex items-center gap-3 px-1">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            aria-label={playing ? 'Pause' : 'Play'}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0 cursor-pointer"
          >
            {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>

          <span className="text-xs font-mono-num text-slate-300 whitespace-nowrap">
            {fmtTime(timeSec)} / {fmtTime(config.durationSec)}
          </span>

          <div className="relative flex-1 h-7 flex items-center">
            {/* Segment ticks + chorus peak band */}
            <div className="absolute inset-x-0 h-1.5 rounded-full bg-white/10 overflow-hidden pointer-events-none">
              <div
                className="absolute inset-y-0 bg-amber-500/35"
                style={{
                  left: `${(chorusWindow.startSec / Math.max(1, config.durationSec)) * 100}%`,
                  width: `${((chorusWindow.endSec - chorusWindow.startSec) / Math.max(1, config.durationSec)) * 100}%`,
                }}
              />
              {config.segments.slice(1).map((seg) => (
                <span
                  key={seg.id}
                  className="absolute inset-y-0 w-px bg-white/30"
                  style={{ left: `${(seg.startSec / Math.max(1, config.durationSec)) * 100}%` }}
                />
              ))}
            </div>
            <input
              type="range"
              min={0}
              max={config.durationSec}
              step={0.1}
              value={timeSec}
              onChange={(e) => handleSeek(Number(e.target.value))}
              aria-label="Timeline video klip"
              className="relative w-full accent-amber-500 cursor-pointer bg-transparent"
            />
          </div>

          <button
            type="button"
            onClick={() => setDockOpen((o) => !o)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/12 text-xs text-slate-300 cursor-pointer whitespace-nowrap"
          >
            <span>{dockOpen ? 'Tutup Panel' : 'Buka Panel'}</span>
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          </button>
        </div>
      </main>

      {/* Collapsible Bottom Dock */}
      {dockOpen && (
        <VClipDockTabs
          tab={dockTab}
          onChangeTab={setDockTab}
          config={config}
          rawLyrics={rawLyrics}
          builtInTracks={builtInTracks}
          activeTrackName={decodedAudio?.name ?? ''}
          isDecoding={isDecoding}
          activeSegmentIndex={activeSegIdx}
          chorusStartSec={chorusWindow.startSec}
          chorusEndSec={chorusWindow.endSec}
          exportClipMode={exportClipMode}
          exportResolution={exportResolution}
          exportFps={exportFps}
          useDiskStream={useDiskStream}
          supportsStream={supportsStream}
          onUploadAudio={(f) => void handleUploadAudio(f)}
          onSelectBuiltInTrack={(tr) => void handleSelectBuiltInTrack(tr)}
          onUpdateConfig={(patch) => setConfig((prev) => ({ ...prev, ...patch }))}
          onSelectMood={handleSelectMood}
          onSelectCast={handleSelectCast}
          onUpdateSegment={handleUpdateSegment}
          onSeekToSegment={(seg) => handleSeek(seg.startSec + 0.1)}
          onChangeRawLyrics={handleChangeRawLyrics}
          onImportLyricFile={(f) => void handleImportLyricFile(f)}
          onChangeExportClipMode={setExportClipMode}
          onChangeExportResolution={setExportResolution}
          onChangeExportFps={setExportFps}
          onToggleDiskStream={() => setUseDiskStream((v) => !v)}
          onStartExport={() => void handleStartExport()}
          exporting={exporting}
        />
      )}
    </div>
  );
}
