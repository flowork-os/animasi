import { AlertTriangle, Info } from 'lucide-react';
import {
  DURATION_PRESETS,
  MAX_DURATION_SEC,
  MIN_DURATION_SEC,
  type VideoGenPlan,
  type VideoGenResolution,
  type VideoGenFps,
} from '../../sim/videoGen/index.ts';

interface VideoGenDurationAudioSectionProps {
  durationSec: number;
  setDurationSec: (sec: number) => void;
  includeAudio: boolean;
  setIncludeAudio: (v: boolean) => void;
  includeMusic: boolean;
  setIncludeMusic: (v: boolean) => void;
  resolution: VideoGenResolution;
  fps: VideoGenFps;
  plan: VideoGenPlan;
}

export function VideoGenDurationAudioSection({
  durationSec,
  setDurationSec,
  includeAudio,
  setIncludeAudio,
  includeMusic,
  setIncludeMusic,
  resolution,
  fps,
  plan,
}: VideoGenDurationAudioSectionProps) {
  return (
    <>
      <div className="space-y-1.5">
        <span className="text-[11px] font-bold text-slate-300">Durasi Video</span>
        <div className="flex flex-wrap gap-1.5">
          {DURATION_PRESETS.map((p) => (
            <button
              key={p.sec}
              type="button"
              onClick={() => setDurationSec(p.sec)}
              className={`px-2.5 py-1.5 rounded-lg font-semibold border cursor-pointer transition-colors ${
                durationSec === p.sec
                  ? 'bg-amber-500 text-slate-950 border-amber-400'
                  : 'bg-slate-900 text-slate-300 border-slate-600/60 hover:bg-slate-800'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 pt-1">
          <span className="text-slate-400">Kustom (detik):</span>
          <input
            type="number"
            min={MIN_DURATION_SEC}
            max={MAX_DURATION_SEC}
            value={durationSec}
            onChange={(e) => setDurationSec(Math.max(MIN_DURATION_SEC, Math.min(MAX_DURATION_SEC, Number(e.target.value) || 60)))}
            className="w-24 rounded-lg bg-slate-900 border border-slate-600/60 px-2 py-1 text-slate-100 font-mono-num"
          />
          <span className="text-[11px] text-slate-500">({MIN_DURATION_SEC}–{MAX_DURATION_SEC} dtk)</span>
        </label>
      </div>

      <div className="flex flex-wrap gap-4 pt-1">
        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={includeAudio}
            onChange={(e) => setIncludeAudio(e.target.checked)}
            className="accent-amber-500"
          />
          <span>Sertakan Suara Edu &amp; SFX (MP3/WAV)</span>
        </label>
        <label className={`flex items-center gap-2 cursor-pointer ${!includeAudio ? 'opacity-45' : ''}`}>
          <input
            type="checkbox"
            checked={includeMusic}
            disabled={!includeAudio}
            onChange={(e) => setIncludeMusic(e.target.checked)}
            className="accent-amber-500"
          />
          <span>Musik Latar Auto-Loop &amp; Ducking</span>
        </label>
      </div>

      <div className="flex items-start gap-2 text-[11px] text-slate-400 bg-slate-900/70 rounded-xl px-3 py-2 border border-slate-700/50">
        <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
        <span>
          Suara offline memakai aset lokal MP3/WAV &amp; musik latar. Narasi TTS Web Speech live belum bisa ditangkap oleh OfflineAudioContext.
        </span>
      </div>

      {plan.mobileWarning && (
        <div className="flex items-start gap-2 px-3 py-2 rounded-xl bg-amber-500/15 border border-amber-400/40 text-amber-200">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
          <span>
            Durasi panjang dengan {resolution}/{fps}fps membutuhkan RAM &amp; waktu lebih besar. Di HP disarankan <strong>720p · 30 FPS</strong> agar stabil.
          </span>
        </div>
      )}

      <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700/60 font-mono-num">
        <div>
          <div className="text-[11px] text-slate-400">Output Target</div>
          <div className="text-sm font-bold text-white">
            {plan.width}×{plan.height} · {plan.fps} fps · {plan.totalFrames.toLocaleString('id-ID')} frame
          </div>
        </div>
        <div className="text-right">
          <div className="text-[11px] text-slate-400">Estimasi Ukuran</div>
          <div className="text-sm font-bold text-amber-300">~{plan.estimatedSizeMb} MB</div>
        </div>
      </div>
    </>
  );
}
