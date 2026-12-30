import type { RefObject } from 'react';
import { Download, Image as ImageIcon, Type, Upload, Video } from 'lucide-react';
import {
  AD_MEDIA_FORMAT_TIP,
  AD_STYLE_DIMS,
  exportAdCampaignsJson,
  importAdCampaignsJson,
  type AdBillboardsConfig,
  type AdFrameStyle,
} from '../../sim/adBillboards.ts';
import { triggerTextDownload } from './utils.ts';

interface AdsAddToolbarProps {
  config: AdBillboardsConfig;
  busy: boolean;
  remainingSlots: number;
  imageInputRef: RefObject<HTMLInputElement | null>;
  videoInputRef: RefObject<HTMLInputElement | null>;
  replaceInputRef: RefObject<HTMLInputElement | null>;
  importJsonRef: RefObject<HTMLInputElement | null>;
  onAddText: () => void;
  onUploadNew: (file: File | null, kind: 'image' | 'video') => void;
  onReplaceMedia: (file: File | null) => void;
  onChange: (next: AdBillboardsConfig) => void;
  onNotify?: (msg: string) => void;
}

export function AdsAddToolbar({
  config,
  busy,
  remainingSlots,
  imageInputRef,
  videoInputRef,
  replaceInputRef,
  importJsonRef,
  onAddText,
  onUploadNew,
  onReplaceMedia,
  onChange,
  onNotify,
}: AdsAddToolbarProps) {
  return (
    <>
      <div className="px-4 py-2.5 border-b border-slate-800 flex flex-wrap items-center gap-2 bg-[#0d1420]">
        <button
          type="button"
          disabled={busy || remainingSlots <= 0}
          onClick={onAddText}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-slate-950 cursor-pointer"
        >
          <Type className="w-3.5 h-3.5" />
          <span>+ Reklame Teks</span>
        </button>
        <button
          type="button"
          disabled={busy || remainingSlots <= 0}
          onClick={() => imageInputRef.current?.click()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-45 text-sky-200 border border-sky-400/40 cursor-pointer"
        >
          <ImageIcon className="w-3.5 h-3.5" />
          <span>+ Upload Gambar</span>
        </button>
        <button
          type="button"
          disabled={busy || remainingSlots <= 0}
          onClick={() => videoInputRef.current?.click()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold bg-violet-500/20 hover:bg-violet-500/30 disabled:opacity-45 text-violet-200 border border-violet-400/40 cursor-pointer"
        >
          <Video className="w-3.5 h-3.5" />
          <span>+ Upload Video</span>
        </button>

        <input
          ref={imageInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            e.target.value = '';
            onUploadNew(f, 'image');
          }}
        />
        <input
          ref={videoInputRef}
          type="file"
          accept="video/mp4,video/webm,video/quicktime"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            e.target.value = '';
            onUploadNew(f, 'video');
          }}
        />
        <input
          ref={replaceInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm,video/quicktime"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0] ?? null;
            e.target.value = '';
            onReplaceMedia(f);
          }}
        />
        <input
          ref={importJsonRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            f.text().then((txt) => {
              const parsed = importAdCampaignsJson(txt);
              if (!parsed) {
                onNotify?.('File JSON kampanye tidak valid.');
                return;
              }
              onChange(parsed);
              onNotify?.(`Kampanye diimpor (${parsed.items.length} iklan).`);
            });
          }}
        />
        <div className="flex items-center gap-1.5 ml-auto">
          {busy && <span className="text-[11px] text-amber-300 mr-1">Menyimpan file...</span>}
          <button
            type="button"
            onClick={() => {
              const json = exportAdCampaignsJson(config);
              triggerTextDownload('kampanye-reklame.json', json, 'application/json');
              onNotify?.('Konfigurasi kampanye (JSON) diekspor.');
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-slate-200 cursor-pointer"
          >
            <Download className="w-3 h-3" />
            <span>Ekspor JSON</span>
          </button>
          <button
            type="button"
            onClick={() => importJsonRef.current?.click()}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-slate-200 cursor-pointer"
          >
            <Upload className="w-3 h-3" />
            <span>Impor JSON</span>
          </button>
        </div>
      </div>

      <div className="px-4 py-2 border-b border-slate-800/90 bg-slate-950/60">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px]">
          {(Object.keys(AD_STYLE_DIMS) as AdFrameStyle[]).map((st) => {
            const info = AD_STYLE_DIMS[st];
            return (
              <div
                key={st}
                className="px-2.5 py-1.5 rounded-md bg-slate-900/80 border border-slate-700/60 flex flex-col gap-0.5"
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="font-bold text-slate-200">{info.label}</span>
                  <span className="font-mono-num text-amber-300">{info.recommendedPx}</span>
                </div>
                <div className="text-slate-400">
                  {info.ratioLabel} · HD: {info.altPx}
                </div>
              </div>
            );
          })}
        </div>
        <div className="text-[10px] text-slate-400 mt-1.5">{AD_MEDIA_FORMAT_TIP}</div>
      </div>
    </>
  );
}
