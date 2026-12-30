import { createSceneObjectFromCatalog } from '../sim/catalog.ts';
import { sampleTerrainHeight } from '../sim/physics.ts';
import {
  ALLY_ROBLOX_COLORS,
  BATTLE_BOSS_SCALE,
  GANK_MOTOR_COLORS,
  HERO_SKIN_PRESETS,
  MONSTER_COLORS,
  RIVAL_ROBLOX_COLORS,
  computeBattleArenaLimit,
  computeBattleSpawnPositions,
  computeBattleZoneAnchor,
  computeWaveConfig,
  isHeroCharacter,
  pickHeroSkin,
  resolveBattleZone,
  type BattleSettings,
  type BattleZoneId,
  type ConcreteBattleZoneId,
  type HeroSkinId,
} from '../sim/battle.ts';
import type { SceneObject, TerrainState } from '../sim/types.ts';
import { buildArenaCoverObjectsPure } from './battleCoverHelper.ts';

export interface BattleLaunchBuildInput {
  effTerrain: TerrainState;
  effObjects: SceneObject[];
  hero: SceneObject;
  battleSettings: BattleSettings;
  lastZoneId: ConcreteBattleZoneId | null;
  lastSkinId: HeroSkinId | null;
  overrideCfg?: {
    zoneId?: BattleZoneId;
    battleMode?: BattleSettings['battleMode'];
    waveMode?: boolean;
    waveNumber?: number;
    spawnCoverProps?: boolean;
    heroWeaponId?: string;
    heroSkin?: HeroSkinId;
  };
}

