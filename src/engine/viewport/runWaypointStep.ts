import * as THREE from 'three';
import { computeMonsterStompPose, resolveActorSurfaceY } from '../../sim/actorModes.ts';
import { isHeroCharacter, isMonsterAsset, isNinjaAsset } from '../../sim/battle.ts';
import { computeAircraftMotion, computeBoatMotion } from '../../sim/craftMotion.ts';
import { sampleTerrainNormal, sampleWaypointPath, type VehicleDynState } from '../../sim/physics.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { resolveVehicleProfile, stepVehicleChassis, type VehicleChassisState } from '../../sim/vehicleDynamics.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import { getWeaponForObject } from '../../sim/weapons.ts';
import type { EngineAudioCandidate } from '../audio.ts';
import type { ModelRig } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { NinjaSlashState } from './robloxWalkPoseStep.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface RunWaypointDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  paintTunnelStateMap: Map<string, { phase: string; phaseStartedAt: number }>;
  runSmoothSpeedMap: Map<string, number>;
  runSmoothYawMap: Map<string, number>;
  runDistMap: Map<string, number>;
  brokenSet: Set<string>;
  smashFlyMap: Map<string, unknown>;
  weaponCooldownMap: Map<string, number>;
  robloxRunTargetCooldownMap: Map<string, number>;
  robloxRecoilUntilMap: Map<string, number>;
  ninjaSlashMap: Map<string, NinjaSlashState>;
  waterMesh: { visible: boolean };
  weaponFx: WeaponVisualSystem;
  realisticVfx: RealisticVfxSystem;
  camera?: THREE.PerspectiveCamera;
  hashPhaseSeed: (id: string) => number;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  getChassisState: (id: string) => VehicleChassisState;
  animateRobloxWalkPose: (rig: ModelRig, id: string, speed: number, celebrating: boolean, isNinja: boolean) => void;
  triggerSmashLaunch: (oid: string, nx: number, nz: number, speed: number, isHeavy: boolean, speakEdu: boolean) => void;
  tourRunnerId?: string | null;
  tourSpeedMult?: number;
  tourWashWiggle?: number;
  tourJumpY?: number;
}

