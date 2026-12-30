import { useRef } from 'react';
import { FolderOpen, Pause, Play, RefreshCw, Shuffle, SkipBack, SkipForward, Trash2, Upload } from 'lucide-react';
import type { AudioSettings, MusicTrackItem } from '../../sim/types.ts';

export function AudioPlaylistSection({
  settings,
  tracks,
  activeIdx,
  playing,
  onUpdate,
  onAddTracks,
  onRescanFolder,
  rescanningFolder = false,
  onRemoveTrack,
  onSelectTrack,
  onTogglePlay,
  onNextTrack,
  onPrevTrack,
}: {
  settings: AudioSettings;
  tracks: MusicTrackItem[];
  activeIdx: number;
  playing: boolean;
  onUpdate: (patch: Partial<AudioSettings>) => void;
  onAddTracks: (files: FileList) => void;
  onRescanFolder?: () => void;
  rescanningFolder?: boolean;
  onRemoveTrack: (idx: number) => void;
  onSelectTrack: (idx: number) => void;
  onTogglePlay: () => void;
  onNextTrack: () => void;
  onPrevTrack: () => void;
}) {
  const fileRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="pt-2 border-t border-slate-700/60 space-y-2">
      <div className="flex items-center justify-between gap-1 text-[10px] text-slate-300">
        <span className="flex items-center gap-1 font-semibold text-sky-300 truncate">
          <FolderOpen className="w-3 h-3 shrink-0" />
          public/music/ ({tracks.filter((t) => t.source === 'folder').length})
        </span>
        {onRescanFolder && (
          <button
            type="button"
            onClick={onRescanFolder}
            disabled={rescanningFolder}
            className="flex items-center gap-1 px-2 py-0.5 rounded bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/35 text-[9.5px] font-bold text-sky-200 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-2.5 h-2.5 ${rescanningFolder ? 'animate-spin' : ''}`} />
            Scan Ulang
          </button>
        )}
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="audio/*,.mp3,.ogg,.wav,.m4a,.aac,.flac,.webm"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files) onAddTracks(e.target.files);
          e.target.value = '';
        }}
      />
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer"
        >
          <Upload className="w-3 h-3" /> Tambah Lagu
        </button>
        <button
          type="button"
          onClick={() => onUpdate({ shuffleMusic: !settings.shuffleMusic })}
          title="Acak Playlist"
          className={`px-2 py-1.5 rounded border cursor-pointer ${
            settings.shuffleMusic
              ? 'bg-amber-500/20 border-amber-400 text-amber-300'
              : 'bg-slate-800 border-slate-700 text-slate-400'
          }`}
        >
          <Shuffle className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          disabled={tracks.length === 0}
          onClick={onPrevTrack}
          className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 cursor-pointer"
          aria-label="Lagu Sebelumnya"
        >
          <SkipBack className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          disabled={activeIdx < 0}
          onClick={onTogglePlay}
          className="px-4 py-1.5 rounded bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 cursor-pointer"
          aria-label="Putar atau Jeda Musik"
        >
          {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <button
          type="button"
          disabled={tracks.length === 0}
          onClick={onNextTrack}
          className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 cursor-pointer"
          aria-label="Lagu Berikutnya"
        >
          <SkipForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {tracks.length === 0 ? (
        <div className="rounded-lg bg-slate-900/70 border border-dashed border-slate-600/60 p-2 text-[10px] leading-relaxed text-slate-400">
          Taruh file <span className="text-slate-200 font-semibold">.mp3 / .wav / .ogg / .m4a</span> ke folder{' '}
          <span className="text-sky-300 font-mono">public/music/</span> lalu klik <span className="text-slate-200 font-semibold">Scan Ulang</span> — otomatis muncul di list ini!
        </div>
      ) : (
        <div className="max-h-32 overflow-y-auto studio-scroll space-y-1">
          {tracks.map((t, i) => {
            const isFolder = t.source === 'folder';
            return (
              <div
                key={t.id}
                onClick={() => onSelectTrack(i)}
                className={`flex items-center justify-between gap-1.5 px-2 py-1 rounded text-[11px] cursor-pointer ${
                  i === activeIdx
                    ? 'bg-amber-500/20 text-amber-300 border border-amber-400/35'
                    : 'bg-slate-800/70 text-slate-300 hover:bg-slate-700 border border-transparent'
                }`}
              >
                <span className="truncate flex-1">{i + 1}. {t.name}</span>
                <span
                  className={`shrink-0 px-1 py-0.2 rounded text-[8px] font-bold uppercase ${
                    isFolder
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-400/30'
                      : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                  }`}
                >
                  {isFolder ? 'FOLDER' : 'UPLOAD'}
                </span>
                {!isFolder && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveTrack(i);
                    }}
                    className="text-slate-400 hover:text-red-300 cursor-pointer"
                    aria-label={`Hapus ${t.name}`}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
