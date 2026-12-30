import { Download, Trash2, X } from 'lucide-react';
import type { VideoClip } from '../../sim/types.ts';

export function VideoClipsModal({
  clips,
  onDelete,
  onOpenThumbnail,
  onClose,
}: {
  clips: VideoClip[];
  onDelete: (id: string) => void;
  onOpenThumbnail?: (clip: VideoClip) => void;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 pointer-events-auto">
      <div className="w-full max-w-xl rounded-xl bg-[#101722] border border-slate-500/35 shadow-2xl p-4 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-700/60 pb-2">
          <h2 className="text-sm font-bold text-slate-100">Rekaman Video ({clips.length})</h2>
          <button type="button" onClick={onClose} className="p-1 text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="max-h-96 overflow-y-auto studio-scroll space-y-2.5">
          {clips.map((c) => (
            <div key={c.id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-700/60 space-y-2">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <video
                  src={c.url}
                  controls
                  poster={c.thumbnailDataUrl}
                  className={`${c.thumbnailDataUrl ? 'sm:col-span-8' : 'sm:col-span-12'} w-full rounded bg-black max-h-44`}
                />
                {c.thumbnailDataUrl && (
                  <img
                    src={c.thumbnailDataUrl}
                    alt={`Thumbnail ${c.name}`}
                    className="sm:col-span-4 w-full h-full max-h-44 object-cover rounded border border-amber-400/40"
                  />
                )}
              </div>
              {c.youtubeMeta && (
                <div className="px-2 py-1.5 rounded bg-slate-800/80 border border-slate-700/50 text-[11px] text-amber-200 font-semibold truncate">
                  {c.youtubeMeta.title}
                </div>
              )}
              <div className="flex items-center justify-between gap-2 flex-wrap text-xs text-slate-300">
                <div>
                  <div className="font-semibold text-slate-100">{c.name}</div>
                  <div className="text-[10px] font-mono-num text-slate-400">
                    <span className="font-black text-sky-300">{(c.format ?? 'webm').toUpperCase()}</span> ·{' '}
                    {c.resolution ? `${c.resolution.toUpperCase()} (${c.width}×${c.height}) · ` : ''}
                    {c.aspect} · {c.durationSec}d · {(c.sizeBytes / 1024 / 1024).toFixed(2)} MB
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {onOpenThumbnail && (
                    <button
                      type="button"
                      onClick={() => onOpenThumbnail(c)}
                      className="flex items-center gap-1 px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] cursor-pointer"
                    >
                      Thumbnail &amp; YT
                    </button>
                  )}
                  <a
                    href={c.url}
                    download={`${c.name.replace(/\s+/g, '_')}.${c.format === 'mp4' ? 'mp4' : 'webm'}`}
                    className="flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[11px]"
                  >
                    <Download className="w-3 h-3" /> Unduh {(c.format ?? 'webm').toUpperCase()}
                  </a>
                  <button
                    type="button"
                    onClick={() => onDelete(c.id)}
                    className="p-1 rounded bg-slate-800 hover:bg-red-500/20 text-slate-300 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
