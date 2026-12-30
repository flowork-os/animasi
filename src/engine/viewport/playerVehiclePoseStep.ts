import * as THREE from 'three';
import { computeAircraftMotion, computeBoatMotion } from '../../sim/craftMotion.ts';
import { sampleTerrainHeight, sampleTerrainNormal, type VehicleDynState } from '../../sim/physics.ts';
import { computeAutoVehicleLights, computeTireSurfaceEffect } from '../../sim/realism.ts';
import type { RecordedFrame, SceneObject, TerrainState } from '../../sim/types.ts';
import { stepVehicleChassis, type VehicleChassisState } from '../../sim/vehicleDynamics.ts';
import type { EngineAudioCandidate } from '../audio.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface PlayerVehiclePoseDeps {
  damageMap: Map<string, number>;
  waterMesh: { visible: boolean };
  skidPool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; life: number }[];
  realisticVfx: RealisticVfxSystem;
  hashPhaseSeed: (id: string) => number;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  getChassisState: (id: string) => VehicleChassisState;
}

export interface PlayerVehiclePoseState {
  tireBurstTickAt: number;
  skidTickAt: number;
  skidIdx: number;
  lastSampleRecord: number;
  activeBasePitch: number;
  activeBaseRoll: number;
  manualEngineCandidate: EngineAudioCandidate | null;
}

