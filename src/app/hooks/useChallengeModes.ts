import { useCallback, useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { createSceneObjectFromCatalog } from '../../sim/catalog.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import { computeEliminationRaceWaypoints, pickFallbackMainActor } from '../../sim/actorModes.ts';
import {
  buildConvoyEscapeLayout,
  buildEliminationRaceLayout,
  buildMeleeDuelLayout,
  buildObstacleChallengeLayout,
  buildPoliceChasePositions,
  pickEliminationLastPlace,
} from '../../sim/challengeModes.ts';
import { computeBattleArenaLimit, type BattleSettings } from '../../sim/battle.ts';
import type { ModeId } from '../../sim/modeSandbox.ts';
import type { SimulatorViewportHandle } from '../../engine/SimulatorViewport.tsx';
import type { AppMode, RunSettings, SceneObject, TerrainState } from '../../sim/types.ts';

interface UseChallengeModesParams {
  objects: SceneObject[];
  setObjects: Dispatch<SetStateAction<SceneObject[]>>;
  terrain: TerrainState;
  setRunSettings: Dispatch<SetStateAction<RunSettings>>;
  setBattleSettings: Dispatch<SetStateAction<BattleSettings>>;
  setMode: Dispatch<SetStateAction<AppMode>>;
  viewportRef: RefObject<SimulatorViewportHandle | null>;
  deactivateAllModesExcept: (keep: ModeId | 'none') => void;
  showToast: (msg: string, durationMs?: number) => void;
}

export function useChallengeModes({
  objects,
  setObjects,
  terrain,
  setRunSettings,
  setBattleSettings,
  setMode,
  viewportRef,
  deactivateAllModesExcept,
  showToast,
}: UseChallengeModesParams) {
  const [elimRace, setElimRace] = useState<{ active: boolean; racerIds: string[]; headingYaw: number; secLeft: number }>({
    active: false, racerIds: [], headingYaw: 0, secLeft: 10,
  });
  const elimRaceRef = useRef(elimRace);
  useEffect(() => { elimRaceRef.current = elimRace; }, [elimRace]);

  const spawnPropsFromSpecs = useCallback(
    (specs: Array<{ assetId: string; x: number; z: number; name: string; color: string; scale: number; rotationY: number; isExplosiveBarrel?: boolean }>, team?: 'hero' | 'enemy', isProp = false) => {
      const list: SceneObject[] = [];
      for (const s of specs) {
        const created = createSceneObjectFromCatalog(s.assetId, { x: s.x, y: sampleTerrainHeight(terrain, s.x, s.z), z: s.z });
        if (!created) continue;
        list.push({
          ...created,
          name: s.name,
          color: s.color,
          scale: s.scale,
          rotationY: s.rotationY,
          battleTeam: team,
          isBattleProp: isProp,
          isExplosiveBarrel: s.isExplosiveBarrel,
          isBoss: s.assetId === 'monster_titan',
          isMainVehicle: false,
          isSecondaryVehicle: false,
        });
      }
      return list;
    },
    [terrain],
  );

  const handleStartObstacleChallenge = useCallback(() => {
    const hero = pickFallbackMainActor(objects);
    if (!hero) { showToast('Tambahkan atau pilih kendaraan/karakter Utama terlebih dahulu.'); return; }
    const specs = buildObstacleChallengeLayout({ x: hero.position.x, z: hero.position.z }, hero.rotationY ?? 0, computeBattleArenaLimit(terrain.size, true));
    const spawned = spawnPropsFromSpecs(specs, undefined, true);
    setObjects((prev) => [...prev.filter((o) => !o.isBattleProp), ...spawned]);
    showToast(`${spawned.length} rintangan disusun di depan ${hero.name}! Gas pol!`);
  }, [objects, terrain.size, spawnPropsFromSpecs, setObjects, showToast]);

  const handleStartPoliceChase = useCallback(() => {
    const hero = pickFallbackMainActor(objects);
    if (!hero) { showToast('Pilih mobil atau karakter Utama untuk dikejar polisi!'); return; }
    const specs = buildPoliceChasePositions({ x: hero.position.x, z: hero.position.z }, hero.rotationY ?? 0, computeBattleArenaLimit(terrain.size, true), 4);
    const cops: SceneObject[] = [];
    for (const s of specs) {
      const created = createSceneObjectFromCatalog('police_car', { x: s.x, y: sampleTerrainHeight(terrain, s.x, s.z), z: s.z });
      if (created) cops.push({ ...created, name: s.name, color: s.color, rotationY: s.rotationY, battleTeam: 'enemy', isMainVehicle: false, isSecondaryVehicle: false });
    }
    setObjects((prev) => [...prev.filter((o) => !o.name.startsWith('Polisi Kejar ')), ...cops]);
    setBattleSettings((b) => ({ ...b, active: true, battleMode: 'chase', autoDirector: true, mutualFire: true }));
    showToast(`Police Chase aktif! ${cops.length} mobil polisi mengejar ${hero.name}!`);
  }, [objects, terrain, setObjects, setBattleSettings, showToast]);

  const handleStartEliminationRace = useCallback(() => {
    const hero = pickFallbackMainActor(objects);
    const originPos = hero ? { x: hero.position.x, z: hero.position.z } : { x: 0, z: 0 };
    const headingYaw = hero?.rotationY ?? 0;
    const arenaLimit = computeBattleArenaLimit(terrain.size, true);
    const { racers, props } = buildEliminationRaceLayout(originPos, headingYaw, arenaLimit);
    const spawnedRacers: SceneObject[] = [];
    racers.forEach((s, i) => {
      const created = createSceneObjectFromCatalog(s.assetId, { x: s.x, y: sampleTerrainHeight(terrain, s.x, s.z), z: s.z });
      if (!created) return;
      const raceWps = computeEliminationRaceWaypoints(s.x, s.z, headingYaw, arenaLimit).map((wp) => ({ x: wp.x, y: sampleTerrainHeight(terrain, wp.x, wp.z), z: wp.z }));
      spawnedRacers.push({ ...created, name: s.name, color: s.color, scale: s.scale, rotationY: s.rotationY, waypoints: raceWps, isMainVehicle: i === 0, isSecondaryVehicle: false, battleTeam: undefined });
    });
    const spawnedProps = spawnPropsFromSpecs(props, undefined, true);
    setObjects((prev) => [...prev.filter((o) => !o.isBattleProp && !o.name.startsWith('Pembalap ')).map((o) => (o.isMainVehicle ? { ...o, isMainVehicle: false } : o)), ...spawnedProps, ...spawnedRacers]);
    deactivateAllModesExcept('play_auto_run');
    setRunSettings((r) => ({ ...r, active: true, loop: true, autoTraffic: true, paused: false }));
    setElimRace({ active: spawnedRacers.length > 1, racerIds: spawnedRacers.map((r) => r.id), headingYaw, secLeft: 10 });
    setMode('play');
    showToast(`Elimination Race dimulai! ${spawnedRacers.length} pembalap — tiap 10 detik posisi terakhir gugur!`);
  }, [objects, terrain, spawnPropsFromSpecs, setObjects, deactivateAllModesExcept, setRunSettings, setMode, showToast]);

  useEffect(() => {
    if (!elimRace.active) return;
    const timer = window.setInterval(() => {
      const cur = elimRaceRef.current;
      if (!cur.active) return;
      if (cur.secLeft > 1) { setElimRace((prev) => (prev.active ? { ...prev, secLeft: prev.secLeft - 1 } : prev)); return; }
      const liveSnapshot = viewportRef.current?.getObjectsLiveSnapshot() ?? objects;
      const alive = cur.racerIds.map((id) => liveSnapshot.find((o) => o.id === id)).filter((o): o is SceneObject => Boolean(o));
      const loserPick = pickEliminationLastPlace(alive.map((o) => ({ id: o.id, x: o.position.x, z: o.position.z })), cur.headingYaw);
      if (!loserPick) {
        showToast(`JUARA ELIMINATION RACE: ${alive[0]?.name ?? 'Juara'}!`);
        setElimRace({ active: false, racerIds: [], headingYaw: cur.headingYaw, secLeft: 0 });
        return;
      }
      const loserObj = alive.find((o) => o.id === loserPick.id);
      const remaining = alive.filter((o) => o.id !== loserPick.id);
      setObjects((prev) => prev.filter((o) => o.id !== loserPick.id));
      if (remaining.length <= 1) {
        showToast(`ELIMINASI! ${loserObj?.name ?? 'Pembalap'} gugur! JUARA: ${remaining[0]?.name ?? 'Juara'}!`);
        setElimRace({ active: false, racerIds: [], headingYaw: cur.headingYaw, secLeft: 0 });
      } else {
        showToast(`ELIMINASI! ${loserObj?.name ?? 'Pembalap'} gugur! Tersisa ${remaining.length} pembalap!`);
        setElimRace({ active: true, racerIds: remaining.map((o) => o.id), headingYaw: cur.headingYaw, secLeft: 10 });
      }
    }, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elimRace.active, showToast]);

  const handleStartConvoyEscape = useCallback(() => {
    const hero = pickFallbackMainActor(objects);
    if (!hero) { showToast('Tambahkan atau pilih truk/kendaraan Utama untuk memimpin konvoi!'); return; }
    const { escorts, pursuers, props } = buildConvoyEscapeLayout({ x: hero.position.x, z: hero.position.z }, hero.rotationY ?? 0, computeBattleArenaLimit(terrain.size, true));
    setObjects((prev) => [
      ...prev.filter((o) => !o.isBattleProp && !o.name.startsWith('Kawal Konvoi ') && !o.name.startsWith('Gank Pengejar ') && o.name !== 'Boss Pengejar Konvoi'),
      ...spawnPropsFromSpecs(props, undefined, true),
      ...spawnPropsFromSpecs(escorts, 'hero'),
      ...spawnPropsFromSpecs(pursuers, 'enemy'),
    ]);
    deactivateAllModesExcept('battle');
    setBattleSettings((b) => ({ ...b, active: true, battleMode: 'chase', autoDirector: true, mutualFire: true }));
    setMode('play');
    showToast(`Convoy Escape dimulai! 2 kawalan melindungi ${hero.name} dari Boss & Gank Motor!`);
  }, [objects, terrain.size, spawnPropsFromSpecs, setObjects, deactivateAllModesExcept, setBattleSettings, setMode, showToast]);

  const handleStartMeleeDuel = useCallback(() => {
    const hero = objects.find((o) => o.isMainVehicle);
    const { ninja, roblox, props } = buildMeleeDuelLayout(hero ? { x: hero.position.x, z: hero.position.z } : { x: 0, z: 0 }, hero?.rotationY ?? 0, computeBattleArenaLimit(terrain.size, true));
    const nCreated = createSceneObjectFromCatalog(ninja.assetId, { x: ninja.x, y: sampleTerrainHeight(terrain, ninja.x, ninja.z), z: ninja.z });
    const rCreated = createSceneObjectFromCatalog(roblox.assetId, { x: roblox.x, y: sampleTerrainHeight(terrain, roblox.x, roblox.z), z: roblox.z });
    if (!nCreated || !rCreated) return;
    setObjects((prev) => [
      ...prev.filter((o) => !o.isBattleProp && o.name !== 'Ninja Katana' && o.name !== 'Roblox Juara').map((o) => (o.isMainVehicle ? { ...o, isMainVehicle: false } : o)),
      ...spawnPropsFromSpecs(props, undefined, true),
      { ...nCreated, name: ninja.name, color: ninja.color, scale: ninja.scale, rotationY: ninja.rotationY, isMainVehicle: true, battleTeam: 'hero' },
      { ...rCreated, name: roblox.name, color: roblox.color, scale: roblox.scale, rotationY: roblox.rotationY, isMainVehicle: false, battleTeam: 'enemy' },
    ]);
    deactivateAllModesExcept('battle');
    setBattleSettings((b) => ({ ...b, active: true, battleMode: 'ffa', autoDirector: true, mutualFire: true, killCamSlowMo: true }));
    setMode('play');
    showToast('MELEE DUEL: Ninja Katana vs Roblox Juara — Parry & Slow-Mo aktif!');
  }, [objects, terrain, spawnPropsFromSpecs, setObjects, deactivateAllModesExcept, setBattleSettings, setMode, showToast]);

  return {
    elimRace, setElimRace,
    handleStartObstacleChallenge, handleStartPoliceChase,
    handleStartEliminationRace, handleStartConvoyEscape, handleStartMeleeDuel,
  };
}
