import { MapPin, Shuffle, Video } from 'lucide-react';
import { BATTLE_ZONES, type BattleSettings, type BattleZoneId } from '../../sim/battle.ts';
import { AUTO_VIEW_OPTIONS, type AutoViewMode } from './modeConfig.ts';

interface AutoViewStripProps {
  autoView: AutoViewMode;
  battle?: BattleSettings;
  onChangeAutoView: (view: AutoViewMode) => void;
  onBattleUpdate?: (patch: Partial<BattleSettings>) => void;
  onShuffleZone?: (zoneOverride?: BattleZoneId) => void;
}

export function AutoViewStrip({
  autoView,
  battle,
  onChangeAutoView,
  onBattleUpdate,
  onShuffleZone,
}: AutoViewStripProps) {
  return (
    <div className="space-y-1.5 rounded-lg bg-slate-950/65 border border-sky-500/30 p-1.5">
      <div className="flex items-center justify-between text-[9px] font-bold uppercase tracking-wider text-sky-300 px-0.5">
        <span className="flex items-center gap-1">
          <Video className="w-3 h-3" />
          <span>Mode View</span>
        </span>
        <span className="text-slate-300">
          {AUTO_VIEW_OPTIONS.find((v) => v.id === autoView)?.label ?? 'Ikuti'}
        </span>
      </div>
      <div role="group" aria-label="Mode View Automatic" className="grid grid-cols-4 gap-1">
        {AUTO_VIEW_OPTIONS.map((opt) => {
          const selected = autoView === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              aria-pressed={selected}
              title={opt.title}
              onClick={() => onChangeAutoView(opt.id)}
              className={`py-1 rounded text-[9.5px] font-bold border cursor-pointer transition-colors ${
                selected
                  ? opt.id === 'zone'
                    ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                    : 'bg-sky-500 text-slate-950 border-sky-300'
                  : 'bg-slate-900/85 text-slate-300 border-slate-700/60 hover:bg-slate-800 hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {autoView === 'zone' && battle && onBattleUpdate && (
        <div className="flex items-center gap-1 pt-0.5">
          <div className="relative flex-1 min-w-0">
            <MapPin className="w-2.5 h-2.5 text-emerald-300 absolute left-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label="Zona Arena Automatic"
              value={battle.arenaZone ?? 'random'}
              onChange={(e) => {
                const nextZone = e.target.value as BattleZoneId;
                onBattleUpdate({ arenaZone: nextZone });
                if (battle.active && onShuffleZone) onShuffleZone(nextZone);
              }}
              className="w-full pl-5 pr-1.5 py-1 rounded bg-slate-900/90 border border-emerald-500/40 text-[9.5px] font-bold text-emerald-100 focus:outline-none focus:border-emerald-400 cursor-pointer"
            >
              <option value="random">Acak Zona (Anti-Duplikat YT)</option>
              {BATTLE_ZONES.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.label}
                </option>
              ))}
            </select>
          </div>
          {onShuffleZone && (
            <button
              type="button"
              title="Pindah ke pojok / samping / tengah map lain"
              onClick={() => onShuffleZone('random')}
              className="shrink-0 flex items-center gap-1 px-1.5 py-1 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/50 text-[9px] font-bold text-emerald-100 cursor-pointer"
            >
              <Shuffle className="w-2.5 h-2.5" />
              <span>Acak</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
