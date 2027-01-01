import type { VClipProjectConfig } from '../../../sim/vclip/index.ts';

interface Props {
  config: VClipProjectConfig;
  onUpdateConfig: (patch: Partial<VClipProjectConfig>) => void;
}

function readImageDataUrl(file: File, onLoad: (url: string) => void): void {
  const reader = new FileReader();
  reader.onload = () => { if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) onLoad(reader.result); };
  reader.readAsDataURL(file);
}

export function VClipVisualDnaPanel({ config, onUpdateConfig }: Props) {
  const media = config.hybridMedia;
  return (
    <div className="p-2 rounded-lg bg-white/[0.03] border border-white/10 space-y-1.5 text-[11px]">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1.5 text-slate-200 cursor-pointer shrink-0">
          <input type="checkbox" checked={config.visualDnaEnabled !== false} onChange={(e) => onUpdateConfig({ visualDnaEnabled: e.target.checked })} className="accent-amber-500" />
          <span>Visual DNA</span>
        </label>
        <input
          type="text" aria-label="Kunci Visual DNA kreator" placeholder="ID kreator / channel unik…"
          value={config.visualDnaKey ?? ''} onChange={(e) => onUpdateConfig({ visualDnaKey: e.target.value })}
          className="flex-1 min-w-[120px] px-2 py-0.5 rounded bg-[#181e2a] border border-white/15 text-[11px] text-slate-100 placeholder:text-slate-500 outline-none focus:border-amber-500/60"
        />
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <label className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer">
          {media?.logoDataUrl ? 'Ganti Logo' : 'Upload Logo'}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) readImageDataUrl(f, (logoDataUrl) => onUpdateConfig({ hybridMedia: { ...media, logoDataUrl } }));
            e.currentTarget.value = '';
          }} />
        </label>
        {media?.logoDataUrl && (
          <button type="button" onClick={() => onUpdateConfig({ hybridMedia: { ...media, logoDataUrl: undefined } })} className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 cursor-pointer">Hapus Logo</button>
        )}
        <label className="px-2 py-0.5 rounded bg-white/10 hover:bg-white/15 text-slate-200 cursor-pointer">
          {media?.coverDataUrl ? 'Ganti Cover' : 'Upload Cover'}
          <input type="file" accept="image/*" className="hidden" onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) readImageDataUrl(f, (coverDataUrl) => onUpdateConfig({ hybridMedia: { ...media, coverDataUrl, showCoverCard: true } }));
            e.currentTarget.value = '';
          }} />
        </label>
        {media?.coverDataUrl && (
          <button type="button" onClick={() => onUpdateConfig({ hybridMedia: { ...media, coverDataUrl: undefined } })} className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 cursor-pointer">Hapus Cover</button>
        )}
      </div>
    </div>
  );
}
