import type { WeaponArchetype } from '../weapons.ts';

export type BattleBlipKind =
  | 'hero'
  | 'rival'
  | 'monster'
  | 'gank'
  | 'boss'
  | 'airdrop'
  | 'meteor'
  | 'zone';

export interface BattleMinimapBlip {
  id: string;
  kind: BattleBlipKind;
  nx: number;
  ny: number;
  yawRad?: number;
  clamped?: boolean;
  color?: string;
}

export interface BattleKillFeedEntry {
  id: string;
  killer: string;
  victim: string;
  weaponTag: string;
  heroInvolved: 'killer' | 'victim' | 'none';
  isBoss?: boolean;
  createdAt: number;
}

export type WeaponIconShape =
  | 'bazooka'
  | 'sniper'
  | 'mg'
  | 'missile'
  | 'plasma'
  | 'laser'
  | 'pulse'
  | 'cannon'
  | 'flame'
  | 'smg';

export interface BattleWeaponHudInfo {
  weaponId: WeaponArchetype | string;
  name: string;
  category: 'BLAST' | 'RAIL' | 'RAPID' | 'MISSILE' | 'BEAM' | 'PULSE' | 'HEAVY' | 'FLAME';
  color: string;
  iconShape: WeaponIconShape;
  cooldownPct: number;
  cooldownSec: number;
  damageRating: number;
  fireRateMult: number;
  lockedDistM: number | null;
}

export interface BattleEventBadge {
  kind: 'AIRDROP' | 'METEOR' | 'ZONE' | 'BOSS_ATK';
  label: string;
  distM: number | null;
  color: string;
}

export interface BattleStreakState {
  count: number;
  label: string | null;
  lastKoAt: number;
}

export interface CompassHeading {
  deg: number;
  cardinal: 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';
}

export interface BattleGameHudLayout {
  scale: number;
  padX: number;
  topBarW: number;
  topBarH: number;
  topBarX: number;
  topBarY: number;
  compassY: number;
  radarSize: number;
  radarX: number;
  radarY: number;
  killFeedX: number;
  killFeedY: number;
  killFeedW: number;
  weaponW: number;
  weaponH: number;
  weaponX: number;
  weaponY: number;
  streakCenterY: number;
  eventBadgeY: number;
}