export function stepPlayerVehiclePoseLightsAndFx(
  deps: PlayerVehiclePoseDeps,
  state: PlayerVehiclePoseState,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  activeEntry: SceneRigEntry,
  nextState: VehicleDynState,
  input: { throttle: number; steer: number; brake: boolean },
  isAircraft: boolean,
  isVehicle: boolean,
  isCharacter: boolean,
  isRecordingLayer: boolean,
  layerStartElapsed: number,
  layerFrames: RecordedFrame[],
  dt: number,
  clockElapsed: number,
): void {
  const boatWaveBob =
    activeEntry.meta.assetId === 'kapal_laut' && deps.waterMesh.visible && nextState.verticalVel === 0
      ? Math.sin(clockElapsed * 2.4) * 0.12
      : 0;
  activeEntry.rig.root.position.set(
    nextState.position.x,
    nextState.position.y + boatWaveBob,
    nextState.position.z,
  );
  activeEntry.rig.root.rotation.y = nextState.rotationY;

  if (isAircraft) {
    const gUnder = deps.sampleWorldGround(cur.terrain, objs, nextState.position.x, nextState.position.z);
    const am = computeAircraftMotion({
      assetId: activeEntry.meta.assetId, speed: nextState.speed, basePitch: nextState.pitch,
      baseRoll: nextState.roll, isFlown: true, altitudeAboveGround: Math.max(0, nextState.position.y - gUnder),
      clockSec: clockElapsed, phaseSeed: deps.hashPhaseSeed(activeEntry.meta.id),
    });
    state.activeBasePitch = am.pitch;
    state.activeBaseRoll = am.roll;
    activeEntry.rig.bodyGroup.rotation.set(am.pitch, 0, am.roll);
    activeEntry.rig.bodyGroup.position.y = am.hoverOffsetY;
  } else if (activeEntry.meta.assetId === 'kapal_laut') {
    const bm = computeBoatMotion({
      speed: nextState.speed, basePitch: nextState.pitch, baseRoll: nextState.roll,
      clockSec: clockElapsed, phaseSeed: deps.hashPhaseSeed(activeEntry.meta.id),
    });
    state.activeBasePitch = bm.pitch;
    state.activeBaseRoll = bm.roll;
    activeEntry.rig.bodyGroup.rotation.set(bm.pitch, 0, bm.roll);
    activeEntry.rig.bodyGroup.position.y = bm.heaveY;
  } else if (isVehicle) {
    const norm = sampleTerrainNormal(cur.terrain, nextState.position.x, nextState.position.z);
    const ch = stepVehicleChassis(deps.getChassisState(activeEntry.meta.id), {
      assetId: activeEntry.meta.assetId, speed: nextState.speed, yaw: nextState.rotationY,
      groundY: nextState.position.y, normal: norm, targetSteer: nextState.steerAngle,
      clockSec: clockElapsed, dt, phaseSeed: deps.hashPhaseSeed(activeEntry.meta.id),
    });
    state.activeBasePitch = ch.pitch;
    state.activeBaseRoll = ch.roll;
    activeEntry.rig.bodyGroup.rotation.set(ch.pitch, 0, ch.roll);
    activeEntry.rig.bodyGroup.position.y = ch.bodyOffsetY;
    activeEntry.rig.wheels.forEach((w) => { w.rotation.x = -ch.wheelAngle; });
    activeEntry.rig.frontSteerPivots.forEach((p) => { p.rotation.y = ch.steerAngle; });
  }

  if (!isVehicle || activeEntry.meta.assetId === 'kapal_laut') {
    activeEntry.rig.wheels.forEach((w) => { w.rotation.x = -nextState.wheelSpin; });
    activeEntry.rig.frontSteerPivots.forEach((p) => { p.rotation.y = nextState.steerAngle; });
  }
  activeEntry.shadowDisc.position.set(
    nextState.position.x,
    sampleTerrainHeight(cur.terrain, nextState.position.x, nextState.position.z) + 0.05,
    nextState.position.z,
  );

  // Lights, brake lights, reverse lamps, turn signals & auto hazard on damage
  const headIntensity =
    cur.lightMode === 'high' ? 2.8 : cur.lightMode === 'low' ? 1.8 : cur.lightMode === 'parking' ? 0.85 : 0.1;
  activeEntry.rig.headlightMeshes.forEach((m) => {
    (m.material as THREE.MeshStandardMaterial).emissiveIntensity = headIntensity;
  });
  const autoL = computeAutoVehicleLights({
    speed: nextState.speed, throttle: input.throttle, brake: input.brake,
    damage: deps.damageMap.get(activeEntry.meta.id) ?? 0,
    clockSec: clockElapsed, manualSignal: cur.turnSignal,
  });
  activeEntry.rig.taillightMeshes.forEach((m) => { (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.brakeIntensity; });
  activeEntry.rig.reverseLightMeshes?.forEach((m) => { (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.reverseIntensity; });
  activeEntry.rig.leftSignalMeshes.forEach((m) => { (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.hazardLeftOn ? 2.4 : 0; });
  activeEntry.rig.rightSignalMeshes.forEach((m) => { (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.hazardRightOn ? 2.4 : 0; });

  // Tire spray / dust / water splash / snow & skidmarks for player vehicle
  if (isVehicle) {
    const tfx = computeTireSurfaceEffect(
      cur.terrain.presetId, Math.abs(nextState.speed), input.brake || Math.abs(input.steer) > 0.55,
    );
    if (tfx.kind !== 'none' && clockElapsed - state.tireBurstTickAt > 0.085) {
      state.tireBurstTickAt = clockElapsed;
      const sprayPos = new THREE.Vector3(
        nextState.position.x + Math.sin(nextState.rotationY) * 1.9,
        nextState.position.y + 0.28,
        nextState.position.z + Math.cos(nextState.rotationY) * 1.9,
      );
      if (tfx.kind === 'splash' || tfx.kind === 'snow') {
        deps.realisticVfx.emitMist(sprayPos, tfx.color, 3, tfx.kind === 'snow' ? 1.1 : 1.0);
      } else {
        deps.realisticVfx.emitSmoke(sprayPos, tfx.color, 2, 0.72, 0.36);
      }
    }
    if (tfx.leaveSkid && clockElapsed - state.skidTickAt > 0.09) {
      state.skidTickAt = clockElapsed;
      const gy = deps.sampleWorldGround(cur.terrain, objs, nextState.position.x, nextState.position.z);
      for (const side of [-0.85, 0.85]) {
        const sk = deps.skidPool[state.skidIdx++ % deps.skidPool.length];
        sk.mesh.position.set(
          nextState.position.x + Math.sin(nextState.rotationY) * 1.45 + Math.cos(nextState.rotationY) * side,
          gy + 0.05,
          nextState.position.z + Math.cos(nextState.rotationY) * 1.45 - Math.sin(nextState.rotationY) * side,
        );
        sk.mesh.rotation.set(-Math.PI / 2, nextState.rotationY, 0);
        sk.mat.opacity = 0.42;
        sk.mesh.visible = true;
        sk.life = 10;
      }
    }
  }

  state.manualEngineCandidate = {
    assetId: activeEntry.meta.assetId,
    soundClass: activeEntry.meta.soundClass ?? 'sedan',
    speedAbs: Math.abs(nextState.speed),
    maxSpeed: activeEntry.meta.maxSpeed,
    isCharacter: isCharacter || activeEntry.meta.interaction === 'animal',
  };
  if ((isCharacter || activeEntry.meta.interaction === 'animal') && Math.abs(nextState.speed) > 0.35) {
    cur.audioEngine.tickMovementStep(activeEntry.meta.assetId, Math.abs(nextState.speed), Math.max(4, activeEntry.meta.maxSpeed || 10), clockElapsed);
  }
  cur.audioEngine.tickTurnSignal(cur.turnSignal !== 'none', clockElapsed);
  if (cur.hornPressed) cur.audioEngine.setHorn(true);

  if (isRecordingLayer && clockElapsed - state.lastSampleRecord >= 0.066) {
    state.lastSampleRecord = clockElapsed;
    layerFrames.push({
      t: Number((clockElapsed - layerStartElapsed).toFixed(3)),
      x: nextState.position.x, y: nextState.position.y, z: nextState.position.z,
      rotY: nextState.rotationY, pitch: nextState.pitch, roll: nextState.roll, speed: nextState.speed,
    });
  }
}
