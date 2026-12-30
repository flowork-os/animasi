import {
  computeBattleTotalKills,
  DEFAULT_HERO_USERNAME,
  sanitizeHeroUsername,
  type BattleHudState,
} from '../sim/battle.ts';
import { TacticalRadar } from './battleGameHud/TacticalRadar.tsx';
import {
  ActiveEventAlert,
  KillFeedList,
  WeaponLoadoutCard,
} from './battleGameHud/BattleOverlays.tsx';

export function BattleGameHud({
  state,
  recordAspect,
  isRecording,
  hideChromeForLive,
}: {
  state: BattleHudState;
  recordAspect: '16:9' | '9:16';
  isRecording: boolean;
  hideChromeForLive?: boolean;
}) {
  if (!state.active || state.showBattleHud === false) return null;

  const isPortrait = recordAspect === '9:16';
  const hp = Math.max(0, Math.min(100, Math.round(state.heroHpPct)));
  const ghostHp = Math.max(hp, Math.min(100, Math.round(state.heroGhostHpPct ?? hp)));
  const hpBarColor = hp > 55 ? '#10b981' : hp > 25 ? '#f59e0b' : '#ef4444';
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
  const compassDeg = state.compassDeg ?? 0;
  const compassLabel = state.compassLabel ?? 'N';
  const blips = state.minimapBlips ?? [];
  const killFeed = state.killFeed ?? [];
  const zoneCode = state.zoneCode ?? 'ARENA';
  const sweepDeg = state.radarSweepDeg ?? 0;
  const showStudioOffset = !isRecording && !hideChromeForLive;

  const innerHud = (
    <div className="relative w-full h-full pointer-events-none" aria-label="Battle Game HUD">
      {hp <= 30 && (
        <div
          className="absolute inset-0 pointer-events-none transition-opacity duration-200"
          style={{
            boxShadow: `inset 0 0 ${isPortrait ? 84 : 110}px rgba(239,68,68,${hp <= 15 ? 0.55 : 0.34})`,
          }}
          aria-hidden="true"
        />
      )}

      <div
        className={`absolute left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 ${
          isPortrait ? 'w-[92%]' : 'w-[min(48vw,430px)]'
        } ${showStudioOffset ? 'top-[56px]' : 'top-3'}`}
      >
        <div
          className="w-full px-3 py-1.5 border shadow-[0_8px_24px_rgba(0,0,0,0.62)]"
          style={{
            backgroundColor: 'rgba(8, 13, 22, 0.88)',
            borderColor: hp <= 25 ? 'rgba(244, 63, 94, 0.92)' : 'rgba(148, 163, 184, 0.42)',
            clipPath: 'polygon(10px 0, calc(100% - 10px) 0, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0 calc(100% - 10px), 0 10px)',
          }}
        >
          <div className="flex items-center justify-between gap-2 leading-none mb-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="px-1.5 py-0.5 text-[8px] font-mono-num font-black tracking-wider text-rose-100 border"
                style={{
                  backgroundColor:
                    state.battleMode === 'boss'
                      ? 'rgba(190, 18, 60, 0.85)'
                      : state.battleMode === 'chase'
                        ? 'rgba(180, 83, 9, 0.85)'
                        : state.battleMode === 'derby'
                          ? 'rgba(162, 28, 175, 0.85)'
                          : state.battleMode === 'koth'
                            ? 'rgba(5, 150, 105, 0.85)'
                            : 'rgba(30, 41, 59, 0.92)',
                  borderColor: 'rgba(255,255,255,0.22)',
                }}
              >
                {modeTag}
              </span>
              <span className="text-[11px] font-black tracking-wide text-sky-300 truncate">
                @{displayUser}
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono-num text-[10px] font-black shrink-0">
              <span className="text-amber-300">
                <span className="text-[8px] text-slate-400 mr-0.5">KO</span>
                {totalKills}
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-rose-200">
                <span className="text-[8px] text-slate-400 mr-0.5">ALIVE</span>
                {enemiesLeft}
              </span>
            </div>
          </div>

          <div className="relative h-2.5 w-full bg-slate-900/95 overflow-hidden border border-slate-700/75 rounded-[2px]">
            {ghostHp > hp && (
              <div
                className="absolute inset-y-0 left-0 bg-orange-300/75 transition-all duration-300"
                style={{ width: `${ghostHp}%` }}
              />
            )}
            <div
              className="absolute inset-y-0 left-0 transition-all duration-100"
              style={{ width: `${hp}%`, backgroundColor: hpBarColor }}
            />
            <span className="relative z-10 flex items-center justify-between px-1.5 h-full text-[8px] font-mono-num font-black text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)]">
              <span>HP</span>
              <span>{hp}%</span>
            </span>
          </div>
        </div>

        <div
          className="px-2.5 py-0.5 text-[8px] font-mono-num font-black tracking-[0.18em] text-sky-200 border border-slate-500/35"
          style={{
            backgroundColor: 'rgba(8, 13, 22, 0.78)',
            clipPath: 'polygon(6px 0, calc(100% - 6px) 0, 100% 100%, 0 100%)',
          }}
        >
          <span>W</span>
          <span className="text-slate-600 mx-1.5">·</span>
          <span className="text-amber-300">
            {compassLabel} {String(compassDeg).padStart(3, '0')}°
          </span>
          <span className="text-slate-600 mx-1.5">·</span>
          <span>E</span>
        </div>

        {((state.score ?? 0) > 0 || (state.weaponLevel ?? 1) > 1 || (state.comboCount ?? 0) > 1) && (
          <div
            className="flex items-center gap-1.5 px-2.5 py-0.5 rounded border border-emerald-400/50 text-[8.5px] font-mono-num font-black shadow-md"
            style={{ backgroundColor: 'rgba(8, 13, 22, 0.90)' }}
          >
            <span className="text-emerald-300">
              LV.{state.weaponLevel ?? 1} {state.weaponTierLabel ?? 'ROOKIE'}
            </span>
            <span className="text-slate-600">|</span>
            <span className="text-amber-300">{(state.score ?? 0).toLocaleString()} PTS</span>
            {(state.scoreMult ?? 1) > 1 && (
              <span className="px-1 rounded bg-amber-500/25 border border-amber-400/50 text-amber-200">
                {state.scoreMult}×
              </span>
            )}
          </div>
        )}
        {state.battleMode === 'koth' && (
          <div
            className="w-[178px] rounded border border-emerald-400/60 px-2.5 py-1 shadow-md"
            style={{ backgroundColor: 'rgba(8, 13, 22, 0.90)' }}
          >
            <div className="flex items-center justify-between text-[8.5px] font-mono-num font-black text-emerald-200 mb-0.5">
              <span>{state.kothStatus === 'contested' ? 'CONTESTED' : state.kothStatus === 'capturing' ? 'CAPTURING' : 'ZONE'}</span>
              <span>{state.kothProgressPct ?? 0}%</span>
            </div>
            <div className="h-1.5 w-full rounded bg-slate-800 overflow-hidden">
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${Math.max(0, Math.min(100, state.kothProgressPct ?? 0))}%`,
                  backgroundColor: state.kothStatus === 'contested' ? '#f59e0b' : '#10b981',
                }}
              />
            </div>
          </div>
        )}
        {state.battleMode === 'derby' && state.derbyRingRadius !== undefined && (
          <div
            className="px-2.5 py-0.5 rounded border border-fuchsia-400/65 text-[8.5px] font-mono-num font-black text-fuchsia-200 shadow-md"
            style={{ backgroundColor: 'rgba(46, 16, 101, 0.90)' }}
          >
            RING {state.derbyRingRadius}M
          </div>
        )}
        {state.telegraphWarning && (
          <div
            className="px-2.5 py-0.5 rounded border border-rose-400/80 text-[8.5px] font-mono-num font-black tracking-wider text-rose-100 animate-pulse shadow-md"
            style={{ backgroundColor: 'rgba(136, 19, 55, 0.92)' }}
          >
            BOSS ATTACK!
          </div>
        )}
      </div>

      <div
        className={`absolute ${
          isPortrait ? 'bottom-3 left-3' : showStudioOffset ? 'top-[56px] left-3' : 'top-3 left-3'
        }`}
      >
        <TacticalRadar blips={blips} sweepDeg={sweepDeg} zoneCode={zoneCode} compact={isPortrait} />
      </div>

      {!isPortrait && (
        <div className={`absolute ${showStudioOffset ? 'top-[102px] right-3' : 'top-3 right-3'}`}>
          <KillFeedList feed={killFeed} compact={false} />
        </div>
      )}

      {state.streakLabel && (
        <div className={`absolute left-1/2 -translate-x-1/2 ${isPortrait ? 'top-[25%]' : 'top-[22%]'}`}>
          <div
            className="px-4 py-1 text-center border-2 border-yellow-300 shadow-[0_8px_28px_rgba(245,158,11,0.55)]"
            style={{
              backgroundColor: 'rgba(124, 29, 29, 0.90)',
              clipPath: 'polygon(12px 0, 100% 0, calc(100% - 12px) 100%, 0 100%)',
            }}
          >
            <div className="text-[14px] font-black tracking-[0.14em] text-yellow-200 leading-tight whitespace-nowrap drop-shadow">
              {state.streakLabel}
            </div>
          </div>
        </div>
      )}

      <div className={`absolute right-3 flex flex-col items-end gap-1.5 ${isPortrait ? 'bottom-3' : 'bottom-4'}`}>
        {isPortrait && <KillFeedList feed={killFeed} compact={true} />}
        {state.activeEventBadge && <ActiveEventAlert badge={state.activeEventBadge} />}
        {state.weaponHud && <WeaponLoadoutCard weapon={state.weaponHud} compact={isPortrait} />}
      </div>
    </div>
  );

  if (isPortrait) {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center pointer-events-none">
        <div className="relative h-full aspect-[9/16]">{innerHud}</div>
      </div>
    );
  }

  return <div className="fixed inset-0 z-30 pointer-events-none">{innerHud}</div>;
}