export function stepRunWaypoints(
  deps: RunWaypointDeps,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  activeBiomeWaterBaseY: number,
  dt: number,
  clockElapsed: number,
  autoRunEngineMovers: EngineAudioCandidate[],
): void {
  const otherVehiclesMovePref = cur.runSettings.autoTraffic ?? true;
  deps.rigMap.forEach((entry, id) => {
    if (entry.meta.waypoints.length < 2) return;
    const isChosenTourActor = Boolean(cur.spelling?.tourActorId && id === cur.spelling.tourActorId);
    if (!otherVehiclesMovePref && !entry.meta.isMainVehicle && !isChosenTourActor) {
      const ds = deps.dynMap.get(id);
      if (ds) ds.speed = 0;
      return;
    }
    let boothSpeedMult = 1;
    let isWashingNow = false;
    let washWiggleEnv = 0;
    deps.paintTunnelStateMap.forEach((bst, bkey) => {
      if (!bkey.startsWith(`${id}:`)) return;
      if (bst.phase === 'washing') {
        boothSpeedMult = 0;
        isWashingNow = true;
        const wDur = Math.max(1.2, cur.colorTunnelSettings?.washDurationSec ?? 2.3);
        const wT = Math.max(0, Math.min(1, (clockElapsed - bst.phaseStartedAt) / wDur));
        washWiggleEnv = Math.sin(wT * Math.PI);
      } else if (bst.phase === 'showcase') {
        boothSpeedMult = Math.min(boothSpeedMult, 0.42);
      }
    });
    if (deps.tourRunnerId && id === deps.tourRunnerId) {
      if (deps.tourSpeedMult !== undefined) {
        boothSpeedMult = deps.tourSpeedMult > 1 && boothSpeedMult === 1
          ? deps.tourSpeedMult
          : Math.min(boothSpeedMult, deps.tourSpeedMult);
      }
      if (deps.tourWashWiggle && deps.tourWashWiggle > 0.01) {
        isWashingNow = true;
        washWiggleEnv = Math.max(washWiggleEnv, deps.tourWashWiggle);
      }
    }
    const targetSpeed = cur.runSettings.speed * boothSpeedMult;
    const prevSmoothSpd = deps.runSmoothSpeedMap.get(id) ?? targetSpeed;
    const accelRate = targetSpeed < prevSmoothSpd ? 6.0 : 3.6;
    const effectiveSpeed = prevSmoothSpd + (targetSpeed - prevSmoothSpd) * (1 - Math.exp(-accelRate * dt));
    deps.runSmoothSpeedMap.set(id, Math.abs(effectiveSpeed) < 0.04 && targetSpeed === 0 ? 0 : effectiveSpeed);

    const prevDist = deps.runDistMap.get(id) ?? 0;
    const nextDist = prevDist + effectiveSpeed * dt;
    const sample = sampleWaypointPath(entry.meta.waypoints, nextDist, cur.runSettings.loop);
    deps.runDistMap.set(id, sample.finished && !cur.runSettings.loop ? prevDist : nextDist);

    const prevYaw = deps.runSmoothYawMap.get(id);
    let smoothYaw = sample.rotationY;
    if (prevYaw !== undefined) {
      const yawDiff = Math.atan2(Math.sin(sample.rotationY - prevYaw), Math.cos(sample.rotationY - prevYaw));
      smoothYaw = prevYaw + yawDiff * (1 - Math.exp(-9.5 * dt));
    }
    deps.runSmoothYawMap.set(id, smoothYaw);

    const baseGy = deps.sampleWorldGround(cur.terrain, objs, sample.x, sample.z);
    const runElev = resolveActorSurfaceY({
      assetId: entry.meta.assetId,
      interaction: entry.meta.interaction,
      baseGroundY: baseGy,
      basePosY: entry.meta.position.y,
      waterVisible: deps.waterMesh.visible,
      waterBaseY: activeBiomeWaterBaseY,
      clockSec: clockElapsed,
      phaseSeed: deps.hashPhaseSeed(id),
      mode: 'run',
    });
    const gy = runElev.y;
    entry.rig.root.position.set(sample.x, gy, sample.z);
    entry.rig.root.rotation.y = smoothYaw;
    entry.shadowDisc.position.set(sample.x, baseGy + 0.04, sample.z);
    const activeSpd = sample.finished && !cur.runSettings.loop ? 0 : effectiveSpeed;
    if (runElev.isAirborne) {
      const am = computeAircraftMotion({
        assetId: entry.meta.assetId, speed: activeSpd, basePitch: 0, baseRoll: 0, isFlown: true,
        altitudeAboveGround: gy - baseGy, clockSec: clockElapsed, phaseSeed: deps.hashPhaseSeed(id),
      });
      entry.rig.bodyGroup.rotation.set(am.pitch, 0, am.roll);
      entry.rig.bodyGroup.position.y = am.hoverOffsetY;
    } else if (entry.meta.assetId === 'kapal_laut') {
      const bm = computeBoatMotion({ speed: activeSpd, basePitch: 0, baseRoll: 0, clockSec: clockElapsed, phaseSeed: deps.hashPhaseSeed(id) });
      entry.rig.bodyGroup.rotation.set(bm.pitch, 0, bm.roll);
      entry.rig.bodyGroup.position.y = bm.heaveY;
    } else if (entry.meta.interaction === 'vehicle') {
      const rNorm = sampleTerrainNormal(cur.terrain, sample.x, sample.z);
      const ch = stepVehicleChassis(deps.getChassisState(id), {
        assetId: entry.meta.assetId, speed: activeSpd, yaw: sample.rotationY, groundY: gy,
        normal: rNorm, targetSteer: 0, clockSec: clockElapsed, dt, phaseSeed: deps.hashPhaseSeed(id),
      });
      entry.rig.bodyGroup.rotation.set(ch.pitch, 0, ch.roll);
      entry.rig.bodyGroup.position.y = ch.bodyOffsetY;
      entry.rig.wheels.forEach((w) => { w.rotation.x -= ch.wheelDelta; });
    } else {
      const wr = resolveVehicleProfile(entry.meta.assetId).wheelRadius;
      entry.rig.wheels.forEach((w) => { w.rotation.x -= (activeSpd * dt) / wr; });
    }
    if (isWashingNow && washWiggleEnv > 0.01) {
      entry.rig.bodyGroup.rotation.z += Math.sin(clockElapsed * 14) * 0.042 * washWiggleEnv;
      entry.rig.bodyGroup.position.y += Math.abs(Math.sin(clockElapsed * 9)) * 0.13 * washWiggleEnv;
    }
    if (deps.tourRunnerId && id === deps.tourRunnerId && deps.tourJumpY && deps.tourJumpY > 0.01) {
      entry.rig.bodyGroup.position.y += deps.tourJumpY;
      entry.rig.bodyGroup.rotation.x += Math.min(0.26, deps.tourJumpY * 0.06);
    }
    if (isHeroCharacter(entry.meta)) {
      deps.animateRobloxWalkPose(entry.rig, id, activeSpd, false, isNinjaAsset(entry.meta));
      const isEduModeRun =
        Boolean(cur.quizBanner) ||
        Boolean(cur.colorTunnelSettings?.active) ||
        cur.activeStudioSubMode === 'spell' ||
        cur.activeStudioSubMode === 'az' ||
        cur.activeStudioSubMode === 'shapes' ||
        cur.activeStudioSubMode === 'colors' ||
        cur.activeStudioSubMode === 'quiz';
      const lastBaz = deps.weaponCooldownMap.get(id) ?? -99;
      if (!isEduModeRun && activeSpd > 0.5 && clockElapsed - lastBaz >= 0.65) {
        const fX = -Math.sin(sample.rotationY);
        const fZ = -Math.cos(sample.rotationY);
        let bestTgt: { oid: string; pos: THREE.Vector3; dist: number } | null = null;
        deps.rigMap.forEach((cand, cid) => {
          if (cid === id || deps.brokenSet.has(cid) || deps.smashFlyMap.has(cid) || !cand.rig.root.visible) return;
          if (cand.meta.interaction !== 'destructible') return;
          if (clockElapsed - (deps.robloxRunTargetCooldownMap.get(cid) ?? -99) < 2.2) return;
          const dx = cand.rig.root.position.x - sample.x;
          const dz = cand.rig.root.position.z - sample.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 2.5 || dist > 22 || (dx * fX + dz * fZ) / dist < 0.62) return;
          if (!bestTgt || dist < bestTgt.dist) {
            bestTgt = { oid: cid, pos: cand.rig.root.position.clone().add(new THREE.Vector3(0, 1.4, 0)), dist };
          }
        });
        if (bestTgt) {
          const chosen = bestTgt as { oid: string; pos: THREE.Vector3; dist: number };
          deps.weaponCooldownMap.set(id, clockElapsed);
          deps.robloxRunTargetCooldownMap.set(chosen.oid, clockElapsed);
          const bazSpec = getWeaponForObject(entry.meta);
          if (bazSpec.mode === 'melee_slash') {
            deps.ninjaSlashMap.set(id, { startedAt: clockElapsed, duration: 0.34, flip: Math.random() < 0.5 });
            deps.weaponFx.spawnCrossSlash(chosen.pos, sample.rotationY, 4.4, '#ff4d00', 0.38, false);
            const isEntryEduActor = Boolean(entry.meta.isMainVehicle || (cur.spelling?.tourActorId && entry.meta.id === cur.spelling.tourActorId));
            deps.triggerSmashLaunch(chosen.oid, fX, fZ, Math.max(18, activeSpd * 1.4), false, isEntryEduActor);
            const wGain = deps.camera ? computeSpatialGain(deps.camera.position, chosen.pos, 'weapon') : 1;
            if (wGain > 0.02) cur.audioEngine.playWeaponFire(bazSpec.weaponId, { distanceScale: wGain });
          } else {
            deps.robloxRecoilUntilMap.set(id, clockElapsed + 0.3);
            const rX = Math.cos(sample.rotationY);
            const rZ = -Math.sin(sample.rotationY);
            const muzzlePos = new THREE.Vector3(sample.x + rX * 0.78 + fX * 2.15, gy + 2.12, sample.z + rZ * 0.78 + fZ * 2.15);
            const backPos = new THREE.Vector3(sample.x + rX * 0.78 - fX * 1.45, gy + 2.08, sample.z + rZ * 0.78 - fZ * 1.45);
            const dir = chosen.pos.clone().sub(muzzlePos).normalize();
            deps.weaponFx.spawnProjectile(muzzlePos, dir.multiplyScalar(Math.max(40, bazSpec.speed)), bazSpec, id, null);
            const wGain = deps.camera ? computeSpatialGain(deps.camera.position, muzzlePos, 'weapon') : 1;
            if (wGain > 0.02) cur.audioEngine.playWeaponFire(bazSpec.weaponId, { distanceScale: wGain });
            deps.realisticVfx.emitFlame(muzzlePos, 1.15, 0.7);
            deps.realisticVfx.emitSmoke(muzzlePos, '#e2e8f0', 4, 1.1, 0.5);
            deps.realisticVfx.emitFlame(backPos, 1.0, 0.55);
            deps.realisticVfx.emitSmoke(backPos, '#94a3b8', 5, 1.3, 0.6);
          }
        }
      }
    } else if (isMonsterAsset(entry.meta)) {
      const mp = computeMonsterStompPose(clockElapsed, activeSpd, deps.hashPhaseSeed(id), null);
      if (entry.rig.limbs.length >= 4) {
        entry.rig.limbs[0].rotation.x = mp.legLX;
        entry.rig.limbs[1].rotation.x = mp.legRX;
        entry.rig.limbs[2].rotation.x = mp.armLX;
        entry.rig.limbs[3].rotation.x = mp.armRX;
      }
      entry.rig.bodyGroup.position.y = mp.bodyY;
      entry.rig.bodyGroup.rotation.set(mp.bodyPitch, 0, mp.bodyRoll);
    } else if (entry.meta.interaction === 'character') {
      const amp = activeSpd > 0.25 ? 0.6 : 0.04;
      entry.rig.limbs.forEach((l, i) => { l.rotation.x = Math.sin(clockElapsed * 10 + i * Math.PI) * amp; });
    }
    const ds = deps.dynMap.get(id);
    if (ds) {
      ds.position = { x: sample.x, y: gy, z: sample.z };
      ds.rotationY = sample.rotationY;
      ds.speed = activeSpd;
    }
    if (activeSpd > 0.1) {
      autoRunEngineMovers.push({
        assetId: entry.meta.assetId,
        soundClass: entry.meta.soundClass ?? 'sedan',
        speedAbs: activeSpd,
        maxSpeed: Math.max(5, entry.meta.maxSpeed || 20),
        isCharacter: entry.meta.interaction === 'character' || entry.meta.interaction === 'animal',
        worldPos: { x: sample.x, y: gy, z: sample.z },
      });
      if (entry.meta.interaction === 'character' && cur.mode === 'play' && !cur.runSettings.paused) {
        cur.audioEngine.tickMovementStep(entry.meta.assetId, activeSpd, Math.max(5, entry.meta.maxSpeed || 12), clockElapsed);
      }
    }
  });
}
