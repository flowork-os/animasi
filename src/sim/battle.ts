/**
 * Thin re-export barrel for `battle` nano-modules (doc/goldenrules.md Bagian 0).
 * Keeps 100% backwards-compatible imports across the codebase while every
 * implementation file remains single-purpose and <= 250 lines.
 */
export type {
  ArenaCoverPropSpec,
  BattleAgentState,
  BattleBatchShortItem,
  BattleCameraPreset,
  BattleDirectorAngle,
  BattleDirectorPhase,
  BattleDirectorState,
  BattleHudState,
  BattleMode,
  BattleMoveMode,
  BattleMoveResult,
  BattleRecordAspect,
  BattleSettings,
  BattleTargetCandidate,
  BattleZoneDef,
  BattleZoneId,
  ConcreteBattleZoneId,
  HeroSkinId,
  HeroSkinPreset,
  NinjaComboStep,
  NinjaJumpSlashFrame,
  NinjaLeapPhase,
  OneClickShortConfig,
  WaveConfig,
} from './battle/types.ts';

export {
  ALLY_ROBLOX_COLORS,
  BATTLE_BARREL_BLAST_RADIUS,
  BATTLE_BOSS_MAX_HP_SCALE,
  BATTLE_BOSS_SCALE,
  BATTLE_DISCOVER_MAX_SEC,
  BATTLE_DISCOVER_MIN_SEC,
  BATTLE_FOCUS_MAX_SEC,
  BATTLE_FOCUS_MIN_SEC,
  BATTLE_GANK_MAX_HP_SCALE,
  BATTLE_HERO_DAMAGE_MULT,
  BATTLE_HERO_MAX_HP_SCALE,
  BATTLE_HERO_RESPAWN_SEC,
  BATTLE_LANDSCAPE_DURATION_PRESETS,
  BATTLE_MONSTER_MAX_HP_SCALE,
  BATTLE_RIVAL_RESPAWN_SEC,
  BATTLE_SHORT_DURATION_PRESETS,
  BATTLE_ZONES,
  DEFAULT_BATTLE_SETTINGS,
  DEFAULT_HERO_USERNAME,
  GANK_MOTOR_COLORS,
  HERO_SHORT_WEAPONS,
  HERO_SKIN_PRESETS,
  MONSTER_COLORS,
  NINJA_CLOSE_JUMP_HEIGHT,
  NINJA_FINISHER_HEIGHT,
  NINJA_LEAP_COOLDOWN_SEC,
  NINJA_LEAP_DURATION_SEC,
  NINJA_LEAP_RANGE_MAX,
  NINJA_LEAP_RANGE_MIN,
  NINJA_MELEE_REACH,
  RIVAL_ROBLOX_COLORS,
  RIVAL_ROBLOX_WEAPONS,
} from './battle/constants.ts';

export {
  canBeBattleHero,
  isBattleCombatant,
  isGankMotorAsset,
  isHeroCharacter,
  isMonsterAsset,
  isNaturalNightHeroAsset,
  isNinjaAsset,
  isRoboCopAsset,
  isRobloxCharacter,
  isSatriaBintangAsset,
  isSuperheroAsset,
} from './battle/predicates.ts';

export {
  canNinjaMeleeSlash,
  computeNinjaJumpSlashFrame,
  computeNinjaLeapArcHeight,
  nextNinjaComboStep,
  shouldNinjaLeap,
} from './battle/ninjaLeap.ts';

export {
  computeBattleArenaLimit,
  computeBattleSpawnPositions,
  computeBattleZoneAnchor,
  hashBattleId,
  pickRandomPatrolPoint,
  pickRivalWeaponId,
  resolveBattleZone,
} from './battle/zones.ts';

export {
  computeShortsFocusCamera,
  computeSniperAimPoint,
  pickBattleTarget,
} from './battle/targeting.ts';

export {
  computeAimPitch,
  computeBattleMovement,
} from './battle/movementAi.ts';

export {
  applyBattleDamage,
  computeArenaCoverLayout,
  computeWaveConfig,
  findChainExplosionTargets,
  shouldBossSummonMinions,
  stepRagdollBody,
} from './battle/combat.ts';

export {
  pickAutoDirectorPreset,
  pickDirectorPhaseDuration,
  stepAutoDirectorState,
} from './battle/director.ts';

export {
  buildBattleBatchShortQueue,
  buildOneClickShortConfig,
  computeAirDropSpawn,
  computeAirstrikeTargets,
  computeChaseWaypoints,
  pickHeroSkin,
} from './battle/shortsAndEvents.ts';

export {
  clampRecordDurationSec,
  computeBattleTotalKills,
  formatBattleDurationChip,
  formatCountdownSec,
  getBattleDurationPresets,
  sanitizeHeroUsername,
} from './battle/helpers.ts';

export {
  computeSegmentGroundFloor,
  resolveObstructedBattleCamera,
  shouldSnapBattleCamera,
  type CameraObstacleCylinder,
  type CameraVec3,
  type ResolveBattleCameraParams,
  type ResolvedBattleCamera,
} from './battle/cameraClearance.ts';
