import type { WeaponArchetype } from '../weapons.ts';
import type { BattleSettings, BattleZoneDef, HeroSkinPreset } from './types.ts';

export const BATTLE_SHORT_DURATION_PRESETS = [15, 30, 45, 59] as const;
export const BATTLE_LANDSCAPE_DURATION_PRESETS = [60, 180, 300, 600] as const;

export const HERO_SKIN_PRESETS: readonly HeroSkinPreset[] = [
  { id: 'neon', color: '#22d3ee', auraColor: '#06b6d4', trailColor: '#67e8f9' },
  { id: 'gold', color: '#facc15', auraColor: '#f59e0b', trailColor: '#fde047' },
  { id: 'fire', color: '#f97316', auraColor: '#ef4444', trailColor: '#fb923c' },
  { id: 'shadow', color: '#6366f1', auraColor: '#a855f7', trailColor: '#c084fc' },
  { id: 'cyber', color: '#10b981', auraColor: '#34d399', trailColor: '#6ee7b7' },
];

export const BATTLE_FOCUS_MIN_SEC = 5;
export const BATTLE_FOCUS_MAX_SEC = 12;
export const BATTLE_DISCOVER_MIN_SEC = 2;
export const BATTLE_DISCOVER_MAX_SEC = 4;

export const BATTLE_ZONES: readonly BattleZoneDef[] = [
  { id: 'center', label: 'Tengah Map', shortLabel: 'Tengah', nx: 0, nz: 0 },
  { id: 'corner_nw', label: 'Pojok Barat Laut', shortLabel: 'Pojok BL', nx: -0.62, nz: -0.62 },
  { id: 'corner_ne', label: 'Pojok Timur Laut', shortLabel: 'Pojok TL', nx: 0.62, nz: -0.62 },
  { id: 'corner_sw', label: 'Pojok Barat Daya', shortLabel: 'Pojok BD', nx: -0.62, nz: 0.62 },
  { id: 'corner_se', label: 'Pojok Timur Daya', shortLabel: 'Pojok TD', nx: 0.62, nz: 0.62 },
  { id: 'edge_n', label: 'Samping Utara', shortLabel: 'Utara', nx: 0, nz: -0.66 },
  { id: 'edge_s', label: 'Samping Selatan', shortLabel: 'Selatan', nx: 0, nz: 0.66 },
  { id: 'edge_w', label: 'Samping Barat', shortLabel: 'Barat', nx: -0.66, nz: 0 },
  { id: 'edge_e', label: 'Samping Timur', shortLabel: 'Timur', nx: 0.66, nz: 0 },
];

export const DEFAULT_HERO_USERNAME = 'awenkaudico';

export const DEFAULT_BATTLE_SETTINGS: BattleSettings = {
  active: false,
  targetRoblox: true,
  targetCars: true,
  targetMonsters: true,
  targetGanks: true,
  mutualFire: true,
  wideSpread: true,
  sniperMode: false,
  cameraPreset: 'wide',
  arenaZone: 'random',
  rivalCount: 4,
  monsterCount: 2,
  gankCount: 3,
  fireRateMult: 1.0,
  battleMode: 'ffa',
  manualControl: false,
  autoDirector: true,
  waveMode: true,
  waveNumber: 1,
  killCamSlowMo: true,
  spawnCoverProps: true,
  airDrops: true,
  airstrikeMode: true,
  ragdollKo: true,
  openingHook: true,
  heroUsername: DEFAULT_HERO_USERNAME,
  showBattleHud: true,
  bossTelegraphs: true,
  destructibleCover: true,
  comboEvolution: true,
  recordDurationSec: 59,
  recordLoop: false,
  recordFormat: 'mp4',
  recordAspect: '9:16',
  autoDownload: true,
};

export const RIVAL_ROBLOX_WEAPONS: WeaponArchetype[] = [
  'bazoka_blok',
  'twin_plasma',
  'dual_mg',
  'laser_beam',
  'heat_missile',
  'air_rocket',
];

export const RIVAL_ROBLOX_COLORS = [
  '#ef4444',
  '#3b82f6',
  '#a855f7',
  '#f97316',
  '#10b981',
  '#ec4899',
];

export const MONSTER_COLORS = [
  '#7f1d1d',
  '#4c1d95',
  '#14532d',
  '#1f2937',
  '#831843',
];

export const GANK_MOTOR_COLORS = [
  '#f97316',
  '#dc2626',
  '#06b6d4',
  '#eab308',
  '#a855f7',
  '#22c55e',
];

export const BATTLE_HERO_MAX_HP_SCALE = 30;
export const BATTLE_HERO_DAMAGE_MULT = 30;
export const BATTLE_MONSTER_MAX_HP_SCALE = 1.9;
export const BATTLE_BOSS_MAX_HP_SCALE = 7.2;
export const BATTLE_BOSS_SCALE = 1.6;
export const BATTLE_GANK_MAX_HP_SCALE = 1.15;
export const BATTLE_RIVAL_RESPAWN_SEC = 3.8;
export const BATTLE_HERO_RESPAWN_SEC = 1.8;
export const BATTLE_BARREL_BLAST_RADIUS = 13.5;

export const HERO_SHORT_WEAPONS: readonly WeaponArchetype[] = [
  'sniper_rail',
  'bazoka_blok',
  'heat_missile',
  'laser_beam',
  'twin_plasma',
  'dual_mg',
  'air_rocket',
];

export const ALLY_ROBLOX_COLORS = ['#0ea5e9', '#10b981', '#22d3ee', '#34d399'];

export const NINJA_MELEE_REACH = 9.5;
export const NINJA_LEAP_RANGE_MIN = 5.5;
export const NINJA_LEAP_RANGE_MAX = 34.0;
export const NINJA_LEAP_COOLDOWN_SEC = 0.85;
export const NINJA_LEAP_DURATION_SEC = 0.62;
export const NINJA_CLOSE_JUMP_HEIGHT = 3.9;
export const NINJA_FINISHER_HEIGHT = 6.2;
