import { useRef, useState } from 'react';
import { Download, Play, Sparkles, Square, Upload } from 'lucide-react';
import type { DirectorScript } from '../../sim/studioPro.ts';

export function ShortsTab({
  batchStatus,
  onStartBatchShorts,
  onStopBatchShorts,
  onOpenThumbnailStudio,
  directorRecording,
  directorPlaying,
  directorKeyframeCount,
  loadedScript,
  onToggleDirectorRecord,
  onExportDirectorScript,
  onImportDirectorScript,
  onPlayDirectorScript,
}: {
  batchStatus: { running: boolean; currentWord: string; index: number; total: number };
  onStartBatchShorts: (rawWords: string) => void;
  onStopBatchShorts: () => void;
  onOpenThumbnailStudio?: () => void;
  directorRecording: boolean;
  directorPlaying: boolean;
  directorKeyframeCount: number;
  loadedScript: DirectorScript | null;
  onToggleDirectorRecord: () => void;
  onExportDirectorScript: () => void;
  onImportDirectorScript: (file: File) => void;
  onPlayDirectorScript: () => void;
}) {
  const [batchWords, setBatchWords] = useState('ARKA,CARS,SUN,BUS,PLAY');
  const scriptInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-3">
        <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
          Batch Shorts Factory (Auto Rekam 9:16)
        </div>
        <p className="text-[11px] text-slate-400">
          Masukkan daftar kata dipisah koma. Studio otomatis merekam tiap kata berurutan
          dalam format vertikal 9:16 dan menyimpannya ke daftar klip video.
        </p>
        <input
          type="text"
          value={batchWords}
          onChange={(e) => setBatchWords(e.target.value)}
          className="w-full px-3 py-2 rounded-md bg-slate-800 border border-slate-600 text-slate-100 text-xs font-mono uppercase"
          placeholder="ARKA,CARS,SUN,BUS"
        />
        <div className="flex items-center justify-between gap-2 flex-wrap">
          {batchStatus.running ? (
            <div className="flex items-center gap-2 text-xs text-rose-300 font-semibold">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              <span>
                Merekam {batchStatus.index}/{batchStatus.total}: {batchStatus.currentWord}
              </span>
            </div>
          ) : (
            <span className="text-[11px] text-slate-400">Siap menjalankan antrean 9:16.</span>
          )}
          {batchStatus.running ? (
            <button
              type="button"
              onClick={onStopBatchShorts}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-500 hover:bg-rose-400 text-white text-xs font-bold cursor-pointer"
            >
              <Square className="w-3.5 h-3.5" />
              <span>Hentikan Batch</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onStartBatchShorts(batchWords)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>Mulai Batch 9:16</span>
            </button>
          )}
        </div>
      </div>

      {onOpenThumbnailStudio && (
        <div className="p-4 rounded-lg bg-slate-900/70 border border-amber-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Auto-Thumbnail &amp; Metadata YouTube
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Buat PNG thumbnail tajam (16:9 / 9:16) beserta judul, deskripsi &amp; tag ramah anak siap upload.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenThumbnailStudio}
            className="shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Buka Studio Thumbnail</span>
          </button>
        </div>
      )}

      <div className="p-4 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-3">
        <div className="flex items-center justify-between">
          <div className="text-xs font-bold uppercase tracking-wider text-sky-300">
            Director Script Replay (.json)
          </div>
          <span className="text-[11px] text-slate-400 font-mono">
            {directorKeyframeCount} keyframe
          </span>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={onToggleDirectorRecord}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold cursor-pointer ${
              directorRecording
                ? 'bg-rose-500 text-white'
                : 'bg-slate-800 border border-slate-600 text-slate-100 hover:bg-slate-700'
            }`}
          >
            {directorRecording ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{directorRecording ? 'Stop Rekam Script' : 'Rekam Keyframe'}</span>
          </button>
          <button
            type="button"
            onClick={onExportDirectorScript}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 border border-slate-600 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export .json</span>
          </button>
          <button
            type="button"
            onClick={() => scriptInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 border border-slate-600 hover:bg-slate-700 text-xs font-semibold cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-sky-400" />
            <span>Import .json</span>
          </button>
          <input
            ref={scriptInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportDirectorScript(f);
              e.target.value = '';
            }}
          />
          {loadedScript && (
            <button
              type="button"
              onClick={onPlayDirectorScript}
              disabled={directorPlaying}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>{directorPlaying ? 'Memutar...' : `Putar: ${loadedScript.title}`}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
