import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Clapperboard, Download, Smartphone, X } from 'lucide-react';
import type { SceneMoodId } from '../../sim/sceneDirector/types.ts';
import {
  buildVideoGenPlan,
  type SeriesJobItem,
  type VideoGenAspect,
  type VideoGenCapabilities,
  type VideoGenConfig,
  type VideoGenFps,
  type VideoGenMode,
  type VideoGenResolution,
} from '../../sim/videoGen/index.ts';
import { detectVideoGenCapabilities } from '../../engine/videoGen/capabilities.ts';
import { VideoGenDurationAudioSection } from './VideoGenDurationAudioSection.tsx';
import { VideoGenSeriesFactorySection } from './VideoGenSeriesFactorySection.tsx';
import { VideoGenTourFields } from './VideoGenTourFields.tsx';

interface VideoGeneratorModalProps {
  open: boolean;
  defaultAspect: VideoGenAspect;
  defaultLang: 'id' | 'en';
  isGenerating: boolean;
  onStart: (cfg: VideoGenConfig) => void;
  onStartBatch?: (jobs: SeriesJobItem[]) => void;
  onClose: () => void;
}

export function VideoGeneratorModal({
  open,
  defaultAspect,
  defaultLang,
  isGenerating,
  onStart,
  onStartBatch,
  onClose,
}: VideoGeneratorModalProps) {
  const [mode, setMode] = useState<VideoGenMode>('az');
  const [actorId, setActorId] = useState<string | 'random'>('random');
  const [mapId, setMapId] = useState<string | 'random'>('random');
  const [customWordInput, setCustomWordInput] = useState('KUCING, GAJAH');
  const [lang, setLang] = useState<'id' | 'en'>(defaultLang);
  const [moodId, setMoodId] = useState<SceneMoodId | ''>('');
  const [aspect, setAspect] = useState<VideoGenAspect>(defaultAspect);
  const [resolution, setResolution] = useState<VideoGenResolution>('720p');
  const [fps, setFps] = useState<VideoGenFps>(30);
  const [durationSec, setDurationSec] = useState<number>(60);
  const [includeAudio, setIncludeAudio] = useState<boolean>(true);
  const [includeMusic, setIncludeMusic] = useState<boolean>(true);
  const [includeHook, setIncludeHook] = useState<boolean>(true);
  const [streamToDisk, setStreamToDisk] = useState<boolean>(true);
  const [caps, setCaps] = useState<VideoGenCapabilities | null>(null);

  useEffect(() => {
    if (!open) return;
    setAspect(defaultAspect);
    setLang(defaultLang);
  }, [open, defaultAspect, defaultLang]);

  const config: VideoGenConfig = useMemo(
    () => ({
      mode,
      mapId,
      actorId,
      lang,
      ...(moodId ? { moodId } : {}),
      ...(mode === 'custom_az' ? { customAzInput: customWordInput, customWordInput } : {}),
      ...(mode === 'spell' || mode === 'convoy_order' ? { customWordInput } : {}),
      aspect,
      resolution,
      fps,
      durationSec,
      includeAudio,
      includeMusic,
      includeHook,
      streamToDisk,
    }),
    [mode, mapId, actorId, lang, moodId, customWordInput, aspect, resolution, fps, durationSec, includeAudio, includeMusic, includeHook, streamToDisk],
  );

  const plan = useMemo(() => buildVideoGenPlan(config), [config]);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    void detectVideoGenCapabilities(plan.width, plan.height, plan.fps).then((res) => {
      if (alive) setCaps(res);
    });
    return () => { alive = false; };
  }, [open, plan.width, plan.height, plan.fps]);

  if (!open) return null;

  const canSubmit =
    !isGenerating &&
    (caps === null || caps.supported) &&
    (mode !== 'custom_az' || customWordInput.trim().length > 0);

  return (
    <div
      data-testid="video-gen-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vg-modal-title"
    >
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl bg-[#0f1622] border border-slate-600/40 shadow-2xl text-slate-100">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-700/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-300">
              <Clapperboard className="w-5 h-5" />
            </div>
            <div>
              <h2 id="vg-modal-title" className="text-base font-extrabold tracking-tight text-white">
                Generate Video MP4 Offline
              </h2>
              <p className="text-[11px] text-slate-400">
                Render langsung di browser &amp; unduh file MP4 tanpa rekam real-time (0 server).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Generate Video"
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs">
          {/* Desktop output guarantee banner */}
          <div className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl bg-sky-500/10 border border-sky-400/30 text-sky-200">
            <Smartphone className="w-4 h-4 shrink-0 mt-0.5 text-sky-300" />
            <span className="leading-relaxed">
              Output dirender di kanvas offscreen sesuai target. Memilih <strong>16:9</strong> tetap menghasilkan video desktop <strong>{plan.width}×{plan.height}</strong> meski dibuka dari browser HP.
            </span>
          </div>

          {caps && !caps.supported && (
            <div className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl bg-rose-500/15 border border-rose-400/40 text-rose-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" />
              <span>{caps.reason}</span>
            </div>
          )}

          {caps && caps.supported && includeAudio && !caps.hasAudioEncoder && (
            <div className="flex items-start gap-2.5 px-3 py-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
              <span>Browser ini tidak mendukung encoding audio WebCodecs (AAC/Opus), sehingga MP4 akan diekspor tanpa suara.</span>
            </div>
          )}

          <VideoGenTourFields
            mode={mode} setMode={setMode}
            actorId={actorId} setActorId={setActorId}
            lang={lang} setLang={setLang}
            customWordInput={customWordInput} setCustomWordInput={setCustomWordInput}
            mapId={mapId} setMapId={setMapId}
            moodId={moodId} setMoodId={setMoodId}
            aspect={aspect} setAspect={setAspect}
            resolution={resolution} setResolution={setResolution}
            fps={fps} setFps={setFps}
          />

          <VideoGenDurationAudioSection
            durationSec={durationSec}
            setDurationSec={setDurationSec}
            includeAudio={includeAudio}
            setIncludeAudio={setIncludeAudio}
            includeMusic={includeMusic}
            setIncludeMusic={setIncludeMusic}
            streamToDisk={streamToDisk}
            setStreamToDisk={setStreamToDisk}
            caps={caps}
            resolution={resolution}
            fps={fps}
            plan={plan}
          />

          <VideoGenSeriesFactorySection
            baseConfig={config}
            includeHook={includeHook}
            setIncludeHook={setIncludeHook}
            disabled={!canSubmit}
            onStartBatch={onStartBatch}
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-700/60 bg-[#0b1019]/80 rounded-b-2xl">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-300 hover:bg-slate-800 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={!canSubmit}
            onClick={() => onStart(config)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-extrabold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Generate &amp; Unduh MP4</span>
          </button>
        </div>
      </div>
    </div>
  );
}
