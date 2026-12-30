import type { TimeOfDay } from '../types.ts';
import type { WeaponArchetype } from '../weapons.ts';
import type { SceneThemeEffect } from '../studioPro.ts';
import type {
  BattleEventBadge,
  BattleKillFeedEntry,
  BattleMinimapBlip,
  BattleWeaponHudInfo,
} from '../battleHud.ts';

export type BattleCameraPreset = 'wide' | 'top' | 'follow' | 'sniper';
export type BattleDirectorAngle = 'wide' | 'follow' | 'sniper' | 'closeup';
export type BattleDirectorPhase = 'focus' | 'discover';
export type BattleMode = 'ffa' | 'team' | 'boss' | 'chase' | 'derby' | 'koth';
export type BattleRecordAspect = '9:16' | '16:9';
export type HeroSkinId = 'neon' | 'gold' | 'fire' | 'shadow' | 'cyber';

export interface HeroSkinPreset {
  id: HeroSkinId;
  color: string;
  auraColor: string;
  trailColor: string;
}

export interface BattleDirectorState {
  phase: BattleDirectorPhase;
  angle: BattleDirectorAngle;
  phaseEndsAt: number;
  lastCutAt: number;
  durationSec: number;
  orbitDir: 1 | -1;
}

export type ConcreteBattleZoneId =
  | 'center'
  | 'corner_nw'
  | 'corner_ne'
  | 'corner_sw'
  | 'corner_se'
  | 'edge_n'
  | 'edge_s'
  | 'edge_w'
  | 'edge_e';

export type BattleZoneId = 'random' | ConcreteBattleZoneId;

export interface BattleZoneDef {
  id: ConcreteBattleZoneId;
  label: string;
  shortLabel: string;
  /** Normalized map position (-1..1 across arenaLimit) */
  nx: number;
  nz: number;
}

export interface BattleSettings {
  active: boolean;
  targetRoblox: boolean;
  targetCars: boolean;
  targetMonsters: boolean;
  targetGanks: boolean;
  mutualFire: boolean; // saling tembak
  wideSpread: boolean; // menyebar di seluruh luas map
  sniperMode: boolean; // mode sniper jarak jauh
  cameraPreset: BattleCameraPreset;
  arenaZone: BattleZoneId; // pilih pojok/samping/tengah atau acak biar konten YT tidak duplikat
  activeZoneId?: ConcreteBattleZoneId;
  activeZoneLabel?: string;
  zoneVersion?: number;
  rivalCount: number;
  monsterCount: number;
  gankCount: number;
  fireRateMult: number;
  battleMode?: BattleMode;
  manualControl?: boolean;
  autoDirector?: boolean;
  waveMode?: boolean;
  waveNumber?: number;
  killCamSlowMo?: boolean;
  spawnCoverProps?: boolean;
  airDrops?: boolean;
  airstrikeMode?: boolean;
  ragdollKo?: boolean;
  openingHook?: boolean;
  heroSkin?: HeroSkinId;
  heroUsername?: string;
  showBattleHud?: boolean;
  bossTelegraphs?: boolean;
  destructibleCover?: boolean;
  comboEvolution?: boolean;
  recordDurationSec?: number;
  recordLoop?: boolean;
  recordFormat?: 'mp4' | 'webm';
  recordAspect?: BattleRecordAspect;
  autoDownload?: boolean;
}

export interface BattleHudState {
  active: boolean;
  heroName: string;
  heroHpPct: number;
  heroKos: number;
  monsterKos: number;
  gankKos: number;
  carKos: number;
  deaths: number;
  rivalAliveCount: number;
  monsterAliveCount: number;
  gankAliveCount: number;
  activeTargetName: string | null;
  lastEvent: string | null;
  sniperActive: boolean;
  sniperDistanceM: number | null;
  cameraPreset: BattleCameraPreset;
  zoneLabel?: string;
  battleMode?: BattleMode;
  waveNumber?: number;
  autoDirector?: boolean;
  heroUsername?: string;
  totalKills?: number;
  showBattleHud?: boolean;
  /** Rich tactical game HUD telemetry (zero Indonesian text) */
  heroGhostHpPct?: number;
  compassDeg?: number;
  compassLabel?: 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';
  weaponHud?: BattleWeaponHudInfo | null;
  minimapBlips?: BattleMinimapBlip[];
  killFeed?: BattleKillFeedEntry[];
  streakCount?: number;
  streakLabel?: string | null;
  activeEventBadge?: BattleEventBadge | null;
  zoneCode?: string;
  radarSweepDeg?: number;
  /** Battle v4: Combo multiplier, weapon evolution, telegraph, derby ring & capture zone */
  comboCount?: number;
  score?: number;
  scoreMult?: number;
  weaponLevel?: number;
  weaponTierLabel?: string;
  evolutionPct?: number;
  kothProgressPct?: number;
  kothStatus?: 'idle' | 'capturing' | 'contested' | 'captured';
  kothCaptures?: number;
  derbyRingRadius?: number;
  telegraphWarning?: boolean;
}

export type BattleMoveMode = 'chase' | 'roam_fire' | 'retreat_fire';

export interface BattleAgentState {
  targetId: string | null;
  patrolX: number;
  patrolZ: number;
  strafeDir: 1 | -1;
  retargetAt: number;
  lastShotAt: number;
  strafeSwitchAt: number;
  moveMode?: BattleMoveMode;
  roamSwitchAt?: number;
  hp: number; // 0..1
  respawnAt: number | null;
}

export interface BattleTargetCandidate {
  id: string;
  assetId: string;
  interaction: string;
  name: string;
  x: number;
  y: number;
  z: number;
  alive: boolean;
  isMainHero: boolean;
  battleTeam?: 'hero' | 'enemy';
  isBoss?: boolean;
}

export interface BattleMoveResult {
  x: number;
  z: number;
  rotationY: number;
  aimYaw: number;
  speed: number;
  distToTarget: number;
  shouldShoot: boolean;
}

export type NinjaComboStep = 0 | 1 | 2;
export type NinjaLeapPhase = 'coil' | 'ascend' | 'apex' | 'plunge' | 'recover';

export interface NinjaJumpSlashFrame {
  yOffset: number;
  phase: NinjaLeapPhase;
  bodyDipY: number;
  forwardBurst: number;
  spinYaw: number;
  shouldTriggerImpact: boolean;
  shouldTriggerTrail: boolean;
}

export interface WaveConfig {
  wave: number;
  rivals: number;
  ganks: number;
  monsters: number;
  spawnBoss: boolean;
  bossScale: number;
  bossHpScale: number;
}

export interface ArenaCoverPropSpec {
  kind: 'barrier' | 'barrel';
  x: number;
  z: number;
  rotationY: number;
}

export interface OneClickShortConfig {
  zone: BattleZoneDef;
  timeOfDay: TimeOfDay;
  weatherEffect: SceneThemeEffect;
  heroWeaponId: WeaponArchetype;
  battleMode: BattleMode;
  heroSkin: HeroSkinPreset;
}

export interface BattleBatchShortItem {
  index: number;
  filename: string;
  durationSec: number;
  config: OneClickShortConfig;
}
