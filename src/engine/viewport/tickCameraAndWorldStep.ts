import * as THREE from 'three';
import { parsePaintTunnelSpec } from '../../sim/colorTunnel.ts';
import { computeVehicleDent } from '../../sim/pluggable.ts';
import { stepAdProofOfPlaySampler } from './adProofOfPlayStep.ts';
import { stepAdZoomPass } from './adZoomStep.ts';
import { stepBattleCamera } from './battleCameraStep.ts';
import { stepEmergencyVehicles } from './emergencyVehiclesStep.ts';
import { stepLiveAutoCamera, stepSpellingCamera } from './liveAndSpellingCameraStep.ts';
import { stepMudAndCarWash, type FacilityEntry } from './mudAndCarWashStep.ts';
import { stepPaintTunnels, type PaintTunnelEntry } from './paintTunnelStep.ts';
import { stepPlayOrEditorCamera } from './playCameraStep.ts';
import { stepPlaygroundPhysics } from './playgroundPhysicsStep.ts';
import { stepProjectiles } from './projectileStep.ts';
import { stepSmashedPropsAndTrees } from './smashedPropsStep.ts';
import type { TickBattleResult } from './tickBattleStep.ts';
import type { TickEduResult } from './tickEduAndTraffic.ts';
import type { TickModeResult } from './tickModeAndSync.ts';
import type { TickPlayerResult } from './tickPlayerControlStep.ts';
import type { SimulatorViewportProps } from './types.ts';
import { stepVehicleDamageAndPools } from './vehicleDamageAndPoolsStep.ts';
import type { ViewportHelpers } from './viewportHelpers.ts';
import type { ViewportSceneBundle } from './viewportSceneSetup.ts';
import type { ViewportState } from './viewportState.ts';

