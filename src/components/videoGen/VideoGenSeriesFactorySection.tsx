import { useMemo, useState } from 'react';
import { Layers, Sparkles, Zap } from 'lucide-react';
import { MAP_IDS } from '../../maps/registry.generated.ts';
import {
  buildContentSeriesPresets,
  type SeriesJobItem,
  type VideoGenConfig,
} from '../../sim/videoGen/index.ts';
import { listVideoGenActorOptions } from '../../engine/videoGen/actorHelper.ts';

interface VideoGenSeriesFactorySectionProps {
  baseConfig: VideoGenConfig;
  includeHook: boolean;
  setIncludeHook: (v: boolean) => void;
  disabled: boolean;
  onStartBatch?: (jobs: SeriesJobItem[]) => void;
}

const COUNT_CHOICES = [3, 5, 7, 10] as const;

export function VideoGenSeriesFactorySection({
  baseConfig,
  includeHook,
  setIncludeHook,
  disabled,
  onStartBatch,
}: VideoGenSeriesFactorySectionProps) {
  const [seriesCount, setSeriesCount] = useState<number>(5);
  const [seriesSeed, setSeriesSeed] = useState<number>(2026);
  const [previewJobs, setPreviewJobs] = useState<SeriesJobItem[]>([]);

  const actors = useMemo(() => {
    const all = listVideoGenActorOptions();
    const vehicles = all.filter((a) => a.group === 'vehicle' || a.group === 'aircraft');
    return (vehicles.length > 0 ? vehicles : all).map((a) => ({ assetId: a.assetId, name: a.name }));
  }, []);

  const handleGenerateSeries = () => {
    const nextSeed = ((Date.now() ^ Math.floor(Math.random() * 0xffffff)) >>> 0) || seriesSeed + 17;
    setSeriesSeed(nextSeed);
    const jobs = buildContentSeriesPresets({
      baseConfig,
      count: seriesCount,
      availableMapIds: MAP_IDS,
      availableActors: actors,
      seed: nextSeed,
      ensureHook: includeHook,
    });
    setPreviewJobs(jobs);
  };

  return (
    <div
      data-testid="video-gen-factory-section"
      className="rounded-xl border border-cyan-500/35 bg-cyan-950/20 p-3 space-y-2.5"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-cyan-300">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>Factory Konten Otomatis (CT-8)</span>
        </div>
        <span className="rounded bg-emerald-500/20 border border-emerald-400/35 px-1.5 py-0.5 text-[9.5px] font-bold text-emerald-300">
          Iklan Fallback Aktif
        </span>
      </div>

      {/* 2-second retention hook toggle */}
      <label className="flex items-start gap-2 cursor-pointer rounded-lg bg-slate-900/75 border border-slate-700/60 px-2.5 py-2">
        <input
          type="checkbox"
          checked={includeHook}
          onChange={(e) => setIncludeHook(e.target.checked)}
          className="mt-0.5 accent-cyan-400"
        />
        <span className="text-[11px] leading-snug text-slate-200">
          <strong className="text-amber-300 inline-flex items-center gap-1">
            <Zap className="w-3 h-3 fill-current" />
            Hook 2 Detik Otomatis + CTA Akhir
          </strong>
          <span className="block text-[10px] text-slate-400">
            Sisipkan zoom pembuka &ldquo;Coba Tebak Siapa Menang?&rdquo; (Like/Subscribe/Komen) &amp; penutup CTA di semua mode MP4.
          </span>
        </span>
      </label>

      {/* One-click series generator */}
      {onStartBatch && (
        <div className="space-y-2 pt-0.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-200 inline-flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-cyan-300" />
              Template Seri Sekali Klik
            </span>
            <div className="flex items-center gap-1" role="group" aria-label="Jumlah Episode Seri">
              {COUNT_CHOICES.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setSeriesCount(c)}
                  className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border cursor-pointer transition ${
                    seriesCount === c
                      ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                      : 'bg-slate-900 text-slate-300 border-slate-600/60 hover:bg-slate-800'
                  }`}
                >
                  {c} Video
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleGenerateSeries}
              className="flex-1 min-w-[140px] flex items-center justify-center gap-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 px-3 py-1.5 text-[11px] font-extrabold text-cyan-200 cursor-pointer transition"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{previewJobs.length > 0 ? 'Acak Ulang Preset Seri' : `Buat ${seriesCount} Preset Seri`}</span>
            </button>

            {previewJobs.length > 0 && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => onStartBatch(previewJobs)}
                className="flex-1 min-w-[160px] flex items-center justify-center gap-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 px-3 py-1.5 text-[11px] font-extrabold text-slate-950 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed transition"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Generate Batch ({previewJobs.length} MP4)</span>
              </button>
            )}
          </div>

          {previewJobs.length > 0 && (
            <div
              data-testid="video-gen-series-list"
              className="max-h-36 overflow-y-auto studio-scroll space-y-1 rounded-lg bg-slate-950/75 border border-slate-700/60 p-2"
            >
              {previewJobs.map((job) => (
                <div
                  key={job.id}
                  className="flex items-center justify-between gap-2 rounded-md bg-slate-900/90 px-2 py-1 text-[10px]"
                >
                  <span className="truncate font-bold text-slate-100">{job.title}</span>
                  <div className="flex shrink-0 items-center gap-1">
                    {job.hasHook && (
                      <span className="rounded bg-amber-500/20 px-1 py-0.5 text-[9px] font-black text-amber-300">
                        HOOK 2d
                      </span>
                    )}
                    <span className="rounded bg-sky-500/20 px-1 py-0.5 text-[9px] font-black text-sky-300">
                      IKLAN
                    </span>
                    <span className="rounded bg-emerald-500/20 px-1 py-0.5 text-[9px] font-black text-emerald-300">
                      CTA
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
