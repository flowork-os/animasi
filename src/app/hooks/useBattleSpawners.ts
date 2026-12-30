import { useCallback, useMemo, type Dispatch, type MutableRefObject, type RefObject, type SetStateAction } from 'react';
import { createSceneObjectFromCatalog } from '../../sim/catalog.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import { applyVehicleRole } from '../../sim/traffic.ts';
import { formatActorDisplayName, pickPlayMainCharacter } from '../../sim/actorModes.ts';
import {
  GANK_MOTOR_COLORS,
  HERO_SHORT_WEAPONS,
  MONSTER_COLORS,
  RIVAL_ROBLOX_COLORS,
  canBeBattleHero,
  computeBattleArenaLimit,
  computeBattleSpawnPositions,
  computeBattleZoneAnchor,
  computeWaveConfig,
  isHeroCharacter,
  isRobloxCharacter,
  resolveBattleZone,
  type BattleSettings,
  type BattleZoneId,
  type ConcreteBattleZoneId,
} from '../../sim/battle.ts';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { findClearSpawnPos, pickRandomEligibleActor } from '../defaults.ts';
import { buildArenaCoverObjectsPure } from '../battleCoverHelper.ts';

const BATTLE_ACTOR_IDS = new Set([
  'roblox_avatar', 'ninja_unit', 'robot_unit', 'citizen',
  'satria_bintang', 'penjaga_lampion', 'penjelajah_aurora',
  'siluman_rubah', 'monster_titan', 'gank_motor',
]);

interface UseBattleSpawnersParams {
  objects: SceneObject[];
  setObjects: Dispatch<SetStateAction<SceneObject[]>>;
  terrain: TerrainState;
  setSelectedId: Dispatch<SetStateAction<string | null>>;
  setBattleHeroSelection: Dispatch<SetStateAction<'random' | string>>;
  battleSettings: BattleSettings;
  setBattleSettings: Dispatch<SetStateAction<BattleSettings>>;
  lastBattleZoneRef: MutableRefObject<ConcreteBattleZoneId | null>;
  viewportRef: RefObject<SimulatorViewportHandle | null>;
  showToast: (msg: string, durationMs?: number) => void;
}

