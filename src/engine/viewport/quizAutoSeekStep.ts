import * as THREE from 'three';
import { resolveActorSurfaceY, resolveTourMainActor } from '../../sim/actorModes.ts';
import { isHeroCharacter, isNinjaAsset } from '../../sim/battle.ts';
import { computeAircraftMotion, computeBoatMotion } from '../../sim/craftMotion.ts';
import { stepQuizAutoSeek } from '../../sim/edu.ts';
import { sampleTerrainNormal, type VehicleDynState } from '../../sim/physics.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { stepVehicleChassis, type VehicleChassisState } from '../../sim/vehicleDynamics.ts';
import type { EngineAudioCandidate } from '../audio.ts';
import type { ModelRig } from '../models.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface QuizAutoSeekDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  knockbackMap: Map<
    string,
    { vx: number; vy: number; vz: number; yOff: number; spinX: number; spinZ: number; recoverAt: number; cooldownUntil: number }
  >;
  waterMesh: { visible: boolean };
  hashPhaseSeed: (id: string) => number;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  getChassisState: (id: string) => VehicleChassisState;
  animateRobloxWalkPose: (rig: ModelRig, id: string, speed: number, celebrating: boolean, isNinja: boolean) => void;
  triggerSmashLaunch: (oid: string, nx: number, nz: number, speed: number, isHeavy: boolean, speakEdu: boolean) => void;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
  triggerPartyEffects: (pos: THREE.Vector3, rainbow?: boolean) => void;
}

export interface QuizAutoSeekState {
  activeControlId: string | null;
  quizHitSentForId: string | null;
}