export function runTickCameraAndWorld(
  s: ViewportSceneBundle,
  st: ViewportState,
  h: ViewportHelpers,
  isPointerBusy: () => boolean,
  cur: SimulatorViewportProps,
  modeRes: TickModeResult,
  eduRes: TickEduResult,
  battleRes: TickBattleResult,
  playerRes: TickPlayerResult,
  dt: number,
  clockElapsed: number,
) {
  const { objs, boundsHalf, activeModeProfile, destructibles, propCol, triggerSmashLaunch, playground } = modeRes;
  const { guessSoundActiveNow, shadowQuizActiveNow, colorModeActiveNow, garageMatchActiveNow, convoyOrderActiveNow, crashRaceActiveNow, escapeRunActiveNow, tugOfWarActiveNow, dominoChainActiveNow, squeezeGateActiveNow, fragileBridgeActiveNow, rescueTeamActiveNow, spellingActiveNow, spellingFocusEntry, spellingZoomFactor, primaryVehicleId, applyVehicleFireDamage } = eduRes;
  const { battleCfg, battleActiveNow, battleHeroEntry, battleHeroTargetEntry, battleHeroId } = battleRes;
  const { activeEntry, activeBasePitch, activeBaseRoll } = playerRes;
  const live = cur.liveSettings;

  if (st.adZoomApplied) {
    s.camera.position.copy(st.adZoomSavedPos);
    if (Math.abs(s.camera.fov - st.adZoomSavedFov) > 0.05) {
      s.camera.fov = st.adZoomSavedFov;
      s.camera.updateProjectionMatrix();
    }
    if (cur.mode === 'play' && cur.cameraMode === 'orbit') s.controls.target.copy(st.adZoomSavedLook);
    st.adZoomApplied = false;
  }
  st.frameBaseLookReady = false;
  st.frameAdZoomBlocked = false;

  const camSharedDeps = {
    camera: s.camera, controls: s.controls, rigMap: st.rigMap, fwdVec: st.fwd, rightVec: st.right,
    camDesired: st.camDesired, lookTarget: st.lookTarget, spellingCamLook: st.spellingCamLook,
    frameBaseLook: st.frameBaseLook, sampleWorldGround: h.sampleWorldGround, isShortRecording: h.isShortRecording,
  };
  if (guessSoundActiveNow || shadowQuizActiveNow || colorModeActiveNow || garageMatchActiveNow || convoyOrderActiveNow || crashRaceActiveNow || escapeRunActiveNow || tugOfWarActiveNow || dominoChainActiveNow || squeezeGateActiveNow || fragileBridgeActiveNow || rescueTeamActiveNow) {
    // Camera is owned by stage director for Tebak Suara! / Tebak Bayangan 3D / Belajar Warna / Parkir Garasi / Konvoi Rakit / Crash Race / Escape Run / Tarik Tambang / Domino Chain
  } else if (spellingActiveNow && spellingFocusEntry) {
    stepSpellingCamera(camSharedDeps, st, cur, objs, spellingFocusEntry, spellingZoomFactor, st.spellingWordIdx, dt, clockElapsed);
  } else if (battleActiveNow && battleHeroEntry && cur.cameraMode !== 'orbit') {
    stepBattleCamera(
      { ...camSharedDeps, scene: s.scene, brokenSet: st.brokenSet, adBillboardEntries: st.adBillboardEntries, sniperSightLine: s.sniperSightLine, sniperSightGeo: s.sniperSightGeo, battleCamLook: st.battleCamLook, restoreSniperHiddenHero: h.restoreSniperHiddenHero },
      st, cur, objs, battleCfg, battleHeroEntry, battleHeroTargetEntry,
      st.battleEffectiveCamPreset, st.battleActiveDirectorAngle, st.battleZoneCamAngle, dt,
    );
  } else if (live?.active && live.autoCamera) {
    stepLiveAutoCamera(camSharedDeps, st, cur, objs, live.camIntervalSec, dt, clockElapsed);
  } else {
    stepPlayOrEditorCamera(
      {
        scene: s.scene, camera: s.camera, controls: s.controls, sniperSightLine: s.sniperSightLine,
        fwdVec: st.fwd, rightVec: st.right, camDesired: st.camDesired, lookTarget: st.lookTarget,
        smoothedLookTarget: st.smoothedLookTarget, frameBaseLook: st.frameBaseLook,
        restoreCockpitHidden: h.restoreCockpitHidden, sampleWorldGround: h.sampleWorldGround,
        isShortRecording: h.isShortRecording,
      },
      st, cur, objs, activeEntry, st.activeBoothCameraInfo,
      st.adZoomOrbitDragging, isPointerBusy(), dt, clockElapsed,
    );
  }

  if (!guessSoundActiveNow && !shadowQuizActiveNow && !colorModeActiveNow && !garageMatchActiveNow && !convoyOrderActiveNow && !crashRaceActiveNow && !escapeRunActiveNow && !tugOfWarActiveNow && !dominoChainActiveNow && !squeezeGateActiveNow && !fragileBridgeActiveNow && !rescueTeamActiveNow) {
    stepAdZoomPass(
      {
        camera: s.camera, adBillboardEntries: st.adBillboardEntries, frameBaseLook: st.frameBaseLook,
        adZoomCamPos: st.adZoomCamPos, adZoomLookAt: st.adZoomLookAt, adZoomSavedPos: st.adZoomSavedPos,
        adZoomSavedLook: st.adZoomSavedLook, adZoomBlendedLook: st.adZoomBlendedLook,
        sampleWorldGround: h.sampleWorldGround, isShortRecording: h.isShortRecording,
      },
      st, cur, objs, battleActiveNow, battleHeroEntry, activeEntry,
      st.frameAdZoomBlocked, st.frameBaseLookReady, clockElapsed,
    );
  }

  stepSmashedPropsAndTrees(
    {
      rigMap: st.rigMap, ballVelMap: st.ballVelMap, smashFlyMap: st.smashFlyMap,
      brokenHomeMap: st.brokenHomeMap, brokenSet: st.brokenSet, brokenAtMap: st.brokenAtMap,
      treeToppleMap: st.treeToppleMap, worldBillboardSmash: st.worldBillboardSmash,
      studioPropSmash: st.studioPropSmash, adBillboardEntries: st.adBillboardEntries,
      neonPlanks: s.weatherNeon.neonPlanks, countingTowerGroup: s.eduStage.countingTowerGroup,
      birthdayGroup: s.birthday.birthdayGroup, borderTrunks: s.perimeterTrees.borderTrunks,
      borderCrowns: s.perimeterTrees.borderCrowns, getBorderTrees: () => s.perimeterTrees.getBorderTrees(),
      isBorderDirty: () => s.perimeterTrees.isDirty(), clearBorderDirty: () => s.perimeterTrees.clearDirty(),
      applyBorderTreeInstance: s.perimeterTrees.applyBorderTreeInstance,
      sampleWorldGround: h.sampleWorldGround, spawnBurst: s.vfxPools.spawnBurst,
      onPlayPop: () => cur.audioEngine.playPop(),
    },
    cur.terrain, objs, boundsHalf, dt, clockElapsed,
    activeModeProfile.id === 'edu_counting_drop', Boolean(cur.birthdaySettings?.active),
  );

  stepAdProofOfPlaySampler(
    st.adBillboardEntries, s.camera, cur.terrain, st.activeAdModeKey,
    st.activeAdVideoFormat, st.proofStore, st.proofCorner, st.adProofState, clockElapsed,
  );

  stepPlaygroundPhysics(
    {
      rigMap: st.rigMap, dynMap: st.dynMap, actorAirHopMap: st.actorAirHopMap, squashMap: st.squashMap,
      wobbleBridgeMap: st.wobbleBridgeMap, swingGateMap: st.swingGateMap,
      trampolineBounceMap: st.trampolineBounceMap, dominoFallMap: st.dominoFallMap,
      activeWashBayIds: st.activeWashBayIds, activePaintTunnelIds: st.activePaintTunnelIds,
      waterMesh: s.waterMesh, camera: s.camera, realisticVfx: s.realisticVfx,
      sampleWorldGround: h.sampleWorldGround, spawnBurst: s.vfxPools.spawnBurst,
      triggerDominoHit: playground.triggerDominoHit,
    },
    st, cur.terrain, objs, st.activeBiomeWaterBaseY, dt, clockElapsed,
  );

  stepVehicleDamageAndPools(
    {
      rigMap: st.rigMap, dynMap: st.dynMap, knockbackMap: st.knockbackMap, fireStateMap: st.fireStateMap,
      damageMap: st.damageMap, actorAirHopMap: st.actorAirHopMap, waterMesh: s.waterMesh,
      fireLights: s.vfxPools.fireLights, shockwaveMesh: s.vfxPools.shockwaveMesh,
      shockwaveMat: s.vfxPools.shockwaveMat, scorchPool: s.vfxPools.scorchPool,
      skidPool: s.vfxPools.skidPool, debrisPool: s.vfxPools.debrisPool, realisticVfx: s.realisticVfx,
      weaponFx: s.weaponFx, sampleWorldGround: h.sampleWorldGround,
      onPlayFireCrackle: () => cur.audioEngine.playFireCrackle(),
    },
    st, cur.terrain, objs, st.activeBiomeWaterBaseY, boundsHalf, dt, clockElapsed,
  );

  stepProjectiles(
    {
      rigMap: st.rigMap, dynMap: st.dynMap, battleAgentMap: st.battleAgentMap, battleStats: st.battleStats,
      detonatedBarrelIds: st.detonatedBarrelIds, brokenSet: st.brokenSet, coverStateMap: st.coverStateMap,
      fireStateMap: st.fireStateMap, ballVelMap: st.ballVelMap, knockbackMap: st.knockbackMap,
      smashFlyMap: st.smashFlyMap, borderTrunks: s.perimeterTrees.borderTrunks,
      getBorderTrees: () => s.perimeterTrees.getBorderTrees(), worldBillboardSmash: st.worldBillboardSmash,
      neonPlanks: s.weatherNeon.neonPlanks, adBillboardEntries: st.adBillboardEntries,
      countingTowerGroup: s.eduStage.countingTowerGroup, birthdayGroup: s.birthday.birthdayGroup,
      studioPropSmash: st.studioPropSmash, scorchPool: s.vfxPools.scorchPool, camera: s.camera,
      realisticVfx: s.realisticVfx, weaponFx: s.weaponFx, sampleWorldGround: h.sampleWorldGround,
      spawnBurst: s.vfxPools.spawnBurst, applyVehicleFireDamage,
      triggerTreeTopple: destructibles.triggerTreeTopple,
      triggerBorderTreeTopple: destructibles.triggerBorderTreeTopple,
      triggerWorldBillboardSmash: destructibles.triggerWorldBillboardSmash,
      triggerAdBillboardSmash: destructibles.triggerAdBillboardSmash,
      triggerStudioPropSmash: destructibles.triggerStudioPropSmash, triggerSmashLaunch,
      applyTerrainCraterAt: destructibles.applyTerrainCraterAt, blastWorldProps: propCol.blastWorldProps,
    },
    st, cur, objs, primaryVehicleId, battleHeroId, battleActiveNow, battleCfg, dt, clockElapsed,
  );

  const emRes = stepEmergencyVehicles(
    { rigMap: st.rigMap, dynMap: st.dynMap, damageMap: st.damageMap, fireStateMap: st.fireStateMap, camera: s.camera, realisticVfx: s.realisticVfx, manualWaterJetOrigin: st.manualWaterJetOrigin, manualWaterJetTarget: st.manualWaterJetTarget },
    cur, activeModeProfile, st.activeControlId, st.lastCrashSpot, st.manualWaterJetUntil, st.waterSprayTickAt, dt, clockElapsed,
  );
  st.waterSprayTickAt = emRes.waterSprayTickAt;

  st.activeWashBayIds.clear();
  st.activePaintTunnelIds.clear();
  const mudPuddles: FacilityEntry[] = [];
  const washBays: FacilityEntry[] = [];
  const paintTunnels: PaintTunnelEntry[] = [];
  st.rigMap.forEach((e, oid) => {
    if (!e.rig.root.visible || st.brokenSet.has(oid)) return;
    if (e.meta.assetId === 'mud_puddle') mudPuddles.push({ id: oid, entry: e });
    else if (e.meta.assetId === 'foam_car_wash') washBays.push({ id: oid, entry: e });
    else if (e.meta.assetId === 'color_tunnel') {
      const spec = parsePaintTunnelSpec(e.meta.decalText);
      if (spec) paintTunnels.push({ id: oid, spec, entry: e });
    }
  });

  st.activeBoothCameraInfo = stepPaintTunnels(
    { rigMap: st.rigMap, brokenSet: st.brokenSet, paintTunnelStateMap: st.paintTunnelStateMap, boothCooldownMap: st.boothCooldownMap, activePaintTunnelIds: st.activePaintTunnelIds, squashMap: st.squashMap, realisticVfx: s.realisticVfx, spawnBurst: s.vfxPools.spawnBurst },
    cur, paintTunnels, dt, clockElapsed,
  );

  const mcwState = { lastWashFxAt: st.lastWashFxAt, lastMudSplashAt: st.lastMudSplashAt, lastWashSoundAt: st.lastWashSoundAt, anyWaterJetActive: emRes.anyWaterJetActive };
  stepMudAndCarWash(
    { rigMap: st.rigMap, dynMap: st.dynMap, brokenSet: st.brokenSet, damageMap: st.damageMap, fireStateMap: st.fireStateMap, carWashStateMap: st.carWashStateMap, vehicleDirtMap: st.vehicleDirtMap, lastPaintedDirtMap: st.lastPaintedDirtMap, activeWashBayIds: st.activeWashBayIds, squashMap: st.squashMap, realisticVfx: s.realisticVfx },
    mcwState, cur, mudPuddles, washBays, dt, clockElapsed,
  );
  st.lastWashFxAt = mcwState.lastWashFxAt;
  st.lastMudSplashAt = mcwState.lastMudSplashAt;
  st.lastWashSoundAt = mcwState.lastWashSoundAt;
  if (!mcwState.anyWaterJetActive) s.realisticVfx.hideWaterJet();

  st.damageMap.forEach((dmg, vid) => {
    const entry = st.rigMap.get(vid);
    if (!entry || entry.meta.interaction !== 'vehicle') return;
    const dent = computeVehicleDent(dmg);
    entry.rig.bodyGroup.scale.set(dent.scaleX, dent.scaleY, dent.scaleZ);
    const isPlayerVeh = cur.mode === 'play' && entry.meta.id === st.activeControlId;
    if (!st.knockbackMap.has(vid) && !st.battleRagdollMap.has(vid)) {
      entry.rig.bodyGroup.rotation.set((isPlayerVeh ? activeBasePitch : 0) + dent.pitchOffset, 0, (isPlayerVeh ? activeBaseRoll : 0) + dent.rollOffset);
    }
    if (dmg >= 0.28 && clockElapsed - st.lastSmokeAt > 0.18) {
      st.lastSmokeAt = clockElapsed;
      s.realisticVfx.emitSmoke(
        new THREE.Vector3(entry.rig.root.position.x, entry.rig.root.position.y + 1.4, entry.rig.root.position.z),
        dmg >= 0.56 ? '#2d323a' : '#858f9e', 2, dmg >= 0.56 ? 1.1 : 0.88, dmg >= 0.56 ? 0.58 : 0.44,
      );
    }
  });

  if (st.cameraShake > 0.01) {
    s.camera.position.x += (Math.random() - 0.5) * st.cameraShake;
    s.camera.position.y += (Math.random() - 0.5) * st.cameraShake * 0.65;
    st.cameraShake *= Math.max(0, 1 - dt * 9.0);
  } else {
    st.cameraShake = 0;
  }
}
