import { Copy, Trash2, Upload } from 'lucide-react';
import {
  AD_STYLE_DIMS,
  MAX_COPIES_PER_AD,
  evaluateMediaFit,
  type AdBillboardItem,
  type AdFrameStyle,
  type AdMediaFit,
} from '../../sim/adBillboards.ts';
import { AdPreviewBox } from './AdPreviewBox.tsx';
import { AdItemCampaignRow } from './AdItemCampaignRow.tsx';
import { FRAME_SWATCHES } from './utils.ts';

interface AdItemCardProps {
  item: AdBillboardItem;
  index: number;
  onUpdate: (patch: Partial<AdBillboardItem>) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  onRequestReplace: () => void;
}

export function AdItemCard({
  item,
  index,
  onUpdate,
  onDuplicate,
  onDelete,
  onRequestReplace,
}: AdItemCardProps) {
  return (
    <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-700/60 flex flex-col sm:flex-row gap-3 items-start">
      <AdPreviewBox item={item} />

      <div className="flex-1 min-w-0 w-full space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[10px] font-mono-num px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-600/40 shrink-0">
              #{index + 1} · {item.kind === 'video' ? 'VIDEO' : item.kind === 'image' ? 'GAMBAR' : 'TEKS'}
            </span>
            <span className="text-xs text-slate-400 truncate">
              {item.kind === 'text' ? 'Iklan Teks Tetap' : item.mediaName || 'File Media'}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={onDuplicate}
              title="Duplikat kartu reklame"
              className="p-1.5 rounded hover:bg-slate-700/70 text-slate-300 cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              title="Hapus reklame"
              className="p-1.5 rounded hover:bg-rose-500/20 text-rose-400 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {item.kind === 'text' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              value={item.text}
              maxLength={80}
              placeholder="Judul utama reklame"
              onChange={(e) => onUpdate({ text: e.target.value })}
              className="px-2.5 py-1.5 rounded-md bg-slate-950/90 border border-slate-600/50 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
            />
            <input
              type="text"
              value={item.subtext}
              maxLength={100}
              placeholder="Subjudul / Kontak / Website"
              onChange={(e) => onUpdate({ subtext: e.target.value })}
              className="px-2.5 py-1.5 rounded-md bg-slate-950/90 border border-slate-600/50 text-xs text-slate-100 focus:outline-none focus:border-amber-400"
            />
          </div>
        ) : (
          (() => {
            const fitInfo = evaluateMediaFit(item.mediaWidth, item.mediaHeight, item.style);
            const badgeCls =
              fitInfo.status === 'ideal'
                ? 'text-emerald-300 bg-emerald-500/15 border-emerald-400/35'
                : fitInfo.status === 'mismatch'
                  ? 'text-amber-200 bg-amber-500/15 border-amber-400/40'
                  : 'text-sky-200 bg-sky-500/15 border-sky-400/30';
            return (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onRequestReplace}
                  className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/50 text-slate-200 cursor-pointer"
                >
                  <Upload className="w-3 h-3" />
                  <span>Ganti File</span>
                </button>
                <div className="flex items-center rounded-md bg-slate-950/80 border border-slate-700/60 p-0.5 text-[10px]">
                  {(
                    [
                      ['cover', 'Penuh (Crop)'],
                      ['contain', 'Utuh (Pas)'],
                    ] as Array<[AdMediaFit, string]>
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => onUpdate({ fitMode: val })}
                      className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                        (item.fitMode ?? 'cover') === val
                          ? 'bg-sky-500/30 text-sky-200'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <span className={`px-2 py-0.5 rounded border text-[10px] font-medium ${badgeCls}`}>
                  {fitInfo.message}
                </span>
                {fitInfo.status === 'mismatch' && fitInfo.suggestedStyle !== item.style && (
                  <button
                    type="button"
                    onClick={() => onUpdate({ style: fitInfo.suggestedStyle })}
                    className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 cursor-pointer"
                  >
                    Pakai {AD_STYLE_DIMS[fitInfo.suggestedStyle].label}
                  </button>
                )}
              </div>
            );
          })()
        )}

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          <div className="flex items-center rounded-md bg-slate-950/70 border border-slate-700/60 p-0.5 text-[10px]">
            {(Object.keys(AD_STYLE_DIMS) as AdFrameStyle[]).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => onUpdate({ style: st })}
                className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${
                  item.style === st
                    ? 'bg-slate-700 text-amber-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {st === 'billboard' ? 'Billboard' : st === 'videotron' ? 'Videotron' : 'Totem'}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            {FRAME_SWATCHES.map((sw) => (
              <button
                key={sw}
                type="button"
                aria-label={`Warna bingkai ${sw}`}
                onClick={() => onUpdate({ frameColor: sw })}
                className={`w-4 h-4 rounded-full border cursor-pointer ${
                  item.frameColor.toLowerCase() === sw.toLowerCase()
                    ? 'border-white scale-110'
                    : 'border-slate-700'
                }`}
                style={{ backgroundColor: sw }}
              />
            ))}
          </div>

          {item.kind === 'text' && (
            <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
              <label className="flex items-center gap-1 cursor-pointer">
                <span>BG</span>
                <input
                  type="color"
                  value={item.bgColor}
                  onChange={(e) => onUpdate({ bgColor: e.target.value })}
                  className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                />
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <span>Teks</span>
                <input
                  type="color"
                  value={item.textColor}
                  onChange={(e) => onUpdate({ textColor: e.target.value })}
                  className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                />
              </label>
            </div>
          )}

          <label className="flex items-center gap-1.5 text-[10px] text-slate-300 ml-auto">
            <span>Ukuran {item.scale.toFixed(1)}×</span>
            <input
              type="range"
              min={0.7}
              max={1.6}
              step={0.1}
              value={item.scale}
              onChange={(e) => onUpdate({ scale: Number(e.target.value) })}
              className="w-16 accent-amber-500"
            />
          </label>

          <label className="flex items-center gap-1.5 text-[10px] text-slate-300">
            <span>Jumlah</span>
            <select
              value={item.copies}
              onChange={(e) => onUpdate({ copies: Number(e.target.value) })}
              className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-600/60 text-amber-300 font-mono-num text-[11px] cursor-pointer"
            >
              {Array.from({ length: MAX_COPIES_PER_AD }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n}×
                </option>
              ))}
            </select>
          </label>
        </div>

        <AdItemCampaignRow item={item} onUpdate={onUpdate} />
      </div>
    </div>
  );
}
