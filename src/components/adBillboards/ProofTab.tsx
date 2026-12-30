import { BarChart3, Download } from 'lucide-react';
import { MRC_MIN_SCREEN_COVERAGE, MRC_MIN_VIEWABLE_SEC } from '../../sim/adPlatform.ts';
import {
  clearProofOfPlayEntries,
  exportProofOfPlayCsv,
  summarizeProofOfPlay,
  type ProofOfPlayEntry,
} from '../../sim/adProofOfPlay.ts';
import { MODE_SHORT_LABEL, triggerTextDownload } from './utils.ts';

interface ProofTabProps {
  proofEntries: Record<string, ProofOfPlayEntry>;
  onReset: () => void;
  onNotify?: (msg: string) => void;
}

export function ProofTab({ proofEntries, onReset, onNotify }: ProofTabProps) {
  const rows = summarizeProofOfPlay(proofEntries);
  const totalImp = rows.reduce((s, r) => s + r.totalImpressions, 0);
  const totalSec = rows.reduce((s, r) => s + r.totalViewableSec, 0);

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-slate-900/75 border border-slate-700/60">
        <div>
          <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
            <BarChart3 className="w-4 h-4 text-sky-400" />
            Laporan Tayang IAB / MRC (Proof of Play)
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Dihitung sah jika ≥ {Math.round(MRC_MIN_SCREEN_COVERAGE * 100)}% bidang iklan masuk layar selama minimal {MRC_MIN_VIEWABLE_SEC.toFixed(1)} detik terus-menerus.
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={Object.keys(proofEntries).length === 0}
            onClick={() => {
              const csv = exportProofOfPlayCsv(proofEntries);
              triggerTextDownload('proof-of-play-reklame.csv', csv, 'text/csv;charset=utf-8');
              onNotify?.('Laporan Proof of Play (CSV) diunduh.');
            }}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-sky-500/20 hover:bg-sky-500/30 disabled:opacity-40 border border-sky-400/40 text-sky-200 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>
          <button
            type="button"
            onClick={() => {
              clearProofOfPlayEntries();
              onReset();
              onNotify?.('Data Proof of Play direset.');
            }}
            className="px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600/40 text-slate-300 cursor-pointer"
          >
            Reset
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-700/50">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Impresi Sah</div>
          <div className="text-xl font-black font-mono-num text-amber-300 mt-0.5">{totalImp}</div>
        </div>
        <div className="p-3 rounded-lg bg-slate-900/60 border border-slate-700/50">
          <div className="text-[10px] text-slate-400 uppercase font-semibold">Total Durasi Tayang</div>
          <div className="text-xl font-black font-mono-num text-emerald-300 mt-0.5">{totalSec.toFixed(1)} dtk</div>
        </div>
      </div>

      <div className="rounded-lg border border-slate-700/60 overflow-hidden">
        <table className="w-full text-left text-[11px]">
          <thead className="bg-slate-950/70 text-slate-400">
            <tr>
              <th className="px-3 py-2 font-semibold">Kampanye / Iklan</th>
              <th className="px-3 py-2 font-semibold">Impresi Sah</th>
              <th className="px-3 py-2 font-semibold">Durasi</th>
              <th className="px-3 py-2 font-semibold">Mode</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/80">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-slate-500">
                  Belum ada tayangan tercatat. Putar simulasi 3D saat billboard terlihat di kamera.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.campaignId} className="bg-slate-900/40">
                  <td className="px-3 py-2 font-semibold text-slate-100">{r.label}</td>
                  <td className="px-3 py-2 font-mono-num text-amber-300 font-bold">{r.totalImpressions}</td>
                  <td className="px-3 py-2 font-mono-num text-emerald-300">{r.totalViewableSec.toFixed(1)} dtk</td>
                  <td className="px-3 py-2 text-slate-400">
                    {r.modes.map((m) => MODE_SHORT_LABEL[m]).join(', ')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
