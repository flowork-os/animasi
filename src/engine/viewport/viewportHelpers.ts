import type * as THREE from 'three';
import { createNaturalMotionState } from '../../sim/naturalMotion.ts';
import { sampleSurfaceHeight } from '../../sim/physics.ts';
import type { SpellingLayout } from '../../sim/spelling.ts';
import type { SceneObject, SpellingSettings, TerrainState, VisualSettings } from '../../sim/types.ts';
import { createVehicleChassisState, type VehicleChassisState } from '../../sim/vehicleDynamics.ts';
import type { ModelRig } from '../models.ts';
import { clearAdBillboardEntries, resetAdBillboardEntryPoses, syncAdBillboardEntries } from './adBillboardsSync.ts';
import type { NaturalAnimEntry } from './ambientObjectsStep.ts';
import { applyObjectsSync } from './objectSync.ts';
import type { RecordingControllerHandle } from './recordingController.ts';
import { buildSpellingLaneScene, clearSpellingLaneScene } from './spellingLaneBuilder.ts';
import { applyTerrainSync, type TerrainSyncState } from './terrainSync.ts';
import { rebuildTracksGroup } from './trackBuilder.ts';
import type { SimulatorViewportProps } from './types.ts';
import type { ViewportSceneBundle } from './viewportSceneSetup.ts';
import type { ViewportState } from './viewportState.ts';
import { applyVisualSettings } from './visualSync.ts';

