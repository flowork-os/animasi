import { Clapperboard, Crosshair, Map, Maximize2, Shuffle, Square } from 'lucide-react';
import {
  computeBattleTotalKills,
  DEFAULT_HERO_USERNAME,
  sanitizeHeroUsername,
  type BattleCameraPreset,
  type BattleHudState,
  type BattleSettings,
} from '../../sim/battle.ts';

export function BattleMiniControls({
  state,
  onStop,
  onUpdateBattle,
  onShuffleZone,
}: {
  state: BattleHudState;
  onStop: () => void;
  onUpdateBattle: (patch: Partial<BattleSettings>) => void;
  onShuffleZone: () => void;
}) {
  if (!state.active) return null;
  const camPreset: BattleCameraPreset = state.cameraPreset ?? 'wide';

  return (
    <div
      className="fixed top-[56px] right-3 z-40 pointer-events-auto flex items-center gap-1 p-1 rounded-lg bg-[#080d16]/88 border border-slate-500/40 shadow-xl"
      aria-label="Battle Controls"
    >
      <button
        type="button"
        aria-label="Wide"
        onClick={() => onUpdateBattle({ cameraPreset: 'wide', sniperMode: false })}
        className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
          camPreset === 'wide' && !state.sniperActive
            ? 'bg-sky-500/35 text-sky-100 border border-sky-400/70'
            : 'text-slate-300 hover:bg-slate-800 border border-transparent'
        }`}
      >
        <Maximize2 className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        aria-label="Map"
        onClick={() => onUpdateBattle({ cameraPreset: 'top', sniperMode: false })}
        className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
          camPreset === 'top'
            ? 'bg-sky-500/35 text-sky-100 border border-sky-400/70'
            : 'text-slate-300 hover:bg-slate-800 border border-transparent'
        }`}
      >
        <Map className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        aria-label="Sniper"
        onClick={() => {
          const next = !state.sniperActive;
          onUpdateBattle({ sniperMode: next, cameraPreset: next ? 'sniper' : 'wide' });
        }}
        className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
          state.sniperActive
            ? 'bg-sky-500 text-slate-950 border border-sky-300'
            : 'text-sky-200 hover:bg-sky-500/20 border border-transparent'
        }`}
      >
        <Crosshair className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        aria-label="AutoCam"
        onClick={() => onUpdateBattle({ autoDirector: !state.autoDirector })}
        className={`p-1.5 rounded-lg cursor-pointer transition-colors ${
          state.autoDirector
            ? 'bg-violet-500 text-white border border-violet-300'
            : 'text-violet-200 hover:bg-violet-500/20 border border-transparent'
        }`}
      >
        <Clapperboard className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        aria-label="Shuffle"
        onClick={onShuffleZone}
        className="p-1.5 rounded-lg text-emerald-200 hover:bg-emerald-500/25 border border-transparent cursor-pointer transition-colors"
      >
        <Shuffle className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        aria-label="Stop"
        onClick={onStop}
        className="p-1.5 rounded-lg bg-red-500/85 hover:bg-red-500 text-white cursor-pointer transition-colors"
      >
        <Square className="w-3.5 h-3.5 fill-current" />
      </button>
    </div>
  );
}

export function SniperScopeOverlay({ state }: { state: BattleHudState }) {
  if (!state.active || !state.sniperActive || state.cameraPreset !== 'sniper') return null;
  const locked = Boolean(state.activeTargetName);

  return (
    <div className="fixed inset-0 z-30 pointer-events-none flex items-center justify-center" aria-label="Sniper">
      <div className="relative w-64 h-64 flex items-center justify-center">
        <div
          className={`absolute inset-0 rounded-full border transition-colors ${
            locked
              ? 'border-sky-300/75 shadow-[0_0_24px_rgba(56,189,248,0.28)]'
              : 'border-sky-400/45 shadow-[0_0_16px_rgba(56,189,248,0.12)]'
          }`}
        />
        <div className={`absolute w-16 h-16 rounded-full border ${locked ? 'border-rose-400/80' : 'border-sky-300/55'}`} />
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[108px] h-[1.5px] bg-sky-300/80" />
        <div className="absolute right-0 top-1/2 -translate-y-1/2 w-[108px] h-[1.5px] bg-sky-300/80" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 h-[108px] w-[1.5px] bg-sky-300/80" />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[108px] w-[1.5px] bg-sky-300/80" />
        <div
          className={`w-2 h-2 rounded-full ${
            locked
              ? 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.98)]'
              : 'bg-sky-300/85 shadow-[0_0_6px_rgba(56,189,248,0.85)]'
          }`}
        />
        <div className="absolute -top-3 -left-3 w-5 h-5 border-t-2 border-l-2 border-sky-300/75" />
        <div className="absolute -top-3 -right-3 w-5 h-5 border-t-2 border-r-2 border-sky-300/75" />
        <div className="absolute -bottom-3 -left-3 w-5 h-5 border-b-2 border-l-2 border-sky-300/75" />
        <div className="absolute -bottom-3 -right-3 w-5 h-5 border-b-2 border-r-2 border-sky-300/75" />
      </div>
    </div>
  );
}

export function HitMarkerOverlay({ hit }: { hit: { kind: 'hit' | 'kill'; seq: number } | null }) {
  if (!hit) return null;
  const isKill = hit.kind === 'kill';
  const stroke = isKill ? '#fb7185' : '#fef08a';
  const glow = isKill ? 'drop-shadow(0 0 8px rgba(244,63,94,0.95))' : 'drop-shadow(0 0 5px rgba(250,204,21,0.85))';
  return (
    <div key={hit.seq} className="fixed inset-0 z-35 pointer-events-none flex items-center justify-center" aria-hidden="true">
      <svg width={isKill ? 64 : 44} height={isKill ? 64 : 44} viewBox="0 0 64 64" style={{ filter: glow }}>
        <line x1="12" y1="12" x2="24" y2="24" stroke={stroke} strokeWidth={isKill ? 4.5 : 3.2} strokeLinecap="round" />
        <line x1="52" y1="12" x2="40" y2="24" stroke={stroke} strokeWidth={isKill ? 4.5 : 3.2} strokeLinecap="round" />
        <line x1="12" y1="52" x2="24" y2="40" stroke={stroke} strokeWidth={isKill ? 4.5 : 3.2} strokeLinecap="round" />
        <line x1="52" y1="52" x2="40" y2="40" stroke={stroke} strokeWidth={isKill ? 4.5 : 3.2} strokeLinecap="round" />
        {isKill && <circle cx="32" cy="32" r="24" fill="none" stroke="#f43f5e" strokeWidth="2" strokeOpacity="0.65" />}
      </svg>
    </div>
  );
}

export function BattleTopHud({
  state,
  recordAspect,
  isRecording,
}: {
  state: BattleHudState;
  recordAspect: '16:9' | '9:16';
  isRecording: boolean;
}) {
  if (!state.active || state.showBattleHud === false) return null;
  const hp = Math.max(0, Math.min(100, Math.round(state.heroHpPct)));
  const hpBarClass = hp > 55 ? 'bg-emerald-500' : hp > 25 ? 'bg-amber-400' : 'bg-rose-500';
  const totalKills = state.totalKills ?? computeBattleTotalKills(state);
  const enemiesLeft =
    Math.max(0, state.rivalAliveCount) +
    Math.max(0, state.monsterAliveCount) +
    Math.max(0, state.gankAliveCount);
  const cleanUser = sanitizeHeroUsername(state.heroUsername);
  const displayUser = (cleanUser || DEFAULT_HERO_USERNAME).toUpperCase();
  const modeTag =
    state.battleMode === 'chase'
      ? 'CHASE'
      : state.battleMode === 'boss'
        ? 'BOSS'
        : state.battleMode === 'derby'
          ? 'DERBY'
          : state.battleMode === 'koth'
            ? 'ZONE'
            : `W${Math.max(1, state.waveNumber ?? 1)}`;
  const topClass = isRecording ? 'top-4' : recordAspect === '9:16' ? 'top-[58px]' : 'top-[56px]';

  return (
    <div
      className={`fixed left-1/2 -translate-x-1/2 z-30 pointer-events-none px-3 py-1.5 rounded-xl bg-[#090e18]/85 border backdrop-blur-sm shadow-xl ${topClass} ${
        recordAspect === '9:16' ? 'w-[min(86vw,340px)]' : 'w-[min(92vw,390px)]'
      } ${hp <= 25 ? 'border-rose-500/85' : 'border-slate-400/35'}`}
      aria-label="Battle Status HUD"
    >
      <div className="flex items-center justify-between gap-2 text-[10px] font-black tracking-wide leading-none mb-1.5">
        <span className="text-sky-300 truncate max-w-[46%]">@{displayUser}</span>
        <span className="flex items-center gap-1.5 text-amber-200 font-mono-num shrink-0">
          <span>KO {totalKills}</span>
          <span className="text-slate-500">•</span>
          <span>{enemiesLeft} LEFT</span>
          <span className="text-slate-500">•</span>
          <span className="px-1 py-0.5 rounded bg-slate-800/90 text-[9px] text-rose-200 border border-slate-600/50">
            {modeTag}
          </span>
        </span>
      </div>
      <div className="relative h-2.5 w-full rounded-full bg-slate-800/95 overflow-hidden border border-slate-700/60">
        <div className={`h-full rounded-full transition-all duration-150 ${hpBarClass}`} style={{ width: `${hp}%` }} />
        <span className="absolute inset-0 flex items-center justify-center text-[8px] font-black font-mono-num text-white drop-shadow">
          {hp}%
        </span>
      </div>
    </div>
  );
}
