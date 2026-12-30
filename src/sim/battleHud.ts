/**
 * Thin re-export barrel for `battleHud` nano-modules (doc/goldenrules.md Bagian 0).
 */
export type {
  BattleBlipKind,
  BattleEventBadge,
  BattleGameHudLayout,
  BattleKillFeedEntry,
  BattleMinimapBlip,
  BattleStreakState,
  BattleWeaponHudInfo,
  CompassHeading,
  WeaponIconShape,
} from './battleHud/types.ts';

export {
  formatWeaponCooldownPct,
  getEnglishWeaponHudInfo,
} from './battleHud/weapons.ts';

export {
  computeBattleGameHudLayout,
  computeCompassHeading,
  formatCallsign,
  getStreakLabel,
  projectMinimapBlip,
  pruneKillFeed,
  pushKillFeedEntry,
  updateBattleStreak,
} from './battleHud/mathAndLayout.ts';