export function stepQuizAutoSeekFrame(
  deps: QuizAutoSeekDeps,
  state: QuizAutoSeekState,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  activeModeProfileId: string,
  spellingActiveNow: boolean,
  activeBiomeWaterBaseY: number,
  boundsHalf: number,
  dt: number,
  clockElapsed: number,
  autoRunEngineMovers: EngineAudioCandidate[],
): boolean {
  const quizTargetObjId = cur.quizTargetId ?? null;
  const quizAutoActiveNow = Boolean(
    activeModeProfileId === 'edu_quiz' &&
    cur.mode === 'play' &&
    quizTargetObjId &&
    !spellingActiveNow &&
    !cur.battleSettings?.active &&
    !cur.runSettings.paused,
  );
  if (!quizTargetObjId) {
    state.quizHitSentForId = null;
  }
  if (!quizAutoActiveNow || !quizTargetObjId) return quizAutoActiveNow;

  const tourObj = resolveTourMainActor(cur.objects, cur.spelling?.tourActorId);
  const runnerId =
    (tourObj && deps.rigMap.has(tourObj.id) ? tourObj.id : null) ??
    (state.activeControlId && deps.rigMap.has(state.activeControlId) ? state.activeControlId : null);
  const runner = runnerId ? deps.rigMap.get(runnerId) : undefined;
  const targetEntry = deps.rigMap.get(quizTargetObjId);
  if (!runner || !targetEntry) return quizAutoActiveNow;

  state.activeControlId = runner.meta.id;
  const waitingForNext = state.quizHitSentForId === quizTargetObjId;
  const rRad = Math.max(runner.meta.halfExtents.x, runner.meta.halfExtents.z, 1.0) * runner.meta.scale;
  const tRad = Math.max(targetEntry.meta.halfExtents.x, targetEntry.meta.halfExtents.z, 1.0) * targetEntry.meta.scale;
  const cruiseSpeed = Math.max(10, Math.min(20, cur.runSettings.speed || 13));
  const step = stepQuizAutoSeek({
    runnerX: runner.rig.root.position.x,
    runnerZ: runner.rig.root.position.z,
    runnerYaw: runner.rig.root.rotation.y,
    targetX: targetEntry.rig.root.position.x,
    targetZ: targetEntry.rig.root.position.z,
    hitRadius: rRad + tRad + 1.1,
    cruiseSpeed: waitingForNext ? 0 : cruiseSpeed,
    dt,
    clockSec: clockElapsed,
  });
  const nextX = waitingForNext
    ? runner.rig.root.position.x
    : Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, step.x));
  const nextZ = waitingForNext
    ? runner.rig.root.position.z
    : Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, step.z));
  const baseGy = deps.sampleWorldGround(cur.terrain, objs, nextX, nextZ);
  const runElev = resolveActorSurfaceY({
    assetId: runner.meta.assetId,
    interaction: runner.meta.interaction,
    baseGroundY: baseGy,
    basePosY: runner.meta.position.y,
    waterVisible: deps.waterMesh.visible,
    waterBaseY: activeBiomeWaterBaseY,
    clockSec: clockElapsed,
    phaseSeed: deps.hashPhaseSeed(runner.meta.id),
    mode: 'play',
  });
  const gy = runElev.y;
  const activeSpd = waitingForNext ? 0 : step.speed;
  runner.rig.root.position.set(nextX, gy, nextZ);
  runner.rig.root.rotation.y = waitingForNext ? runner.rig.root.rotation.y : step.yaw;
  runner.shadowDisc.position.set(nextX, baseGy + 0.04, nextZ);
  const prevDyn = deps.dynMap.get(runner.meta.id);
  deps.dynMap.set(runner.meta.id, {
    position: { x: nextX, y: gy, z: nextZ },
    rotationY: runner.rig.root.rotation.y,
    speed: activeSpd,
    steerAngle: 0,
    wheelSpin: (prevDyn?.wheelSpin ?? 0) + activeSpd * dt,
    pitch: 0,
    roll: 0,
    verticalVel: 0,
  });
  if (activeSpd > 0.1) {
    autoRunEngineMovers.push({
      assetId: runner.meta.assetId,
      soundClass: runner.meta.soundClass ?? 'sedan',
      speedAbs: activeSpd,
      maxSpeed: Math.max(5, runner.meta.maxSpeed || cruiseSpeed),
      isCharacter: runner.meta.interaction === 'character' || runner.meta.interaction === 'animal',
      worldPos: { x: nextX, y: gy, z: nextZ },
    });
    if ((runner.meta.interaction === 'character' || runner.meta.interaction === 'animal') && cur.mode === 'play' && !cur.runSettings.paused) {
      cur.audioEngine.tickMovementStep(runner.meta.assetId, activeSpd, Math.max(5, runner.meta.maxSpeed || 12), clockElapsed);
    }
  }
  if (runElev.isAirborne) {
    const am = computeAircraftMotion({
      assetId: runner.meta.assetId,
      speed: activeSpd,
      basePitch: 0,
      baseRoll: 0,
      isFlown: true,
      altitudeAboveGround: gy - baseGy,
      clockSec: clockElapsed,
      phaseSeed: deps.hashPhaseSeed(runner.meta.id),
    });
    runner.rig.propellers.forEach((pr, idx) => {
      const rate = idx === 0 ? am.mainPropRate : am.tailPropRate || am.mainPropRate;
      if (runner.meta.assetId === 'helicopter' && idx === 0) pr.rotation.y += dt * rate;
      else pr.rotation.z += dt * rate;
    });
    runner.rig.bodyGroup.rotation.set(am.pitch, 0, am.roll);
    runner.rig.bodyGroup.position.y = am.hoverOffsetY;
  } else if (runner.meta.assetId === 'kapal_laut') {
    const bm = computeBoatMotion({ speed: activeSpd, basePitch: 0, baseRoll: 0, clockSec: clockElapsed, phaseSeed: deps.hashPhaseSeed(runner.meta.id) });
    runner.rig.bodyGroup.rotation.set(bm.pitch, 0, bm.roll);
    runner.rig.bodyGroup.position.y = bm.heaveY;
  } else if (runner.meta.interaction === 'vehicle') {
    const rNorm = sampleTerrainNormal(cur.terrain, nextX, nextZ);
    const ch = stepVehicleChassis(deps.getChassisState(runner.meta.id), {
      assetId: runner.meta.assetId, speed: activeSpd, yaw: runner.rig.root.rotation.y, groundY: gy,
      normal: rNorm, targetSteer: 0, clockSec: clockElapsed, dt, phaseSeed: deps.hashPhaseSeed(runner.meta.id),
    });
    runner.rig.bodyGroup.rotation.set(ch.pitch, 0, ch.roll);
    runner.rig.bodyGroup.position.y = ch.bodyOffsetY;
    runner.rig.wheels.forEach((w) => { w.rotation.x -= ch.wheelDelta; });
  }
  if (isHeroCharacter(runner.meta)) {
    deps.animateRobloxWalkPose(runner.rig, runner.meta.id, activeSpd, false, isNinjaAsset(runner.meta));
  }
  if (step.arrived && state.quizHitSentForId !== quizTargetObjId) {
    state.quizHitSentForId = quizTargetObjId;
    if (targetEntry.meta.interaction === 'destructible') {
      deps.triggerSmashLaunch(quizTargetObjId, step.dirX, step.dirZ, Math.max(16, cruiseSpeed), false, true);
    } else if (targetEntry.meta.interaction === 'animal') {
      deps.knockbackMap.set(quizTargetObjId, {
        vx: step.dirX * 10, vy: 9.5, vz: step.dirZ * 10, yOff: 0, spinX: 6.5, spinZ: 4.5,
        recoverAt: clockElapsed + 2.2, cooldownUntil: clockElapsed + 3.0,
      });
      deps.spawnBurst(targetEntry.rig.root.position, '#fef08a', 14);
      cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
      deps.triggerPartyEffects(targetEntry.rig.root.position, true);
      cur.onQuizHit?.(quizTargetObjId);
    } else {
      cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
      deps.triggerPartyEffects(targetEntry.rig.root.position, true);
      cur.onQuizHit?.(quizTargetObjId);
    }
  }
  return quizAutoActiveNow;
}
