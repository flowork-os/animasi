import { Shield } from 'lucide-react';
import type { AdBillboardsConfig } from '../../sim/adBillboards.ts';
import {
  AD_MODE_ORDER,
  AD_MODE_POLICY_TABLE,
  type AdValidationReport,
} from '../../sim/adPlatform.ts';

interface PolicyTabProps {
  config: AdBillboardsConfig;
  validationReport?: AdValidationReport | null;
  onChange: (next: AdBillboardsConfig) => void;
}

export function PolicyTab({ config, validationReport, onChange }: PolicyTabProps) {
  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-lg bg-slate-900/75 border border-slate-700/60">
        <div>
          <div className="text-xs font-bold text-slate-100 flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-emerald-400" />
            Proteksi Sponsor Mode Edukasi
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            Billboard tetap berdiri utuh (hanya goyang ringan) saat tersenggol di semua mode edukasi agar logo sponsor tetap terbaca.
          </div>
        </div>
        <label className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-emerald-500/15 border border-emerald-400/40 text-xs font-semibold text-emerald-200 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={config.protectInEdu !== false}
            onChange={(e) => onChange({ ...config, protectInEdu: e.target.checked })}
            className="accent-emerald-400"
          />
          <span>{config.protectInEdu !== false ? 'Aktif' : 'Nonaktif'}</span>
        </label>
      </div>

      <div className="p-3 rounded-lg bg-slate-900/75 border border-slate-700/60 space-y-2">
        <div className="text-xs font-bold text-slate-100">Status Validator Peta Aktif</div>
        {validationReport ? (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span
                className={`px-2 py-0.5 rounded font-bold border ${
                  validationReport.ok
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40'
                    : 'bg-amber-500/15 text-amber-200 border-amber-400/40'
                }`}
              >
                {validationReport.ok ? 'VALID & BEBAS BRANDING' : `${validationReport.issues.length} PERINGATAN`}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono-num">
                Mode: {AD_MODE_POLICY_TABLE[validationReport.mode].label}
              </span>
              <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-amber-300 font-mono-num">
                Slot: {validationReport.placedCount}/{validationReport.maxAllowed}
              </span>
              {validationReport.minObservedSpacingM !== null && (
                <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-sky-300 font-mono-num">
                  Jarak Min: {validationReport.minObservedSpacingM}m
                </span>
              )}
            </div>
            {validationReport.issues.length > 0 && (
              <ul className="space-y-1 text-[11px] text-amber-200 list-disc pl-5">
                {validationReport.issues.slice(0, 6).map((iss, idx) => (
                  <li key={`${iss.instanceId}_${idx}`}>{iss.message}</li>
                ))}
              </ul>
            )}
          </div>
        ) : (
          <div className="text-[11px] text-slate-400">
            Menunggu laporan validasi dari peta 3D aktif.
          </div>
        )}
      </div>

      <div className="rounded-lg border border-slate-700/60 overflow-hidden">
        <div className="px-3 py-2 bg-slate-900/90 border-b border-slate-700/60 text-xs font-bold text-slate-100">
          Tabel Aturan Tunggal (Single Source of Truth)
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px]">
            <thead className="bg-slate-950/70 text-slate-400">
              <tr>
                <th className="px-3 py-2 font-semibold">Mode</th>
                <th className="px-3 py-2 font-semibold">Aturan Penempatan</th>
                <th className="px-3 py-2 font-semibold">Maks Slot</th>
                <th className="px-3 py-2 font-semibold">Proteksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {AD_MODE_ORDER.map((mk) => {
                const pol = AD_MODE_POLICY_TABLE[mk];
                return (
                  <tr key={mk} className="bg-slate-900/40">
                    <td className="px-3 py-2 font-bold text-amber-300 whitespace-nowrap">{pol.label}</td>
                    <td className="px-3 py-2 text-slate-300">{pol.description}</td>
                    <td className="px-3 py-2 font-mono-num text-slate-200 whitespace-nowrap">{pol.maxBillboards}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                          pol.protectByDefault
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        {pol.protectByDefault ? 'Tegak' : 'Bisa Jatuh'}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
