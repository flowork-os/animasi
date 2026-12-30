import { Film, Monitor, Music2, Repeat, Smartphone, Square, Zap } from 'lucide-react';
import {
  clampRecordDurationSec,
  formatBattleDurationChip,
  getBattleDurationPresets,
  type BattleRecordAspect,
  type BattleSettings,
} from '../../sim/battle.ts';
import type { RecordResolution } from '../../sim/types.ts';

export function BattleRecordControls({
  battle,
  onUpdate,
  onOneClickShort,
  onStartBatchShorts,
  onStopBatchShorts,
  batchStatus,
  recordResolution = '1080p',
  onChangeRecordResolution,
  recordAspect,
  onChangeRecordAspect,
  onOpenAudioPanel,
}: {
  battle: BattleSettings;
  onUpdate: (patch: Partial<BattleSettings>) => void;
  onOneClickShort?: () => void;
  onStartBatchShorts?: () => void;
  onStopBatchShorts?: () => void;
  batchStatus?: { running: boolean; index: number; total: number };
  recordResolution?: RecordResolution;
  onChangeRecordResolution?: (res: RecordResolution) => void;
  recordAspect?: BattleRecordAspect;
  onChangeRecordAspect?: (aspect: BattleRecordAspect) => void;
  onOpenAudioPanel?: () => void;
}) {
  const activeAspect: BattleRecordAspect = recordAspect ?? battle.recordAspect ?? '9:16';
  const isLandscape = activeAspect === '16:9';
  const durPresets = getBattleDurationPresets(activeAspect);
  const curDur = clampRecordDurationSec(battle.recordDurationSec, activeAspect);
  const curDurChip = formatBattleDurationChip(curDur);

  return (
    <div className="space-y-1.5 pt-2 border-t border-slate-700/50">
      <div className="text-[10px] font-bold uppercase tracking-wider text-violet-300">
        Rekam Otomatis &amp; Batch
      </div>

      <div className="grid grid-cols-2 gap-1">
        {([
          { id: '9:16' as const, label: '9:16 Short', title: 'Mode vertikal untuk YouTube Shorts, Reels & TikTok (maks 3 menit)' },
          { id: '16:9' as const, label: '16:9 Landscape', title: 'Mode layar lebar (Landscape) untuk Video Panjang YouTube (hingga 30 menit)' },
        ]).map((opt) => (
          <button
            key={opt.id} type="button" aria-pressed={activeAspect === opt.id} title={opt.title}
            onClick={() => {
              const rawCur = Number(battle.recordDurationSec);
              const nextDur = opt.id === '16:9'
                ? (Number.isFinite(rawCur) && rawCur >= 60 ? clampRecordDurationSec(rawCur, '16:9') : 300)
                : (Number.isFinite(rawCur) && rawCur <= 180 ? clampRecordDurationSec(rawCur, '9:16') : 59);
              onUpdate({ recordAspect: opt.id, recordDurationSec: nextDur });
              onChangeRecordAspect?.(opt.id);
            }}
            className={`flex items-center justify-center gap-1 py-1 rounded text-[9px] font-black border cursor-pointer transition-colors ${
              activeAspect === opt.id
                ? (opt.id === '16:9' ? 'bg-sky-500 text-slate-950 border-sky-300 shadow-sm' : 'bg-rose-500 text-white border-rose-300 shadow-sm')
                : 'bg-slate-900/85 text-slate-300 border-slate-700/60 hover:bg-slate-800'
            }`}
          >
            {opt.id === '16:9' ? <Monitor className="w-2.5 h-2.5 shrink-0" /> : <Smartphone className="w-2.5 h-2.5 shrink-0" />}
            <span>{opt.label}</span>
          </button>
        ))}
      </div>

      {onChangeRecordResolution && (
        <div className="grid grid-cols-3 gap-1">
          {(['1080p', '2k', '4k'] as const).map((res) => (
            <button
              key={res} type="button" onClick={() => onChangeRecordResolution(res)} aria-pressed={recordResolution === res}
              title={`Resolusi otomatis saat klik Rec & Batch (${res.toUpperCase()})`}
              className={`py-0.5 rounded text-[9px] font-black uppercase tracking-wide border cursor-pointer transition-colors ${
                recordResolution === res ? 'bg-amber-400 text-slate-950 border-amber-300' : 'bg-slate-900/85 text-slate-300 border-slate-700/60 hover:bg-slate-800'
              }`}
            >
              {res === '1080p' ? '1080p' : res.toUpperCase()}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center gap-1">
        <div className="grid grid-cols-2 gap-0.5 flex-1">
          {(['mp4', 'webm'] as const).map((fmt) => {
            const activeFmt = battle.recordFormat ?? 'mp4';
            return (
              <button
                key={fmt} type="button" onClick={() => onUpdate({ recordFormat: fmt })} aria-pressed={activeFmt === fmt}
                title={fmt === 'mp4' ? 'Format MP4 (siap edit di Canva & CapCut)' : 'Format WebM (ukuran lebih ringan)'}
                className={`py-0.5 rounded text-[8.5px] font-black uppercase border cursor-pointer transition-colors ${
                  activeFmt === fmt ? 'bg-sky-400 text-slate-950 border-sky-300' : 'bg-slate-900/85 text-slate-300 border-slate-700/60 hover:bg-slate-800'
                }`}
              >
                {fmt.toUpperCase()}
              </button>
            );
          })}
        </div>
        <label className="shrink-0 flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900/85 border border-emerald-500/40 text-[8.5px] font-bold text-emerald-200 cursor-pointer" title="Otomatis langsung unduh file video begitu durasi selesai">
          <input type="checkbox" checked={battle.autoDownload !== false} onChange={(e) => onUpdate({ autoDownload: e.target.checked })} className="accent-emerald-400 w-2.5 h-2.5 cursor-pointer" />
          <span>Auto Unduh</span>
        </label>
      </div>

      <div className="space-y-1">
        <div className="flex items-center gap-1">
          <div className="grid grid-cols-4 gap-0.5 flex-1">
            {durPresets.map((sec) => (
              <button
                key={sec} type="button" onClick={() => onUpdate({ recordDurationSec: sec })} aria-pressed={curDur === sec}
                title={isLandscape ? `Durasi video panjang 16:9: ${Math.round(sec / 60)} menit (${sec} dtk)` : `Durasi tiap video Short: ${sec} detik`}
                className={`py-0.5 rounded text-[8.5px] font-black font-mono-num border cursor-pointer transition-colors ${
                  curDur === sec
                    ? (isLandscape ? 'bg-sky-400 text-slate-950 border-sky-200' : 'bg-emerald-500 text-slate-950 border-emerald-300')
                    : 'bg-slate-900/85 text-slate-300 border-slate-700/60 hover:bg-slate-800'
                }`}
              >
                {formatBattleDurationChip(sec)}
              </button>
            ))}
          </div>
          <input
            type="number" min={5} max={isLandscape ? 1800 : 180} step={isLandscape ? 15 : 1} aria-label="Durasi Rekam (detik)"
            value={curDur} onChange={(e) => onUpdate({ recordDurationSec: clampRecordDurationSec(Number(e.target.value), activeAspect) })}
            className="w-12 px-1 py-0.5 rounded bg-slate-900/90 border border-emerald-500/40 text-[9px] font-mono-num font-bold text-emerald-200 text-center focus:outline-none focus:border-emerald-400 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
          />
        </div>
        <label
          className={`flex items-center justify-between px-2 py-1 rounded border text-[9px] font-bold cursor-pointer transition-colors ${
            battle.recordLoop ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-100' : 'bg-slate-900/80 border-slate-700/60 text-slate-300 hover:border-emerald-500/40'
          }`}
          title={`Loop otomatis: setiap ${curDurChip} simpan 1 video ${activeAspect} lalu langsung rekam video baru dengan zona, skin, mode & cuaca beda`}
        >
          <span className="flex items-center gap-1"><Repeat className="w-2.5 h-2.5" /><span>Loop Tiap {curDurChip}</span></span>
          <input type="checkbox" checked={Boolean(battle.recordLoop)} onChange={(e) => onUpdate({ recordLoop: e.target.checked })} className="accent-emerald-400 w-3 h-3 cursor-pointer" />
        </label>
      </div>

      {(onOneClickShort || onStartBatchShorts) && (
        <div className="grid grid-cols-2 gap-1">
          {onOneClickShort && (
            <button
              type="button" onClick={onOneClickShort}
              className={`flex items-center justify-center gap-1 py-1.5 rounded text-[9.5px] font-black uppercase tracking-wide cursor-pointer shadow-sm transition-all ${
                isLandscape ? 'bg-gradient-to-r from-sky-400 to-cyan-400 hover:from-sky-300 hover:to-cyan-300 text-slate-950' : 'bg-gradient-to-r from-amber-500 to-rose-500 hover:from-amber-400 hover:to-rose-400 text-slate-950'
              }`}
            >
              {battle.recordLoop ? <Repeat className="w-3 h-3 shrink-0" /> : <Zap className="w-3 h-3 fill-current shrink-0" />}
              <span>{battle.recordLoop ? `Loop ${isLandscape ? 'YT ' : ''}${curDurChip}` : `Rec ${isLandscape ? 'YT ' : ''}${curDurChip}`}</span>
            </button>
          )}
          {(onStartBatchShorts || onStopBatchShorts) && (
            <button
              type="button" onClick={batchStatus?.running ? onStopBatchShorts : onStartBatchShorts}
              className={`flex items-center justify-center gap-1 py-1.5 rounded text-[9.5px] font-black uppercase tracking-wide cursor-pointer shadow-sm transition-all ${
                batchStatus?.running ? 'bg-red-600 hover:bg-red-500 text-white animate-pulse' : 'bg-gradient-to-r from-violet-500 to-fuchsia-500 hover:from-violet-400 hover:to-fuchsia-400 text-white'
              }`}
            >
              {batchStatus?.running ? (<><Square className="w-2.5 h-2.5 fill-current shrink-0" /><span>Stop ({batchStatus.index}/{batchStatus.total})</span></>) : (<><Film className="w-3 h-3 shrink-0" /><span>{isLandscape ? 'Batch 5× YT' : 'Batch 5× Short'}</span></>)}
            </button>
          )}
        </div>
      )}

      {onOpenAudioPanel && (
        <button type="button" onClick={onOpenAudioPanel} className="w-full flex items-center justify-center gap-1.5 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 text-amber-200 text-[9px] font-bold cursor-pointer transition-colors">
          <Music2 className="w-3 h-3 shrink-0" /><span>Musik &amp; Mixer %</span>
        </button>
      )}
    </div>
  );
}