export function useBattleSpawners({
  objects,
  setObjects,
  terrain,
  setSelectedId,
  setBattleHeroSelection,
  battleSettings,
  setBattleSettings,
  lastBattleZoneRef,
  viewportRef,
  showToast,
}: UseBattleSpawnersParams) {
  const mainRobloxObj = useMemo(
    () => pickPlayMainCharacter(objects) ?? objects.find((o) => o.isMainVehicle) ?? null,
    [objects],
  );
  const isMainRoblox = isRobloxCharacter(mainRobloxObj);
  const canBattleHero = canBeBattleHero(mainRobloxObj);
  const rivalRobloxCount = useMemo(() => objects.filter((o) => isHeroCharacter(o) && !o.isMainVehicle && o.visible).length, [objects]);
  const monsterCountInScene = useMemo(() => objects.filter((o) => o.assetId === 'monster_titan' && o.visible).length, [objects]);
  const gankCountInScene = useMemo(() => objects.filter((o) => o.assetId === 'gank_motor' && o.visible).length, [objects]);

  const promoteOrSpawnHero = useCallback((assetId: string, label: string, color: string, toastReady: string, toastAdded: string) => {
    const existing = objects.find((o) => o.assetId === assetId);
    if (existing) {
      setObjects((prev) => applyVehicleRole(prev, existing.id, 'primary'));
      setSelectedId(existing.id);
      viewportRef.current?.switchActiveVehicle(existing.id);
      viewportRef.current?.focusObject(existing.id);
      showToast(`${existing.name} ${toastReady}`);
      return;
    }
    const pos = findClearSpawnPos(objects, { x: 1.5, z: 1.5 });
    const created = createSceneObjectFromCatalog(assetId, { x: pos.x, y: sampleTerrainHeight(terrain, pos.x, pos.z), z: pos.z });
    if (!created) return;
    const hero: SceneObject = { ...created, name: label, color, isMainVehicle: true, isSecondaryVehicle: false };
    setObjects((prev) => applyVehicleRole([...prev, hero], hero.id, 'primary'));
    setSelectedId(hero.id);
    window.setTimeout(() => { viewportRef.current?.switchActiveVehicle(hero.id); viewportRef.current?.focusObject(hero.id); }, 120);
    showToast(toastAdded);
  }, [objects, terrain, setObjects, setSelectedId, viewportRef, showToast]);

  const handleUseRobloxHero = useCallback(() => {
    promoteOrSpawnHero('roblox_avatar', 'Roblox Utama', '#facc15', 'dijadikan Utama! Mode Tempur siap.', 'Karakter Roblox ditambahkan sebagai Utama! Mode Tempur siap.');
  }, [promoteOrSpawnHero]);

  const handleUseNinjaHero = useCallback(() => {
    promoteOrSpawnHero('ninja_unit', 'Ninja Katana Utama', '#0f172a', 'dijadikan Utama! Pedang Katana siap.', 'Ninja Katana ditambahkan sebagai Utama! Mode Tempur siap.');
  }, [promoteOrSpawnHero]);

  const handleSelectBattleHero = useCallback((id: string) => {
    const target = objects.find((o) => o.id === id);
    if (!target) return;
    setBattleHeroSelection(target.id);
    setObjects((prev) => applyVehicleRole(prev, target.id, 'primary'));
    setSelectedId(target.id);
    window.setTimeout(() => { viewportRef.current?.switchActiveVehicle(target.id); viewportRef.current?.focusObject(target.id); }, 60);
    showToast(`${formatActorDisplayName(target)} dijadikan Hero Utama! Mode Tempur siap.`);
  }, [objects, setBattleHeroSelection, setObjects, setSelectedId, viewportRef, showToast]);

  const handleSpawnBattleHero = useCallback((assetId: string) => {
    const pos = findClearSpawnPos(objects, { x: 1.5, z: 1.5 });
    const created = createSceneObjectFromCatalog(assetId, { x: pos.x, y: sampleTerrainHeight(terrain, pos.x, pos.z), z: pos.z });
    if (!created) return;
    const hero: SceneObject = { ...created, isMainVehicle: true, isSecondaryVehicle: false };
    setBattleHeroSelection(hero.id);
    setObjects((prev) => applyVehicleRole([...prev, hero], hero.id, 'primary'));
    setSelectedId(hero.id);
    window.setTimeout(() => { viewportRef.current?.switchActiveVehicle(hero.id); viewportRef.current?.focusObject(hero.id); }, 120);
    showToast(`${formatActorDisplayName(hero)} ditambahkan sebagai Hero Utama!`);
  }, [objects, terrain, setBattleHeroSelection, setObjects, setSelectedId, viewportRef, showToast]);

  const handleResetBattleHeroRandom = useCallback(() => {
    setBattleHeroSelection('random');
    const rand = pickRandomEligibleActor(objects, 'character');
    if (rand) {
      setObjects((prev) => applyVehicleRole(prev, rand.id, 'primary'));
      setSelectedId(rand.id);
      window.setTimeout(() => { viewportRef.current?.switchActiveVehicle(rand.id); viewportRef.current?.focusObject(rand.id); }, 60);
      showToast(`Hero Utama Acak: ${formatActorDisplayName(rand)}`);
    } else showToast('Hero Utama: Acak (Random)');
  }, [objects, setBattleHeroSelection, setObjects, setSelectedId, viewportRef, showToast]);

  const spawnEnemy = useCallback((assetId: string, name: string, palette: readonly string[], angleOffset: number, minRatio: number, maxRatio: number, fallbackMulX: number, fallbackMulZ: number, verb: string) => {
    const hero = objects.find((o) => o.isMainVehicle) ?? objects.find((o) => o.assetId === 'roblox_avatar');
    const arenaLimit = computeBattleArenaLimit(terrain.size, battleSettings.wideSpread);
    const existingPts = objects.filter((o) => o.visible && BATTLE_ACTOR_IDS.has(o.assetId)).map((o) => ({ x: o.position.x, z: o.position.z }));
    const spots = computeBattleSpawnPositions(hero ? hero.position : { x: 0, y: 0, z: 0 }, 1, arenaLimit, { palette, angleOffset, minRadiusRatio: minRatio, maxRadiusRatio: maxRatio, existingPoints: existingPts });
    const spot = spots[0] ?? { x: arenaLimit * fallbackMulX, z: arenaLimit * fallbackMulZ, color: palette[0] };
    const created = createSceneObjectFromCatalog(assetId, { x: spot.x, y: sampleTerrainHeight(terrain, spot.x, spot.z), z: spot.z });
    if (!created) return;
    setObjects((prev) => [...prev, { ...created, name, color: spot.color, isMainVehicle: false, isSecondaryVehicle: false }]);
    showToast(`${name} ${verb} (${Math.round(spot.x)}, ${Math.round(spot.z)})!`);
  }, [objects, terrain, battleSettings.wideSpread, setObjects, showToast]);

  const handleSpawnRivalRoblox = useCallback(() => spawnEnemy('roblox_avatar', `Rival Roblox ${rivalRobloxCount + 1}`, RIVAL_ROBLOX_COLORS, 0.55 + rivalRobloxCount * 1.9, 0.35, 0.9, 0.65, -0.55, 'menyebar di area'), [spawnEnemy, rivalRobloxCount]);
  const handleSpawnMonster = useCallback(() => spawnEnemy('monster_titan', `Monster Raksasa ${monsterCountInScene + 1}`, MONSTER_COLORS, 1.85 + monsterCountInScene * 2.1, 0.42, 0.88, -0.68, 0.6, 'muncul di'), [spawnEnemy, monsterCountInScene]);
  const handleSpawnGankMotor = useCallback(() => spawnEnemy('gank_motor', `Gank Motor ${gankCountInScene + 1}`, GANK_MOTOR_COLORS, 3.1 + gankCountInScene * 1.7, 0.36, 0.86, 0.72, 0.52, 'meluncur di'), [spawnEnemy, gankCountInScene]);

  const handleAirDropPickup = useCallback(() => {
    setObjects((prev) => prev.map((o) => {
      if (!o.isMainVehicle || !canBeBattleHero(o)) return o;
      const pool = HERO_SHORT_WEAPONS.filter((w) => w !== o.weaponOverride);
      return { ...o, weaponOverride: pool[Math.floor(Math.random() * pool.length)] ?? HERO_SHORT_WEAPONS[0] };
    }));
  }, [setObjects]);

  const handleWaveCleared = useCallback((finishedWave: number) => {
    const nextWave = finishedWave + 1;
    const hero = objects.find((o) => o.isMainVehicle && canBeBattleHero(o));
    if (!hero) return;
    const arenaLimit = computeBattleArenaLimit(terrain.size, battleSettings.wideSpread);
    const waveCfg = computeWaveConfig(nextWave);
    const takenPts: Array<{ x: number; z: number }> = [{ x: hero.position.x, z: hero.position.z }];
    const waveSpawns: SceneObject[] = [];
    const spawnBatch = (assetId: string, count: number, palette: readonly string[], prefix: string, boss = false) => {
      if (count <= 0) return;
      computeBattleSpawnPositions(hero.position, count, arenaLimit, { palette, minRadiusRatio: 0.3, maxRadiusRatio: 0.88, minSeparation: 20, angleOffset: Math.random() * Math.PI * 2, existingPoints: takenPts }).forEach((sp, idx) => {
        const created = createSceneObjectFromCatalog(assetId, { x: sp.x, y: sampleTerrainHeight(terrain, sp.x, sp.z), z: sp.z });
        if (!created) return;
        waveSpawns.push({ ...created, id: `wv_${nextWave}_${assetId}_${Date.now().toString(36)}_${idx}`, name: boss ? `BOSS W${nextWave}` : `${prefix} W${nextWave}-${idx + 1}`, color: boss ? '#991b1b' : sp.color, scale: boss ? waveCfg.bossScale : created.scale, battleTeam: 'enemy', isBoss: boss, isMainVehicle: false, isSecondaryVehicle: false });
        takenPts.push({ x: sp.x, z: sp.z });
      });
    };
    spawnBatch('roblox_avatar', waveCfg.rivals, RIVAL_ROBLOX_COLORS, 'Rival');
    spawnBatch('gank_motor', waveCfg.ganks, GANK_MOTOR_COLORS, 'Gank');
    spawnBatch('monster_titan', waveCfg.monsters, MONSTER_COLORS, 'Monster');
    if (waveCfg.spawnBoss) spawnBatch('monster_titan', 1, ['#991b1b'], 'Boss', true);
    setObjects((prev) => [...prev.filter((o) => o.id === hero.id || o.battleTeam === 'hero' || (!o.isBoss && o.assetId !== 'roblox_avatar' && o.assetId !== 'gank_motor' && o.assetId !== 'monster_titan')), ...waveSpawns]);
    setBattleSettings((b) => ({ ...b, waveNumber: nextWave }));
  }, [objects, terrain, battleSettings.wideSpread, setObjects, setBattleSettings]);

  const handleBossSummonMinions = useCallback((bossPos: { x: number; y: number; z: number }) => {
    const spawns: SceneObject[] = [];
    [
      { dx: -7.5, dz: 6.5, assetId: 'monster_titan', name: 'Monster Mini', color: '#ea580c', scale: 0.58 },
      { dx: 7.5, dz: -5.5, assetId: 'gank_motor', name: 'Pasukan Gank Mini', color: '#ef4444', scale: 0.88 },
    ].forEach((cfg, idx) => {
      const x = bossPos.x + cfg.dx;
      const z = bossPos.z + cfg.dz;
      const created = createSceneObjectFromCatalog(cfg.assetId, { x, y: sampleTerrainHeight(terrain, x, z), z });
      if (created) spawns.push({ ...created, name: `${cfg.name} ${idx + 1}`, color: cfg.color, scale: cfg.scale, battleTeam: 'enemy', isMainVehicle: false, isSecondaryVehicle: false });
    });
    if (spawns.length > 0) { setObjects((prev) => [...prev, ...spawns]); showToast('BOSS SKILL! Monster memanggil 2 pasukan mini!'); }
  }, [terrain, setObjects, showToast]);

  const handleShuffleBattleZone = useCallback((zoneOverride?: BattleZoneId) => {
    const hero = objects.find((o) => o.isMainVehicle && canBeBattleHero(o));
    if (!hero) { showToast('Pilih kendaraan atau karakter (Roblox/Ninja) sebagai Utama terlebih dahulu.'); return; }
    const chosenZone = resolveBattleZone(zoneOverride ?? battleSettings.arenaZone ?? 'random', lastBattleZoneRef.current);
    lastBattleZoneRef.current = chosenZone.id;
    const arenaLimit = computeBattleArenaLimit(terrain.size, battleSettings.wideSpread);
    const seed = Date.now() * 0.0013 + Math.random() * 9;
    const zoneAnchor = computeBattleZoneAnchor(chosenZone.id, arenaLimit, seed);
    const heroNextPos = { x: zoneAnchor.x, y: sampleTerrainHeight(terrain, zoneAnchor.x, zoneAnchor.z), z: zoneAnchor.z };
    const updatesById = new Map<string, { x: number; y: number; z: number }>([[hero.id, heroNextPos]]);
    const baseObjects = objects.filter((o) => !o.isBattleProp);
    const others = baseObjects.filter((o) => o.visible && o.id !== hero.id && BATTLE_ACTOR_IDS.has(o.assetId));
    if (others.length > 0) {
      computeBattleSpawnPositions(heroNextPos, others.length, arenaLimit, { minRadiusRatio: 0.36, maxRadiusRatio: 0.92, minSeparation: Math.max(24, arenaLimit * 0.28), angleOffset: Math.random() * Math.PI * 2, existingPoints: [{ x: zoneAnchor.x, z: zoneAnchor.z }] }).forEach((sp, i) => {
        if (sp && others[i]) updatesById.set(others[i].id, { x: sp.x, y: sampleTerrainHeight(terrain, sp.x, sp.z), z: sp.z });
      });
    }
    const freshProps = battleSettings.spawnCoverProps !== false ? buildArenaCoverObjectsPure(terrain, zoneAnchor, arenaLimit, seed) : [];
    setObjects([...baseObjects.map((o) => (updatesById.has(o.id) ? { ...o, position: updatesById.get(o.id)! } : o)), ...freshProps]);
    setBattleSettings((b) => ({ ...b, arenaZone: zoneOverride ?? b.arenaZone, activeZoneId: chosenZone.id, activeZoneLabel: chosenZone.label, zoneVersion: (b.zoneVersion ?? 0) + 1 }));
  }, [objects, battleSettings.arenaZone, battleSettings.wideSpread, battleSettings.spawnCoverProps, terrain, lastBattleZoneRef, setObjects, setBattleSettings, showToast]);

  return {
    mainRobloxObj, isMainRoblox, canBattleHero, rivalRobloxCount, monsterCountInScene, gankCountInScene,
    handleUseRobloxHero, handleUseNinjaHero, handleSelectBattleHero, handleSpawnBattleHero, handleResetBattleHeroRandom,
    handleSpawnRivalRoblox, handleSpawnMonster, handleSpawnGankMotor, handleAirDropPickup,
    handleWaveCleared, handleBossSummonMinions, handleShuffleBattleZone,
  };
}