export function createViewportHelpers(
  s: ViewportSceneBundle,
  st: ViewportState,
  getProps: () => SimulatorViewportProps,
  getRecordingController: () => RecordingControllerHandle | null,
  markObjectsDirty: () => void,
) {
  const sampleWorldGround = (t: TerrainState, objs: SceneObject[], x: number, z: number): number => {
    if (st.customMapGroup) {
      st.rayOrigin.set(x, 260, z);
      st.groundRaycaster.set(st.rayOrigin, st.rayDown);
      const hits = st.groundRaycaster.intersectObject(st.customMapGroup, true);
      if (hits.length > 0 && Number.isFinite(hits[0].point.y)) return hits[0].point.y;
    }
    return sampleSurfaceHeight(t, objs, x, z);
  };

  const clearAdBillboards = () => clearAdBillboardEntries(s.adBillboardsGroup, st.adBillboardEntries);
  const resetAdBillboardPoses = () => resetAdBillboardEntryPoses(st.adBillboardEntries);
  const syncAdBillboards = (force = false, activeSpellingLayout: SpellingLayout | null = null) => {
    const res = syncAdBillboardEntries(
      { adBillboardsGroup: s.adBillboardsGroup, adBillboardEntries: st.adBillboardEntries, getProps },
      { lastSig: st.lastAdBillboardSig, activeAdModeKey: st.activeAdModeKey, activeAdVideoFormat: st.activeAdVideoFormat },
      force,
      activeSpellingLayout,
    );
    st.lastAdBillboardSig = res.sig;
    st.activeAdModeKey = res.activeAdModeKey;
    st.activeAdVideoFormat = res.activeAdVideoFormat;
  };

  const isShortRecording = () => {
    const rs = getRecordingController()?.getState();
    return Boolean(rs?.mediaRecorder && rs.mediaRecorder.state === 'recording' && rs.recordAspect === '9:16');
  };

  const getChassisState = (id: string): VehicleChassisState => {
    let ch = st.chassisDynMap.get(id);
    if (!ch) {
      ch = createVehicleChassisState();
      st.chassisDynMap.set(id, ch);
    }
    return ch;
  };

  const hashPhaseSeed = (id: string): number => {
    let h = 0;
    for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0;
    return (Math.abs(h) % 97) * 0.13;
  };

  const getNaturalAnimEntry = (rig: ModelRig, seedKey: string): NaturalAnimEntry | null => {
    const cached = st.naturalAnimCache.get(rig.bodyGroup);
    if (cached) return cached;
    const pelvis = rig.bodyGroup.getObjectByName('nat_pelvis') ?? null;
    if (!pelvis) return null;
    let seed = 0;
    for (let i = 0; i < seedKey.length; i++) seed += seedKey.charCodeAt(i);
    const created: NaturalAnimEntry = {
      bones: {
        pelvis, spine: rig.bodyGroup.getObjectByName('nat_spine') ?? null, head: rig.bodyGroup.getObjectByName('nat_head') ?? null,
        thighL: rig.bodyGroup.getObjectByName('nat_thigh_l') ?? null, thighR: rig.bodyGroup.getObjectByName('nat_thigh_r') ?? null,
        shinL: rig.bodyGroup.getObjectByName('nat_shin_l') ?? null, shinR: rig.bodyGroup.getObjectByName('nat_shin_r') ?? null,
        footL: rig.bodyGroup.getObjectByName('nat_foot_l') ?? null, footR: rig.bodyGroup.getObjectByName('nat_foot_r') ?? null,
        upperArmL: rig.bodyGroup.getObjectByName('nat_upper_arm_l') ?? null, upperArmR: rig.bodyGroup.getObjectByName('nat_upper_arm_r') ?? null,
        forearmL: rig.bodyGroup.getObjectByName('nat_forearm_l') ?? null, forearmR: rig.bodyGroup.getObjectByName('nat_forearm_r') ?? null,
        propSwing: rig.bodyGroup.getObjectByName('nat_prop_swing') ?? null,
        tail1: rig.bodyGroup.getObjectByName('nat_tail_1') ?? null, tail2: rig.bodyGroup.getObjectByName('nat_tail_2') ?? null,
        foxTail1: rig.bodyGroup.getObjectByName('nat_fox_tail_1') ?? null, foxTail2: rig.bodyGroup.getObjectByName('nat_fox_tail_2') ?? null,
        earL: rig.bodyGroup.getObjectByName('nat_ear_l') ?? null, earR: rig.bodyGroup.getObjectByName('nat_ear_r') ?? null,
        pelvisBaseY: pelvis.position.y,
      },
      state: createNaturalMotionState(seed),
      lastTick: -1,
    };
    st.naturalAnimCache.set(rig.bodyGroup, created);
    return created;
  };

  const restoreSandboxHiddenObjects = () => {
    st.sandboxHiddenIds.forEach((id) => {
      const e = st.rigMap.get(id);
      if (e && !st.brokenSet.has(id) && !st.spellingHiddenIds.has(id) && id !== st.cockpitHiddenId) {
        e.rig.root.visible = e.meta.visible;
        e.shadowDisc.visible = e.meta.visible && e.meta.assetId !== 'road_strip';
      }
    });
    st.sandboxHiddenIds.clear();
  };

  const restoreSniperHiddenHero = () => {
    if (!st.battleHeroHiddenForSniperId) return;
    const prev = st.rigMap.get(st.battleHeroHiddenForSniperId);
    if (prev) {
      prev.rig.root.visible = prev.meta.visible && !st.brokenSet.has(st.battleHeroHiddenForSniperId);
      prev.shadowDisc.visible = prev.rig.root.visible && prev.meta.assetId !== 'road_strip';
    }
    st.battleHeroHiddenForSniperId = null;
  };

  const restoreCockpitHidden = () => {
    if (!st.cockpitHiddenId) return;
    const prev = st.rigMap.get(st.cockpitHiddenId);
    if (prev && !st.brokenSet.has(st.cockpitHiddenId) && !st.spellingHiddenIds.has(st.cockpitHiddenId) && !st.sandboxHiddenIds.has(st.cockpitHiddenId)) {
      prev.rig.root.visible = prev.meta.visible;
    }
    st.cockpitHiddenId = null;
  };

  const clearSpellingScene = () => {
    clearSpellingLaneScene({
      rigMap: st.rigMap, brokenSet: st.brokenSet, spellingHiddenIds: st.spellingHiddenIds,
      spellingRocketFiredSet: st.spellingRocketFiredSet, spellingBlastedSet: st.spellingBlastedSet,
      spellingGroup: s.spellingGroup, spellingGuideArrows: st.spellingGuideArrows,
      spellingLetterRigs: st.spellingLetterRigs,
    });
    st.spellingTargetRing = null;
    st.spellingLayout = null;
    st.spellingElapsed = 0;
    st.spellingLastHitCount = 0;
    st.spellingCelebrated = false;
    st.spellingYawInit = false;
    st.spellingCamInit = false;
    st.spellingBuildKey = '';
  };

  const rebuildSpellingLane = (cfg: SpellingSettings, terrainState: TerrainState, objs: SceneObject[]) => {
    clearSpellingScene();
    const built = buildSpellingLaneScene(
      {
        camera: s.camera, waterMesh: s.waterMesh, spellingGroup: s.spellingGroup,
        spellingGuideArrows: st.spellingGuideArrows, spellingLetterRigs: st.spellingLetterRigs,
        spellingHiddenIds: st.spellingHiddenIds, spellingRocketFiredSet: st.spellingRocketFiredSet,
        spellingBlastedSet: st.spellingBlastedSet, spellingCamLook: st.spellingCamLook,
        rigMap: st.rigMap, brokenSet: st.brokenSet, livingAgentMap: st.livingAgentMap,
        trafficAgentMap: st.trafficAgentMap, activeControlId: st.activeControlId,
        activeBiomeWaterBaseY: st.activeBiomeWaterBaseY, hashPhaseSeed, sampleWorldGround,
      },
      cfg, terrainState, objs, st.spellingLastArchetype,
    );
    if (!built) return;
    st.spellingLayout = built.layout;
    st.spellingLastArchetype = built.lastArchetype;
    st.spellingTargetRing = built.targetRing;
    st.spellingWordsCount = built.wordsCount;
    st.spellingWordIdx = built.wordIdx;
    st.spellingSmoothYaw = built.smoothYaw;
    st.spellingYawInit = built.yawInit;
    st.spellingCamInit = built.camInit;
    st.spellingBuildKey = built.buildKey;
  };

  const syncTerrain = (t: TerrainState) => {
    const ts: TerrainSyncState = {
      currentTerrainSize: st.currentTerrainSize, currentTerrainRes: st.currentTerrainRes,
      loadedCustomMapKey: st.loadedCustomMapKey, customMapGroup: st.customMapGroup,
      activeBiomeWaveAmp: st.activeBiomeWaveAmp, activeBiomeWaterBaseY: st.activeBiomeWaterBaseY,
      lastTerrainPresetKey: st.lastTerrainPresetKey, terrainBaseHeights: st.terrainBaseHeights,
      terrainBasePaint: st.terrainBasePaint,
    };
    applyTerrainSync(
      {
        scene: s.scene, camera: s.camera, controls: s.controls, terrainMesh: s.terrainMesh,
        terrainTex: s.terrainTex, horizonApron: s.horizonApron, waterMesh: s.waterMesh, waterMat: s.waterMat,
        borderTrunks: s.perimeterTrees.borderTrunks, borderCrowns: s.perimeterTrees.borderCrowns,
        cloudDeckGroup: s.sky.cloudDeckGroup, auroraGroup: s.sky.auroraGroup,
        fireflyPoints: s.sky.fireflyPoints, fireflyMat: s.sky.fireflyMat,
        neonPlanks: s.weatherNeon.neonPlanks, worldBillboardSmash: st.worldBillboardSmash,
        studioPropSmash: st.studioPropSmash, layoutPerimeterTrees: s.perimeterTrees.layoutPerimeterTrees,
        onPresetChanged: () => {
          st.dynMap.clear(); st.trafficAgentMap.clear(); st.runDistMap.clear(); st.actorAirHopMap.clear();
          st.smashFlyMap.clear(); st.knockbackMap.clear(); st.ballVelMap.clear(); st.fireStateMap.clear();
          st.damageMap.clear(); st.squashMap.clear(); st.battleSmoothYMap.clear(); st.battleRepelVelMap.clear();
          st.paintTunnelStateMap.clear(); st.boothCooldownMap.clear(); st.activeBoothCameraInfo = null;
          st.activeControlId = null; st.driverCharacterId = null; st.boardedVehicleId = null;
          markObjectsDirty();
        },
      },
      ts, t,
    );
    st.currentTerrainSize = ts.currentTerrainSize; st.currentTerrainRes = ts.currentTerrainRes;
    st.loadedCustomMapKey = ts.loadedCustomMapKey; st.customMapGroup = ts.customMapGroup as THREE.Group | null;
    st.activeBiomeWaveAmp = ts.activeBiomeWaveAmp; st.activeBiomeWaterBaseY = ts.activeBiomeWaterBaseY;
    st.lastTerrainPresetKey = ts.lastTerrainPresetKey; st.terrainBaseHeights = Array.from(ts.terrainBaseHeights);
    st.terrainBasePaint = Array.from(ts.terrainBasePaint);
  };

  const syncVisual = (v: VisualSettings, presetId: TerrainState['presetId']) => {
    applyVisualSettings({ renderer: s.renderer, canvas: s.canvas, scene: s.scene, sun: s.sun, hemi: s.hemi, nightSkyGroup: s.sky.nightSkyGroup, rigMap: st.rigMap }, v, presetId);
  };

  const rebuildTracks = (objs: SceneObject[], selectedId: string | null) => {
    rebuildTracksGroup(
      { tracksGroup: s.vfxPools.tracksGroup, terrain: getProps().terrain, loop: getProps().runSettings.loop, getWaypointNumberTex: s.waypointTexCache.getWaypointNumberTex },
      objs, selectedId,
    );
  };

  const syncObjects = (objs: SceneObject[], selectedId: string | null) => {
    applyObjectsSync(
      {
        scene: s.scene, rigMap: st.rigMap, dynMap: st.dynMap, runDistMap: st.runDistMap,
        runSmoothSpeedMap: st.runSmoothSpeedMap, runSmoothYawMap: st.runSmoothYawMap,
        brokenSet: st.brokenSet, sandboxHiddenIds: st.sandboxHiddenIds,
        actorAirHopMap: st.actorAirHopMap, knockbackMap: st.knockbackMap,
        contactShadowTex: s.selectionRings.contactShadowTex, selectionRing: s.selectionRings.selectionRing,
        waterMesh: s.waterMesh, getActiveBiomeWaterBaseY: () => st.activeBiomeWaterBaseY,
        getActiveControlId: () => st.activeControlId, setActiveControlId: (id) => { st.activeControlId = id; },
        getDriverCharacterId: () => st.driverCharacterId, getProps, rebuildTracks,
      },
      objs, selectedId,
    );
  };

  return {
    sampleWorldGround, clearAdBillboards, resetAdBillboardPoses, syncAdBillboards,
    isShortRecording, getChassisState, hashPhaseSeed, getNaturalAnimEntry,
    restoreSandboxHiddenObjects, restoreSniperHiddenHero, restoreCockpitHidden,
    clearSpellingScene, rebuildSpellingLane, syncTerrain, syncVisual, rebuildTracks, syncObjects,
  };
}

export type ViewportHelpers = ReturnType<typeof createViewportHelpers>;
