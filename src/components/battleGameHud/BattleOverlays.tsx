import type { BattleEventBadge, BattleKillFeedEntry, BattleWeaponHudInfo } from '../../sim/battleHud.ts';
import { WeaponSilhouetteIcon } from './WeaponSilhouetteIcon.tsx';

export function KillFeedList({
  feed,
  compact,
}: {
  feed: BattleKillFeedEntry[];
  compact: boolean;
}) {
  if (feed.length === 0) return null;
  return (
    <div
      className={`flex flex-col items-end gap-1 ${compact ? 'max-w-[162px]' : 'max-w-[240px]'}`}
      aria-label="Kill Feed"
    >
      {feed.slice(0, 3).map((item) => {
        const bg = item.isBoss
          ? 'rgba(127, 29, 29, 0.88)'
          : item.heroInvolved === 'killer'
            ? 'rgba(12, 24, 38, 0.90)'
            : item.heroInvolved === 'victim'
              ? 'rgba(90, 18, 28, 0.90)'
              : 'rgba(9, 14, 24, 0.82)';
        const borderColor = item.isBoss
          ? 'rgba(250, 204, 21, 0.85)'
          : item.heroInvolved === 'killer'
            ? 'rgba(56, 189, 248, 0.72)'
            : item.heroInvolved === 'victim'
              ? 'rgba(244, 63, 94, 0.8)'
              : 'rgba(148, 163, 184, 0.35)';
        return (
          <div
            key={item.id}
            className="flex items-center gap-1.5 px-2 py-0.5 text-[9px] font-extrabold tracking-tight border shadow-md whitespace-nowrap"
            style={{
              backgroundColor: bg,
              borderColor,
              clipPath: 'polygon(6px 0, 100% 0, 100% calc(100% - 6px), calc(100% - 6px) 100%, 0 100%, 0 6px)',
            }}
          >
            <span className={item.heroInvolved === 'killer' ? 'text-sky-300' : 'text-slate-200'}>
              {item.killer}
            </span>
            <span className="text-[8px] font-mono-num font-bold text-amber-300">
              [{item.weaponTag}]
            </span>
            <span
              className={
                item.isBoss
                  ? 'text-yellow-300'
                  : item.heroInvolved === 'victim'
                    ? 'text-rose-300'
                    : 'text-rose-200'
              }
            >
              {item.victim}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function WeaponLoadoutCard({
  weapon,
  compact,
}: {
  weapon: BattleWeaponHudInfo;
  compact: boolean;
}) {
  const ready = weapon.cooldownPct >= 99;
  return (
    <div
      className={`border shadow-[0_8px_24px_rgba(0,0,0,0.6)] ${
        compact ? 'w-[148px] px-2 py-1.5' : 'w-[196px] px-2.5 py-2'
      }`}
      style={{
        backgroundColor: 'rgba(8, 13, 22, 0.88)',
        borderColor: ready ? 'rgba(56, 189, 248, 0.65)' : 'rgba(148, 163, 184, 0.35)',
        clipPath: 'polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)',
      }}
      aria-label="Active Weapon"
    >
      <div className="flex items-center justify-between gap-1 leading-none mb-1">
        <span className="text-[8px] font-mono-num font-black tracking-wider text-slate-300">
          {weapon.category}
        </span>
        <span className={`text-[8px] font-mono-num font-black tracking-wider ${ready ? 'text-emerald-300' : 'text-amber-300'}`}>
          {ready ? 'READY' : `${weapon.cooldownPct}%`}
        </span>
      </div>
      <div className="flex items-center justify-between gap-2 mb-1">
        <WeaponSilhouetteIcon shape={weapon.iconShape} color={weapon.color} />
        <div className="text-right min-w-0">
          <div className={`font-black tracking-tight text-white truncate leading-tight ${compact ? 'text-[10px]' : 'text-[12px]'}`}>
            {weapon.name}
          </div>
          <div className="flex items-center justify-end gap-0.5 mt-0.5">
            {[1, 2, 3, 4, 5].map((pip) => (
              <span
                key={pip}
                className="inline-block h-1 w-2 rounded-[1px]"
                style={{
                  backgroundColor: pip <= weapon.damageRating ? weapon.color : 'rgba(71,85,105,0.65)',
                }}
              />
            ))}
          </div>
        </div>
      </div>
      <div className="h-1.5 w-full bg-slate-800/95 overflow-hidden rounded-[2px] mb-1">
        <div
          className="h-full transition-all duration-100"
          style={{
            width: `${weapon.cooldownPct}%`,
            backgroundColor: ready ? '#22d3ee' : weapon.color,
          }}
        />
      </div>
      <div className="flex items-center justify-between text-[8px] font-mono-num font-bold text-slate-300 leading-none">
        <span>ROF x{weapon.fireRateMult.toFixed(1)}</span>
        <span className={weapon.lockedDistM !== null ? 'text-amber-300' : 'text-slate-500'}>
          {weapon.lockedDistM !== null ? `TGT ${weapon.lockedDistM}M` : 'SCANNING'}
        </span>
      </div>
    </div>
  );
}

export function ActiveEventAlert({ badge }: { badge: BattleEventBadge }) {
  return (
    <div
      className="flex items-center gap-1.5 px-2.5 py-1 border text-[9px] font-mono-num font-black tracking-wider shadow-lg whitespace-nowrap"
      style={{
        backgroundColor: 'rgba(8, 13, 22, 0.90)',
        borderColor: badge.color,
        color: '#f8fafc',
        clipPath: 'polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)',
      }}
    >
      <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: badge.color }} />
      <span>{badge.label}</span>
      {badge.distM !== null && <span style={{ color: badge.color }}>{badge.distM}M</span>}
    </div>
  );
}
