import * as THREE from 'three';
import { computeMonsterStompPose, resolveActorSurfaceY } from '../../sim/actorModes.ts';
import { isHeroCharacter, isMonsterAsset, isNinjaAsset } from '../../sim/battle.ts';
import { computeAircraftMotion, computeBoatMotion } from '../../sim/craftMotion.ts';
import type { VehicleDynState } from '../../sim/physics.ts';
import {
  sampleSpellingPath,
  shortestAngleDelta,
  type SpellingLayout,
  type SpellingTimelineState,
} from '../../sim/spelling.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { resolveVehicleProfile } from '../../sim/vehicleDynamics.ts';
import type { EngineAudioCandidate } from '../audio.ts';
import type { ModelRig } from '../models.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface SpellingRunnerPoseDeps {
  dynMap: Map<string, VehicleDynState>;
  waterMesh: { visible: boolean };
  hashPhaseSeed: (id: string) => number;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  animateRobloxWalkPose: (rig: ModelRig, id: string, speed: number, celebrating: boolean, isNinja: boolean) => void;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
}

export interface SpellingRunnerPoseState {
  spellingSmoothYaw: number;
  spellingYawInit: boolean;
  spellingLastTrailDust: number;
}

export function stepSpellingRunnerPose(
  deps: SpellingRunnerPoseDeps,
  state: SpellingRunnerPoseState,
  runner: SceneRigEntry,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  layout: SpellingLayout,
  tl: SpellingTimelineState,
  activeBiomeWaterBaseY: number,
  dt: number,
  clockElapsed: number,
): EngineAudioCandidate {
  runner.rig.root.visible = true;
  runner.shadowDisc.visible = true;
  const sp = sampleSpellingPath(layout, tl.driveDist);
  const gy = deps.sampleWorldGround(cur.terrain, objs, sp.x, sp.z);
  const elev = resolveActorSurfaceY({
    assetId: runner.meta.assetId,
    interaction: runner.meta.interaction,
    baseGroundY: gy,
    basePosY: runner.meta.position.y,
    waterVisible: deps.waterMesh.visible,
    waterBaseY: activeBiomeWaterBaseY,
    clockSec: clockElapsed,
    phaseSeed: deps.hashPhaseSeed(runner.meta.id),
    mode: 'spelling',
  });
  if (!state.spellingYawInit) {
    state.spellingSmoothYaw = sp.rotationY;
    state.spellingYawInit = true;
  } else {
    const yawAlpha = 1 - Math.exp(-10 * dt);
    state.spellingSmoothYaw += shortestAngleDelta(state.spellingSmoothYaw, sp.rotationY) * yawAlpha;
  }
  const fX = -Math.sin(state.spellingSmoothYaw);
  const fZ = -Math.cos(state.spellingSmoothYaw);
  const rX = Math.cos(state.spellingSmoothYaw);
  const rZ = -Math.sin(state.spellingSmoothYaw);
  const liveSpellSpeed = tl.phase !== 'celebrating' && !cur.runSettings.paused ? layout.speedMs : 0;

  runner.rig.root.position.set(sp.x, elev.y, sp.z);
  runner.rig.root.rotation.y = state.spellingSmoothYaw;

  if (isHeroCharacter(runner.meta)) {
    deps.animateRobloxWalkPose(
      runner.rig,
      runner.meta.id,
      liveSpellSpeed,
      tl.phase === 'celebrating',
      isNinjaAsset(runner.meta),
    );
  } else if (isMonsterAsset(runner.meta)) {
    const mp = computeMonsterStompPose(clockElapsed, liveSpellSpeed, deps.hashPhaseSeed(runner.meta.id), null);
    if (runner.rig.limbs.length >= 4) {
      runner.rig.limbs[0].rotation.x = mp.legLX;
      runner.rig.limbs[1].rotation.x = mp.legRX;
      runner.rig.limbs[2].rotation.x = mp.armLX;
      runner.rig.limbs[3].rotation.x = mp.armRX;
    }
    runner.rig.bodyGroup.position.y = mp.bodyY;
    runner.rig.bodyGroup.rotation.set(mp.bodyPitch, 0, mp.bodyRoll);
  } else if (runner.meta.interaction === 'character') {
    const amp = liveSpellSpeed > 0.25 ? 0.62 : 0.04;
    runner.rig.limbs.forEach((l, i) => {
      l.rotation.x = Math.sin(clockElapsed * 10 + i * Math.PI) * amp;
    });
    runner.rig.bodyGroup.position.y = liveSpellSpeed > 0.25 ? Math.abs(Math.sin(clockElapsed * 10)) * 0.12 : 0;
    runner.rig.bodyGroup.rotation.set(0, 0, 0);
  } else if (elev.isAirborne) {
    const yawRate = shortestAngleDelta(state.spellingSmoothYaw, sp.rotationY);
    const am = computeAircraftMotion({
      assetId: runner.meta.assetId,
      speed: liveSpellSpeed,
      basePitch: 0,
      baseRoll: -Math.max(-0.42, Math.min(0.42, yawRate * 0.85)),
      isFlown: true,
      altitudeAboveGround: elev.y - gy,
      clockSec: clockElapsed,
      phaseSeed: deps.hashPhaseSeed(runner.meta.id),
    });
    runner.rig.bodyGroup.rotation.set(am.pitch, 0, am.roll);
    runner.rig.bodyGroup.position.y = am.hoverOffsetY;
  } else if (runner.meta.assetId === 'kapal_laut') {
    const bm = computeBoatMotion({
      speed: liveSpellSpeed,
      basePitch: 0,
      baseRoll: 0,
      clockSec: clockElapsed,
      phaseSeed: deps.hashPhaseSeed(runner.meta.id),
    });
    runner.rig.bodyGroup.rotation.set(bm.pitch, 0, bm.roll);
    runner.rig.bodyGroup.position.y = bm.heaveY;
  } else {
    const gAhead = deps.sampleWorldGround(cur.terrain, objs, sp.x + fX * 1.8, sp.z + fZ * 1.8);
    const gBack = deps.sampleWorldGround(cur.terrain, objs, sp.x - fX * 1.8, sp.z - fZ * 1.8);
    const gRight = deps.sampleWorldGround(cur.terrain, objs, sp.x + rX * 1.2, sp.z + rZ * 1.2);
    const gLeft = deps.sampleWorldGround(cur.terrain, objs, sp.x - rX * 1.2, sp.z - rZ * 1.2);
    const targetPitch = Math.atan2(gAhead - gBack, 3.6);
    const yawRate = shortestAngleDelta(state.spellingSmoothYaw, sp.rotationY);
    const targetRoll = Math.atan2(gLeft - gRight, 2.4) * 0.65 - Math.max(-0.18, Math.min(0.18, yawRate * 0.32));
    runner.rig.bodyGroup.rotation.x += (targetPitch - runner.rig.bodyGroup.rotation.x) * (1 - Math.exp(-8 * dt));
    runner.rig.bodyGroup.rotation.z += (targetRoll - runner.rig.bodyGroup.rotation.z) * (1 - Math.exp(-8 * dt));
  }

  runner.shadowDisc.position.set(sp.x, gy + 0.05, sp.z);
  const runnerDyn = deps.dynMap.get(runner.meta.id);
  if (runnerDyn) {
    runnerDyn.position = { x: sp.x, y: elev.y, z: sp.z };
    runnerDyn.rotationY = state.spellingSmoothYaw;
    runnerDyn.speed = liveSpellSpeed;
  } else {
    deps.dynMap.set(runner.meta.id, {
      position: { x: sp.x, y: elev.y, z: sp.z },
      rotationY: state.spellingSmoothYaw,
      speed: liveSpellSpeed,
      steerAngle: 0,
      wheelSpin: 0,
      pitch: 0,
      roll: 0,
      verticalVel: 0,
    });
  }
  const isLiving = runner.meta.interaction === 'character' || runner.meta.interaction === 'animal';
  if (isLiving && !cur.runSettings.paused && tl.phase !== 'celebrating') {
    cur.audioEngine.tickMovementStep(
      runner.meta.assetId,
      liveSpellSpeed,
      Math.max(5, runner.meta.maxSpeed || 10),
      clockElapsed,
    );
  }
  if (tl.phase !== 'celebrating' && !cur.runSettings.paused) {
    const spellWheelR = resolveVehicleProfile(runner.meta.assetId).wheelRadius;
    runner.rig.wheels.forEach((w) => { w.rotation.x -= (layout.speedMs * dt) / spellWheelR; });
    if (clockElapsed - state.spellingLastTrailDust > 0.14) {
      state.spellingLastTrailDust = clockElapsed;
      const nextCol = layout.letters[tl.nextLetterIndex]?.color ?? '#facc15';
      const distBack = runner.meta.interaction === 'character' ? 0.6 : 2.4;
      const yOff = runner.meta.interaction === 'character' ? 0.14 : 0.35;
      deps.spawnBurst(new THREE.Vector3(sp.x - fX * distBack, gy + yOff, sp.z - fZ * distBack), nextCol, 2);
    }
  }
  return {
    assetId: runner.meta.assetId,
    soundClass: runner.meta.soundClass ?? 'truck',
    speedAbs: liveSpellSpeed,
    maxSpeed: Math.max(5, runner.meta.maxSpeed || 18),
    isCharacter: isLiving,
    worldPos: { x: sp.x, y: elev.y, z: sp.z },
  };
}
