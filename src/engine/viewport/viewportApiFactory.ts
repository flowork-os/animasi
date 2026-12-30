import type { RecordFormat, RecordResolution } from '../../sim/types.ts';
import { createCameraAndCaptureApi } from './cameraAndCaptureApi.ts';
import { fireActiveWeaponImpl } from './manualFireCore.ts';
import type { RecordingControllerHandle } from './recordingController.ts';
import type { SimulatorViewportHandle, SimulatorViewportProps } from './types.ts';
import { createVehicleInteraction } from './vehicleInteraction.ts';
import type { ViewportHelpers } from './viewportHelpers.ts';
import type { ViewportSceneBundle } from './viewportSceneSetup.ts';
import type { ViewportState } from './viewportState.ts';
import { resetRunVehiclesState, resetWorldDestructibles } from './worldResetApi.ts';

export interface ViewportSyncRefs {
  terrain: { dirty: boolean };
  objects: { dirty: boolean };
  visual: { dirty: boolean };
}

export function createViewportApi(
  container: HTMLDivElement,
  s: ViewportSceneBundle,
  st: ViewportState,
  h: ViewportHelpers,
  syncRefs: ViewportSyncRefs,
  getProps: () => SimulatorViewportProps,
  getRecordingController: () => RecordingControllerHandle | null,
): SimulatorViewportHandle {
  const cameraCaptureApi = createCameraAndCaptureApi({
    container,
    renderer: s.renderer,
    scene: s.scene,
    camera: s.camera,
    controls: s.controls,
    canvas: s.canvas,
    waterMesh: s.waterMesh,
    rigMap: st.rigMap,
    dynMap: st.dynMap,
    actorAirHopMap: st.actorAirHopMap,
    sandboxHiddenIds: st.sandboxHiddenIds,
    brokenSet: st.brokenSet,
    getActiveBiomeWaterBaseY: () => st.activeBiomeWaterBaseY,
    sampleWorldGround: h.sampleWorldGround,
    flushPendingSyncs: () => {
      const cur = getProps();
      if (syncRefs.terrain.dirty) {
        syncRefs.terrain.dirty = false;
        h.syncTerrain(cur.terrain);
        h.syncVisual(cur.visual, cur.terrain.presetId);
        h.rebuildTracks(cur.objects, cur.selectedId);
      }
      if (syncRefs.visual.dirty) {
        syncRefs.visual.dirty = false;
        h.syncVisual(cur.visual, cur.terrain.presetId);
      }
      if (syncRefs.objects.dirty) {
        syncRefs.objects.dirty = false;
        h.syncObjects(cur.objects, cur.selectedId);
      }
    },
    getProps,
  });

  const vehicleInteraction = createVehicleInteraction({
    rigMap: st.rigMap,
    dynMap: st.dynMap,
    battleAgentMap: st.battleAgentMap,
    damageMap: st.damageMap,
    fireStateMap: st.fireStateMap,
    vehicleDirtMap: st.vehicleDirtMap,
    lastPaintedDirtMap: st.lastPaintedDirtMap,
    carWashStateMap: st.carWashStateMap,
    realisticVfx: s.realisticVfx,
    getClockElapsed: () => st.clockElapsed,
    getActiveControlId: () => st.activeControlId,
    setActiveControlId: (id) => { st.activeControlId = id; },
    getDriverCharacterId: () => st.driverCharacterId,
    setDriverCharacterId: (id) => { st.driverCharacterId = id; },
    setBoardedVehicleId: (id) => { st.boardedVehicleId = id; },
    getProps,
  });

  return {
    ...cameraCaptureApi,
    resetDestructibles: () => {
      resetWorldDestructibles({
        rigMap: st.rigMap, dynMap: st.dynMap, brokenSet: st.brokenSet, brokenAtMap: st.brokenAtMap,
        smashFlyMap: st.smashFlyMap, brokenHomeMap: st.brokenHomeMap, treeToppleMap: st.treeToppleMap,
        dominoFallMap: st.dominoFallMap, wobbleBridgeMap: st.wobbleBridgeMap, swingGateMap: st.swingGateMap,
        trampolineBounceMap: st.trampolineBounceMap, actorAirHopMap: st.actorAirHopMap,
        fireStateMap: st.fireStateMap, damageMap: st.damageMap, vehicleDirtMap: st.vehicleDirtMap,
        lastPaintedDirtMap: st.lastPaintedDirtMap, carWashStateMap: st.carWashStateMap,
        activeWashBayIds: st.activeWashBayIds, vehiclePairCrashCooldown: st.vehiclePairCrashCooldown,
        battleAgentMap: st.battleAgentMap, runDistMap: st.runDistMap, trafficAgentMap: st.trafficAgentMap,
        shockwaveMesh: s.vfxPools.shockwaveMesh, realisticVfx: s.realisticVfx, weaponFx: s.weaponFx,
        scorchPool: s.vfxPools.scorchPool, skidPool: s.vfxPools.skidPool, debrisPool: s.vfxPools.debrisPool,
        perimeterTrees: s.perimeterTrees, worldBillboardSmash: st.worldBillboardSmash,
        studioPropSmash: st.studioPropSmash, neonPlanks: s.weatherNeon.neonPlanks,
        resetAdBillboardPoses: h.resetAdBillboardPoses,
        getTerrainBaseHeights: () => st.terrainBaseHeights,
        getTerrainBasePaint: () => st.terrainBasePaint,
        syncTerrain: h.syncTerrain,
        onResetRuntimeScalars: () => {
          st.shockwaveTimer = 0;
          st.manualWaterJetUntil = 0;
          st.slowMoState = { active: false, scale: 1, remainingSec: 0, durationSec: 1.25, timeScale: 1, targetPos: null };
          st.lastCrashSpot = null;
        },
        getProps,
      });
    },
    resetRunVehicles: () => {
      resetRunVehiclesState({
        rigMap: st.rigMap, dynMap: st.dynMap, runDistMap: st.runDistMap, trafficAgentMap: st.trafficAgentMap,
        fireStateMap: st.fireStateMap, damageMap: st.damageMap, vehicleDirtMap: st.vehicleDirtMap,
        lastPaintedDirtMap: st.lastPaintedDirtMap, carWashStateMap: st.carWashStateMap,
        activeWashBayIds: st.activeWashBayIds, getProps,
      });
    },
    repairActiveVehicle: vehicleInteraction.repairActiveVehicle,
    fireActiveWeapon: () => {
      const mfState = {
        cameraShake: st.cameraShake,
        manualWaterJetUntil: st.manualWaterJetUntil,
        manualWaterJetOrigin: st.manualWaterJetOrigin,
        manualWaterJetTarget: st.manualWaterJetTarget,
        battleHeroLastShotAt: st.battleHeroLastShotAt,
      };
      fireActiveWeaponImpl(
        {
          camera: s.camera, rigMap: st.rigMap, dynMap: st.dynMap, damageMap: st.damageMap,
          fireStateMap: st.fireStateMap, battleAgentMap: st.battleAgentMap, trafficAgentMap: st.trafficAgentMap,
          realisticVfx: s.realisticVfx, weaponFx: s.weaponFx, battleStats: st.battleStats,
          weaponCooldownMap: st.weaponCooldownMap, robloxRecoilUntilMap: st.robloxRecoilUntilMap,
          monsterSlamUntilMap: st.monsterSlamUntilMap, ninjaLeapMap: st.ninjaLeapMap,
          ninjaSlashMap: st.ninjaSlashMap, brokenSet: st.brokenSet,
        },
        mfState, getProps(), st.activeControlId, st.battleLockedTargetId, st.clockElapsed,
      );
      st.cameraShake = mfState.cameraShake;
      st.manualWaterJetUntil = mfState.manualWaterJetUntil;
      st.battleHeroLastShotAt = mfState.battleHeroLastShotAt;
    },
    switchActiveVehicle: vehicleInteraction.switchActiveVehicle,
    enterOrExitVehicle: vehicleInteraction.enterOrExitVehicle,
    toggleTrailerHitch: vehicleInteraction.toggleTrailerHitch,
    startVideoRecording: (aspect, resolution: RecordResolution = '1080p', customName, preferredFormat: RecordFormat = 'mp4') => {
      const rc = getRecordingController();
      return rc ? rc.startVideoRecording(aspect, resolution, customName, preferredFormat) : false;
    },
    stopVideoRecording: () => { getRecordingController()?.stopVideoRecording(); },
    startLayerRecording: () => {
      st.layerFrames = [];
      st.layerStartElapsed = st.clockElapsed;
      st.isRecordingLayer = true;
      getProps().onToast('Merekam gerakan kendaraan (Layer)...');
    },
    stopLayerRecording: () => {
      st.isRecordingLayer = false;
      if (st.layerFrames.length < 2 || !st.activeControlId) return null;
      const active = st.rigMap.get(st.activeControlId);
      if (!active) return null;
      const dur = st.layerFrames[st.layerFrames.length - 1].t;
      return {
        id: `layer_${Date.now().toString(36)}`,
        name: `${active.meta.name} (${dur.toFixed(1)}d)`,
        assetId: active.meta.assetId,
        color: active.meta.color,
        duration: dur,
        frames: st.layerFrames,
      };
    },
    getObjectsLiveSnapshot: () => Array.from(st.rigMap.values()).map((e) => ({
      ...e.meta,
      position: {
        x: Number(e.rig.root.position.x.toFixed(2)),
        y: Number(e.rig.root.position.y.toFixed(2)),
        z: Number(e.rig.root.position.z.toFixed(2)),
      },
      rotationY: e.rig.root.rotation.y,
    })),
  };
}
