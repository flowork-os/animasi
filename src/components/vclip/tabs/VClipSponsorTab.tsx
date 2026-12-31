import { Download, FileSpreadsheet, RefreshCw } from 'lucide-react';
import type { AdBillboardsConfig } from '../../../sim/adBillboards.ts';
import { exportProofOfPlayCsv, loadProofOfPlayEntries, summarizeProofOfPlay } from '../../../sim/adProofOfPlay.ts';
import {
  DEFAULT_VCLIP_SPONSOR_SETTINGS,
  resolveVClipEligibleCampaigns,
  type VClipProjectConfig,
  type VClipSponsorSettings,
} from '../../../sim/vclip/index.ts';
import type { VClipExportResult, VClipSponsorDeckFrame } from '../../../engine/vclip/index.ts';

interface Props {
  config: VClipProjectConfig;
  adConfig: AdBillboardsConfig;
  lastExport: VClipExportResult | null;
  onUpdateSponsor: (patch: Partial<VClipSponsorSettings>) => void;
  onRefreshAds: () => void;
}

function downloadText(fileName: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = fileName; a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadDataUrl(fileName: string, dataUrl: string) {
  const a = document.createElement('a');
  a.href = dataUrl; a.download = fileName; a.click();
}

export function VClipSponsorTab({ config, adConfig, lastExport, onUpdateSponsor, onRefreshAds }: Props) {
  const sp = { ...DEFAULT_VCLIP_SPONSOR_SETTINGS, ...(config.sponsor ?? {}) };
  const resolved = resolveVClipEligibleCampaigns(adConfig, sp);
  const vclipEntries = Object.fromEntries(
    Object.entries(loadProofOfPlayEntries()).filter(([, e]) => e.mode === 'vclip'),
  );
  const summary = summarizeProofOfPlay(vclipEntries);
  const deck: VClipSponsorDeckFrame[] = lastExport?.sponsorDeck ?? [];

  const handleExportCsv = () => {
    const csv = lastExport?.proofCsv || exportProofOfPlayCsv(vclipEntries);
    downloadText(`vclip-proof-of-play-${new Date().toISOString().slice(0, 10)}.csv`, csv, 'text/csv;charset=utf-8');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
      <div className="lg:col-span-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
            Reklame SSOT &amp; Sponsor Lock
          </span>
          <button
            type="button"
            onClick={onRefreshAds}
            className="flex items-center gap-1 px-2 py-1 rounded bg-white/5 hover:bg-white/15 border border-white/10 text-[10px] text-slate-200 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Muat Ulang</span>
          </button>
        </div>

        <label className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white/[0.03] border border-white/10 text-xs text-slate-200 cursor-pointer">
          <span>Tampilkan Iklan Diegetik &amp; Slate</span>
          <input
            type="checkbox"
            aria-label="Tampilkan iklan MV"
            checked={sp.enabled}
            onChange={(e) => onUpdateSponsor({ enabled: e.target.checked })}
            className="accent-amber-500"
          />
        </label>

        <div className="space-y-1">
          <div className="text-[11px] text-slate-400">Kunci Eksklusif 1 Brand (1 Lagu Penuh)</div>
          <select
            aria-label="Kunci sponsor eksklusif"
            value={sp.exclusiveCampaignId}
            onChange={(e) => onUpdateSponsor({ exclusiveCampaignId: e.target.value })}
            className="w-full px-2.5 py-1.5 rounded-md bg-[#181e2a] border border-white/15 text-xs text-slate-100"
          >
            <option value="">Otomatis (Rotasi Kampanye Aktif)</option>
            {adConfig.items.map((it) => {
              const cid = it.campaignId || it.id;
              return <option key={it.id} value={cid}>{it.text || cid}</option>;
            })}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={sp.showLowerThird} onChange={(e) => onUpdateSponsor({ showLowerThird: e.target.checked })} className="accent-amber-500" />
            <span>Lower-Third Tipis</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={sp.showEndSlate} onChange={(e) => onUpdateSponsor({ showEndSlate: e.target.checked })} className="accent-amber-500" />
            <span>End-Slate Outro</span>
          </label>
        </div>

        <div className="text-[11px] text-slate-400 px-2.5 py-1.5 rounded-md bg-white/[0.03] border border-white/10 truncate">
          Aktif: <span className="text-slate-100 font-medium">{resolved.primary.text || 'ADVERTISE HERE'}</span>
          {resolved.isFallback ? ' · Fallback Default' : resolved.isExclusive ? ' · Eksklusif' : ''}
        </div>
      </div>

      <div className="lg:col-span-7 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Proof-of-Play (mode: vclip) &amp; Sponsor Deck
          </span>
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[11px] font-medium cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Unduh CSV Laporan</span>
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {deck.length > 0 ? deck.map((fr, idx) => (
            <button
              key={`${fr.surfaceId}_${idx}`}
              type="button"
              onClick={() => downloadDataUrl(`vclip-sponsor-frame-${idx + 1}.png`, fr.dataUrl)}
              className="group relative rounded-md overflow-hidden border border-white/15 bg-black aspect-video cursor-pointer text-left"
              title="Klik untuk mengunduh PNG bukti tayang"
            >
              <img src={fr.dataUrl} alt={`Frame sponsor ${idx + 1}`} className="w-full h-full object-cover" />
              <div className="absolute inset-x-0 bottom-0 bg-black/75 px-1.5 py-0.5 flex items-center justify-between text-[10px] text-slate-100 font-mono-num">
                <span>{Math.round(fr.coverageRatio * 100)}% · {fr.timeSec}s</span>
                <Download className="w-3 h-3 text-amber-300" />
              </div>
            </button>
          )) : (
            <div className="col-span-3 p-3 rounded-lg bg-white/[0.02] border border-dashed border-white/15 text-[11px] text-slate-400">
              {summary.length > 0
                ? `Tercatat ${summary.reduce((a, r) => a + r.totalImpressions, 0)} impresi MRC dari ${summary.length} kampanye. Render MP4 untuk membuat 3 snapshot PNG Sponsor Deck otomatis.`
                : 'Belum ada snapshot Sponsor Deck. Render MP4 untuk menangkap 3 frame terbaik iklan secara otomatis beserta laporan CSV.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
