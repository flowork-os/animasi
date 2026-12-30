import { Pause, Play, Shield } from 'lucide-react';
import type { AdBillboardItem } from '../../sim/adBillboards.ts';
import { AD_MODE_ORDER } from '../../sim/adPlatform.ts';
import { MODE_SHORT_LABEL } from './utils.ts';

interface AdItemCampaignRowProps {
  item: AdBillboardItem;
  onUpdate: (patch: Partial<AdBillboardItem>) => void;
}

export function AdItemCampaignRow({ item, onUpdate }: AdItemCampaignRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-800/80 text-[10px]">
      <button
        type="button"
        onClick={() => onUpdate({ paused: !item.paused })}
        className={`flex items-center gap-1 px-2 py-0.5 rounded border font-semibold cursor-pointer ${
          item.paused
            ? 'bg-slate-800 border-slate-600/60 text-slate-400'
            : 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
        }`}
      >
        {item.paused ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
        <span>{item.paused ? 'Pause' : 'Tayang'}</span>
      </button>

      <button
        type="button"
        onClick={() => onUpdate({ protectedSlot: !item.protectedSlot })}
        title="Jika aktif, reklame selalu berdiri utuh (hanya goyang ringan) di semua mode"
        className={`flex items-center gap-1 px-2 py-0.5 rounded border font-semibold cursor-pointer ${
          item.protectedSlot
            ? 'bg-sky-500/20 border-sky-400/45 text-sky-200'
            : 'bg-slate-950/70 border-slate-700/60 text-slate-400 hover:text-slate-200'
        }`}
      >
        <Shield className="w-3 h-3" />
        <span>{item.protectedSlot ? 'Kebal Sponsor' : 'Bisa Jatuh'}</span>
      </button>

      <label className="flex items-center gap-1 text-slate-400">
        <span>Mulai</span>
        <input
          type="date"
          value={item.startAt ?? ''}
          onChange={(e) => onUpdate({ startAt: e.target.value || undefined })}
          className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700/70 text-slate-200 font-mono-num"
        />
      </label>
      <label className="flex items-center gap-1 text-slate-400">
        <span>Sampai</span>
        <input
          type="date"
          value={item.endAt ?? ''}
          onChange={(e) => onUpdate({ endAt: e.target.value || undefined })}
          className="px-1.5 py-0.5 rounded bg-slate-950 border border-slate-700/70 text-slate-200 font-mono-num"
        />
      </label>

      <div className="flex flex-wrap items-center gap-1 ml-auto">
        {AD_MODE_ORDER.map((mk) => {
          const selected = Boolean(item.targetModes?.includes(mk));
          const allModes = !item.targetModes || item.targetModes.length === 0;
          return (
            <button
              key={mk}
              type="button"
              onClick={() => {
                const cur = new Set(item.targetModes ?? []);
                if (cur.has(mk)) cur.delete(mk);
                else cur.add(mk);
                const next = Array.from(cur);
                onUpdate({ targetModes: next.length > 0 ? next : undefined });
              }}
              title={allModes ? 'Kosong = tampil di semua mode' : 'Klik untuk filter mode tayang'}
              className={`px-1.5 py-0.5 rounded font-semibold cursor-pointer ${
                selected
                  ? 'bg-amber-500/30 text-amber-200 border border-amber-400/50'
                  : 'bg-slate-950/60 text-slate-500 border border-slate-800 hover:text-slate-300'
              }`}
            >
              {MODE_SHORT_LABEL[mk]}
            </button>
          );
        })}
      </div>
    </div>
  );
}
