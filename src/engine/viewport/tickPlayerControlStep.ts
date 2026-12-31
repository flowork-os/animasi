import * as THREE from 'three';
import { VEHICLE_JUMP_IMPULSE, stepAircraftKinematics, stepGroundJump, stepVehicleKinematics, type VehicleDynState } from '../../sim/physics.ts';
import type { EngineAudioCandidate } from '../audio.ts';
import { stepAntiStuckAndDayNight } from './antiStuckAndDayNightStep.ts';
import type { KeyboardControllerHandle } from './keyboardController.ts';
import { stepPlayerCharacter } from './playerCharacterStep.ts';
import { stepPlayerCollisions } from './playerCollisionsCore.ts';
import { stepPlayerVehiclePoseLightsAndFx } from './playerVehiclePoseStep.ts';
import type { TickBattleResult } from './tickBattleStep.ts';
import type { TickEduResult } from './tickEduAndTraffic.ts';
import type { TickModeResult } from './tickModeAndSync.ts';
import { stepTrailersAndPrompts } from './trailerAndPromptsStep.ts';
import type { SimulatorViewportProps } from './types.ts';
import type { ViewportHelpers } from './viewportHelpers.ts';
import type { ViewportSceneBundle } from './viewportSceneSetup.ts';
import type { ViewportState } from './viewportState.ts';