export function buildBattleLaunchScene(input: BattleLaunchBuildInput) {
  const { effTerrain, effObjects, hero, battleSettings, overrideCfg } = input;
  const effMode = overrideCfg?.battleMode ?? battleSettings.battleMode ?? 'ffa';
  const effWaveMode = overrideCfg?.waveMode ?? Boolean(battleSettings.waveMode);
  const effWaveNum = overrideCfg?.waveNumber ?? 1;
  const effSpawnCover = overrideCfg?.spawnCoverProps ?? battleSettings.spawnCoverProps !== false;
  const arenaLimit = computeBattleArenaLimit(effTerrain.size, battleSettings.wideSpread);
  const chosenZone = resolveBattleZone(
    overrideCfg?.zoneId ?? battleSettings.arenaZone ?? 'random',
    input.lastZoneId,
  );
  const zoneSeed = Date.now() * 0.001 + Math.random() * 17;
  const zoneAnchor = computeBattleZoneAnchor(chosenZone.id, arenaLimit, zoneSeed);
  const heroNextPos = { x: zoneAnchor.x, y: sampleTerrainHeight(effTerrain, zoneAnchor.x, zoneAnchor.z), z: zoneAnchor.z };
  const takenPts: Array<{ x: number; z: number }> = [{ x: zoneAnchor.x, z: zoneAnchor.z }];

  const keptObjects = effObjects.filter(
    (o) => !o.isBattleProp && !o.isBoss && !(o.battleTeam === 'hero' && o.id !== hero.id),
  );
  const existingRivals = keptObjects.filter((o) => isHeroCharacter(o) && o.id !== hero.id && o.visible);
  const existingMonsters = keptObjects.filter((o) => o.assetId === 'monster_titan' && o.visible);
  const existingGanks = keptObjects.filter((o) => o.assetId === 'gank_motor' && o.visible);

  const effSkinId = overrideCfg?.heroSkin ?? battleSettings.heroSkin ?? pickHeroSkin(zoneSeed, input.lastSkinId).id;
  const chosenSkin = HERO_SKIN_PRESETS.find((s) => s.id === effSkinId) ?? HERO_SKIN_PRESETS[0];

  const waveCfg = effWaveMode && effMode !== 'chase' ? computeWaveConfig(effWaveNum) : null;
  const desiredRivals = waveCfg
    ? waveCfg.rivals
    : effMode === 'boss' || effMode === 'chase'
      ? 0
      : effMode === 'team'
        ? 2
        : battleSettings.targetRoblox
          ? battleSettings.rivalCount
          : 0;
  const desiredMonsters = waveCfg
    ? waveCfg.monsters
    : effMode === 'boss' || effMode === 'chase'
      ? 0
      : battleSettings.targetMonsters
        ? battleSettings.monsterCount
        : 0;
  const desiredGanks = waveCfg
    ? waveCfg.ganks
    : effMode === 'boss'
      ? 1
      : effMode === 'chase'
        ? 3
        : battleSettings.targetGanks
          ? battleSettings.gankCount
          : 0;
  const spawnBossNow = Boolean(effMode === 'boss' || effMode === 'chase' || waveCfg?.spawnBoss);

  const updatesById = new Map<string, Partial<SceneObject>>();
  updatesById.set(hero.id, {
    position: heroNextPos,
    battleTeam: 'hero',
    color: chosenSkin.color,
    ...(overrideCfg?.heroWeaponId ? { weaponOverride: overrideCfg.heroWeaponId } : {}),
  });

  const toRelocate = [...existingRivals, ...existingMonsters, ...existingGanks];
  if (toRelocate.length > 0) {
    const respreadSpots = computeBattleSpawnPositions(heroNextPos, toRelocate.length, arenaLimit, {
      existingPoints: takenPts,
      minRadiusRatio: 0.36,
      maxRadiusRatio: 0.92,
      minSeparation: Math.max(24, arenaLimit * 0.28),
      angleOffset: Math.random() * Math.PI * 2,
    });
    toRelocate.forEach((o, i) => {
      const sp = respreadSpots[i];
      if (sp) {
        updatesById.set(o.id, {
          position: { x: sp.x, y: sampleTerrainHeight(effTerrain, sp.x, sp.z), z: sp.z },
          battleTeam: 'enemy',
        });
        takenPts.push({ x: sp.x, z: sp.z });
      }
    });
  }

  const spawned: SceneObject[] = [];
  const spawnUnitBatch = (
    assetId: string,
    count: number,
    palette: readonly string[],
    nameFn: (idx: number) => string,
    team: 'hero' | 'enemy',
    opts: { minRadiusRatio: number; maxRadiusRatio: number; minSeparation: number; angleOffset: number; centerOverride?: { x: number; z: number } },
  ) => {
    if (count <= 0) return;
    const spots = computeBattleSpawnPositions(heroNextPos, count, arenaLimit, {
      palette,
      existingPoints: takenPts,
      ...opts,
    });
    spots.forEach((sp, idx) => {
      const gy = sampleTerrainHeight(effTerrain, sp.x, sp.z);
      const created = createSceneObjectFromCatalog(assetId, { x: sp.x, y: gy, z: sp.z });
      if (!created) return;
      spawned.push({
        ...created,
        name: nameFn(idx),
        color: sp.color,
        isMainVehicle: false,
        isSecondaryVehicle: false,
        battleTeam: team,
      });
      takenPts.push({ x: sp.x, z: sp.z });
    });
  };

  if (effMode === 'team') {
    spawnUnitBatch('roblox_avatar', 2, ALLY_ROBLOX_COLORS, (i) => `Ally ${i + 1}`, 'hero', {
      centerOverride: zoneAnchor,
      minRadiusRatio: 0.14,
      maxRadiusRatio: 0.26,
      minSeparation: 10,
      angleOffset: 0.8 + Math.random() * Math.PI,
    });
  }
  spawnUnitBatch(
    'roblox_avatar',
    Math.max(0, desiredRivals - existingRivals.length),
    RIVAL_ROBLOX_COLORS,
    (i) => `Rival Roblox ${existingRivals.length + i + 1}`,
    'enemy',
    { minRadiusRatio: 0.36, maxRadiusRatio: 0.92, minSeparation: Math.max(24, arenaLimit * 0.28), angleOffset: 0.4 + Math.random() * Math.PI * 2 },
  );
  spawnUnitBatch(
    'monster_titan',
    Math.max(0, desiredMonsters - existingMonsters.length),
    MONSTER_COLORS,
    (i) => `Monster Raksasa ${existingMonsters.length + i + 1}`,
    'enemy',
    { minRadiusRatio: 0.42, maxRadiusRatio: 0.92, minSeparation: Math.max(28, arenaLimit * 0.32), angleOffset: 1.75 + Math.random() * Math.PI * 2 },
  );
  spawnUnitBatch(
    'gank_motor',
    Math.max(0, desiredGanks - existingGanks.length),
    GANK_MOTOR_COLORS,
    (i) => `Gank Motor ${existingGanks.length + i + 1}`,
    'enemy',
    { minRadiusRatio: 0.38, maxRadiusRatio: 0.92, minSeparation: Math.max(24, arenaLimit * 0.28), angleOffset: 3.1 + Math.random() * Math.PI * 2 },
  );

  if (spawnBossNow) {
    const bSpots = computeBattleSpawnPositions(heroNextPos, 1, arenaLimit, {
      centerOverride: zoneAnchor,
      minRadiusRatio: 0.28,
      maxRadiusRatio: 0.45,
      minSeparation: 20,
      angleOffset: Math.random() * Math.PI * 2,
      existingPoints: takenPts,
    });
    const bSp = bSpots[0];
    if (bSp) {
      const created = createSceneObjectFromCatalog('monster_titan', {
        x: bSp.x,
        y: sampleTerrainHeight(effTerrain, bSp.x, bSp.z),
        z: bSp.z,
      });
      if (created) {
        spawned.push({
          ...created,
          name: 'BOSS TITAN',
          color: '#991b1b',
          scale: waveCfg?.bossScale ?? BATTLE_BOSS_SCALE,
          isMainVehicle: false,
          isSecondaryVehicle: false,
          battleTeam: 'enemy',
          isBoss: true,
        });
      }
    }
  }

  if (effSpawnCover) {
    spawned.push(...buildArenaCoverObjectsPure(effTerrain, zoneAnchor, arenaLimit, zoneSeed));
  }

  return {
    nextObjects: [
      ...keptObjects.map((o) => (updatesById.has(o.id) ? { ...o, ...updatesById.get(o.id)! } : o)),
      ...spawned,
    ],
    chosenZone,
    chosenSkin,
    effMode,
    effWaveMode,
    effWaveNum,
    effSpawnCover,
  };
}
