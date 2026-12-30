import { Check, Copy, FileText, Image as ImageIcon } from 'lucide-react';
import { GLOBAL_LANG_LIST, type GlobalLangCode } from '../../sim/studioPro.ts';
import type { YouTubeMetadata } from '../../sim/youtubeStudio.ts';

function CopyBtn({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-1 px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600/50 text-[10px] font-bold text-slate-200 cursor-pointer"
    >
      {active ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
      <span>{active ? 'Disalin' : label}</span>
    </button>
  );
}

export function ThumbnailMetaPanel({
  lang,
  aspect,
  meta,
  copiedKey,
  onRegenerateMeta,
  onChangeMeta,
  onCopy,
  onCopyAll,
  onDownloadTxt,
}: {
  lang: GlobalLangCode;
  aspect: '16:9' | '9:16';
  meta: YouTubeMetadata;
  copiedKey: string | null;
  onRegenerateMeta: (nextLang: GlobalLangCode, nextAspect: '16:9' | '9:16') => void;
  onChangeMeta: (updater: (m: YouTubeMetadata) => YouTubeMetadata) => void;
  onCopy: (key: string, value: string, label: string) => void;
  onCopyAll: () => void;
  onDownloadTxt: () => void;
}) {
  return (
    <div className="lg:col-span-5 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-1.5 text-xs font-bold text-amber-300 uppercase tracking-wider">
          <ImageIcon className="w-3.5 h-3.5" />
          <span>Metadata YouTube</span>
        </div>
        <div className="flex items-center gap-1">
          {GLOBAL_LANG_LIST.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => onRegenerateMeta(l.code, aspect)}
              className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer ${
                lang === l.code
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {l.flag}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-slate-400">
            Judul Video ({meta.title.length}/100)
          </span>
          <CopyBtn active={copiedKey === 'title'} onClick={() => onCopy('title', meta.title, 'Judul')} label="Salin" />
        </div>
        <textarea
          rows={2}
          maxLength={100}
          value={meta.title}
          onChange={(e) => onChangeMeta((m) => ({ ...m, title: e.target.value }))}
          className="w-full px-2.5 py-2 rounded-md bg-slate-800 border border-slate-600 text-xs font-semibold text-slate-100 leading-snug resize-none"
        />
      </div>

      <div className="p-3 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-slate-400">Deskripsi Video</span>
          <CopyBtn active={copiedKey === 'desc'} onClick={() => onCopy('desc', meta.description, 'Deskripsi')} label="Salin" />
        </div>
        <textarea
          rows={5}
          value={meta.description}
          onChange={(e) => onChangeMeta((m) => ({ ...m, description: e.target.value }))}
          className="w-full px-2.5 py-2 rounded-md bg-slate-800 border border-slate-600 text-xs text-slate-200 leading-relaxed"
        />
      </div>

      <div className="p-3 rounded-lg bg-slate-900/70 border border-slate-700/50 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-semibold text-slate-400">Tag ({meta.tags.length})</span>
          <CopyBtn active={copiedKey === 'tags'} onClick={() => onCopy('tags', meta.tags.join(', '), 'Tag')} label="Salin Tag" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {meta.tags.map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10px] font-medium text-sky-200"
            >
              {tag}
            </span>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={onCopyAll}
          className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold cursor-pointer"
        >
          {copiedKey === 'all' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          <span>{copiedKey === 'all' ? 'Tersalin!' : 'Salin Semua'}</span>
        </button>
        <button
          type="button"
          onClick={onDownloadTxt}
          className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-bold text-slate-100 cursor-pointer"
        >
          <FileText className="w-3.5 h-3.5 text-emerald-400" />
          <span>.TXT</span>
        </button>
      </div>
    </div>
  );
}