export function runTickPlayerControl(
  s: ViewportSceneBundle,
  st: ViewportState,
  h: ViewportHelpers,
  keyboardCtrl: Pick<KeyboardControllerHandle, 'keys' | 'consumePendingSpaceJump'>,
  cur: SimulatorViewportProps,
  modeRes: TickModeResult,
  eduRes: TickEduResult,
  battleRes: TickBattleResult,
  dt: number,
  clockElapsed: number,
) {
  const { objs, boundsHalf, destructibles, propCol, triggerSmashLaunch, playground } = modeRes;
  const { animateRobloxWalkPose, guessSoundActiveNow, shadowQuizActiveNow, colorModeActiveNow, garageMatchActiveNow, convoyOrderActiveNow, crashRaceActiveNow, escapeRunActiveNow, tugOfWarActiveNow, dominoChainActiveNow, squeezeGateActiveNow, fragileBridgeActiveNow, rescueTeamActiveNow, spellingActiveNow, quizAutoActiveNow, primaryVehicleId, applyVehicleFireDamage } = eduRes;
  const { battleCfg, battleActiveNow } = battleRes;
  const { keys } = keyboardCtrl;

  stepAntiStuckAndDayNight(
    { scene: s.scene, sun: s.sun, hemi: s.hemi, rigMap: st.rigMap, dynMap: st.dynMap, stuckTimerMap: st.stuckTimerMap, runDistMap: st.runDistMap, paintTunnelStateMap: st.paintTunnelStateMap, sampleWorldGround: h.sampleWorldGround },
    cur, objs, boundsHalf, dt, clockElapsed,
  );

  const activeEntry = st.activeControlId ? st.rigMap.get(st.activeControlId) : undefined;
  let canEnterName: string | null = null;
  let canExitName: string | null = null;
  let canHitch = false;
  let isHitched = false;
  let activeBasePitch = 0;
  let activeBaseRoll = 0;
  let manualEngineCandidate: EngineAudioCandidate | null = null;

  const manualBattleActive = Boolean(battleActiveNow && battleCfg?.manualControl);
  const heroBattleRespawning =
    manualBattleActive && activeEntry
      ? (st.battleAgentMap.get(activeEntry.meta.id)?.respawnAt ?? null) !== null
      : false;

  if (!guessSoundActiveNow && !shadowQuizActiveNow && !colorModeActiveNow && !garageMatchActiveNow && !convoyOrderActiveNow && !crashRaceActiveNow && !escapeRunActiveNow && !tugOfWarActiveNow && !dominoChainActiveNow && !squeezeGateActiveNow && !fragileBridgeActiveNow && !rescueTeamActiveNow && !spellingActiveNow && !quizAutoActiveNow && (!battleActiveNow || manualBattleActive) && !heroBattleRespawning && cur.mode === 'play' && activeEntry) {
    const isAircraft = activeEntry.meta.interaction === 'aircraft';
    const isCharacter = activeEntry.meta.interaction === 'character';
    const isVehicle = activeEntry.meta.interaction === 'vehicle';

    const ds = st.dynMap.get(activeEntry.meta.id) ?? {
      position: { ...activeEntry.rig.root.position },
      rotationY: activeEntry.rig.root.rotation.y,
      speed: 0, steerAngle: 0, wheelSpin: 0, pitch: 0, roll: 0, verticalVel: 0,
    };

    const kThrottle = (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
    const kSteer = (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0) - (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0);
    const kAscend =
      (keys.has('Space') || keys.has('PageUp') ? 1 : 0) -
      (keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('ControlLeft') || keys.has('ControlRight') ||
        keys.has('KeyC') || keys.has('KeyQ') || keys.has('KeyZ') || keys.has('PageDown') ? 1 : 0);

    const input = {
      throttle: Math.max(-1, Math.min(1, kThrottle + cur.touchInput.throttle)),
      steer: Math.max(-1, Math.min(1, kSteer + cur.touchInput.steer)),
      brake: cur.touchInput.brake,
      ascend: Math.max(-1, Math.min(1, kAscend + cur.touchInput.ascend)),
    };

    const isRunControllingActive =
      cur.runSettings.active && !cur.runSettings.paused &&
      (activeEntry.meta.waypoints.length >= 2 || (Boolean(activeEntry.meta.isMainVehicle) && (cur.runSettings.autoTraffic ?? true))) &&
      Math.abs(input.throttle) < 0.05;

    if (!isRunControllingActive) {
      let nextState: VehicleDynState;
      const groundY = h.sampleWorldGround(cur.terrain, objs, ds.position.x, ds.position.z);

      if (isAircraft) {
        nextState = stepAircraftKinematics(ds, input, activeEntry.meta.maxSpeed, groundY, cur.hoverActive, dt, boundsHalf);
      } else if (isCharacter) {
        nextState = stepPlayerCharacter(
          {
            rigMap: st.rigMap, dynMap: st.dynMap, damageMap: st.damageMap, ninjaLeapMap: st.ninjaLeapMap,
            knockbackMap: st.knockbackMap, ballVelMap: st.ballVelMap, realisticVfx: s.realisticVfx,
            weaponFx: s.weaponFx, keys, consumePendingSpaceJump: () => keyboardCtrl.consumePendingSpaceJump(),
            hashPhaseSeed: h.hashPhaseSeed, sampleWorldGround: h.sampleWorldGround, animateRobloxWalkPose,
            spawnBurst: s.vfxPools.spawnBurst, triggerTreeTopple: destructibles.triggerTreeTopple,
            triggerSmashLaunch, blastWorldProps: propCol.blastWorldProps,
          },
          st, cur, objs, activeEntry, ds, input, boundsHalf, dt, clockElapsed,
        );
      } else {
        nextState = stepVehicleKinematics(ds, input, activeEntry.meta.maxSpeed, dt, boundsHalf);
        const nyRaw = h.sampleWorldGround(cur.terrain, objs, nextState.position.x, nextState.position.z);
        const isBoatOnWater = activeEntry.meta.assetId === 'kapal_laut' && s.waterMesh.visible && nyRaw < st.activeBiomeWaterBaseY;
        const targetGroundY = isBoatOnWater ? st.activeBiomeWaterBaseY - 0.12 : nyRaw;
        const wantVehJump = keyboardCtrl.consumePendingSpaceJump() || keys.has('Space');
        const vehJump = stepGroundJump(ds.position.y, targetGroundY, ds.verticalVel, wantVehJump, dt, VEHICLE_JUMP_IMPULSE);
        nextState.position.y = vehJump.y;
        nextState.verticalVel = vehJump.verticalVel;
        if (vehJump.justJumped) {
          cur.audioEngine.playBoing();
          s.realisticVfx.emitSmoke(new THREE.Vector3(nextState.position.x, targetGroundY + 0.28, nextState.position.z), isBoatOnWater ? '#e0f2fe' : '#cbd5e1', 6, 1.05, 0.4);
        } else if (vehJump.justLanded) {
          s.realisticVfx.emitSmoke(new THREE.Vector3(nextState.position.x, targetGroundY + 0.28, nextState.position.z), isBoatOnWater ? '#e0f2fe' : '#cbd5e1', 8, 1.25, 0.45);
          st.cameraShake = Math.max(st.cameraShake, 0.16);
        }
        activeEntry.shadowDisc.scale.setScalar(vehJump.heightAboveGround > 0.15 ? Math.max(0.42, 1 - vehJump.heightAboveGround * 0.085) : 1);
        if (activeEntry.meta.assetId === 'kapal_laut' && Math.abs(nextState.speed) > 0.8 && vehJump.grounded && clockElapsed - st.boatWakeTickAt > 0.09) {
          st.boatWakeTickAt = clockElapsed;
          const sternX = nextState.position.x + Math.sin(nextState.rotationY) * 3.85;
          const sternZ = nextState.position.z + Math.cos(nextState.rotationY) * 3.85;
          s.realisticVfx.emitMist(new THREE.Vector3(sternX, nextState.position.y + 0.22, sternZ), '#e0f2fe', 3, 1.35);
        }
      }

      st.dynMap.set(activeEntry.meta.id, nextState);
      const pvState = {
        tireBurstTickAt: st.tireBurstTickAt, skidTickAt: st.skidTickAt, skidIdx: st.skidIdx,
        lastSampleRecord: st.lastSampleRecord, activeBasePitch, activeBaseRoll, manualEngineCandidate,
      };
      stepPlayerVehiclePoseLightsAndFx(
        {
          damageMap: st.damageMap, waterMesh: s.waterMesh, skidPool: s.vfxPools.skidPool,
          realisticVfx: s.realisticVfx, hashPhaseSeed: h.hashPhaseSeed,
          sampleWorldGround: h.sampleWorldGround, getChassisState: h.getChassisState,
        },
        pvState, cur, objs, activeEntry, nextState, input, isAircraft, isVehicle, isCharacter,
        st.isRecordingLayer, st.layerStartElapsed, st.layerFrames, dt, clockElapsed,
      );
      st.tireBurstTickAt = pvState.tireBurstTickAt;
      st.skidTickAt = pvState.skidTickAt;
      st.skidIdx = pvState.skidIdx;
      st.lastSampleRecord = pvState.lastSampleRecord;
      activeBasePitch = pvState.activeBasePitch;
      activeBaseRoll = pvState.activeBaseRoll;
      manualEngineCandidate = pvState.manualEngineCandidate;

      stepPlayerCollisions(
        {
          rigMap: st.rigMap, dynMap: st.dynMap, brokenSet: st.brokenSet, smashFlyMap: st.smashFlyMap,
          treeToppleMap: st.treeToppleMap, gateCooldownMap: st.gateCooldownMap,
          robloxPunchCooldownMap: st.robloxPunchCooldownMap, robloxPunchUntilMap: st.robloxPunchUntilMap,
          ballVelMap: st.ballVelMap, ballVoiceCooldownMap: st.ballVoiceCooldownMap,
          knockbackMap: st.knockbackMap, realisticVfx: s.realisticVfx,
          handleColorTunnelPass: playground.handleColorTunnelPass,
          handleColorGaragePass: playground.handleColorGaragePass,
          handlePlaygroundInteraction: playground.handlePlaygroundInteraction,
          triggerTreeTopple: destructibles.triggerTreeTopple, triggerSmashLaunch,
          applyVehicleFireDamage, collideActorWithWorldProps: propCol.collideActorWithWorldProps,
          spawnBurst: s.vfxPools.spawnBurst, triggerPartyEffects: s.vfxPools.triggerPartyEffects,
        },
        st, cur, activeEntry, nextState, primaryVehicleId, isAircraft, isVehicle, clockElapsed,
      );
    }

    const tpRes = stepTrailersAndPrompts(
      { rigMap: st.rigMap, dynMap: st.dynMap, hashPhaseSeed: h.hashPhaseSeed, getChassisState: h.getChassisState },
      cur, activeEntry, isCharacter, isVehicle, isAircraft, st.driverCharacterId, dt, clockElapsed,
    );
    canEnterName = tpRes.canEnterName;
    canExitName = tpRes.canExitName;
    canHitch = tpRes.canHitch;
    isHitched = tpRes.isHitched;
  }

  return { activeEntry, canEnterName, canExitName, canHitch, isHitched, activeBasePitch, activeBaseRoll, manualEngineCandidate };
}

export type TickPlayerResult = ReturnType<typeof runTickPlayerControl>;
