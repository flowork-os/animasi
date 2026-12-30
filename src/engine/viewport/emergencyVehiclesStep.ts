import * as THREE from 'three';
import type { ModeProfile } from '../../sim/modeSandbox.ts';
import type { VehicleDynState } from '../../sim/physics.ts';
import {
  computeAutoVehicleLights,
  computeSirenState,
  findNearestBurningTarget,
  findNearestDamagedTarget,
  getEmergencyRole,
  stepFireExtinguish,
  type EmergencyCandidate,
} from '../../sim/realism.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import type { VehicleFireState } from '../../sim/traffic.ts';
import { updateRigColor } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface EmergencyVehiclesDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  damageMap: Map<string, number>;
  fireStateMap: Map<string, VehicleFireState>;
  camera: THREE.PerspectiveCamera;
  realisticVfx: RealisticVfxSystem;
  manualWaterJetOrigin: THREE.Vector3;
  manualWaterJetTarget: THREE.Vector3;
}

export interface EmergencyVehiclesResult {
  anyWaterJetActive: boolean;
  waterSprayTickAt: number;
}

export function stepEmergencyVehicles(
  deps: EmergencyVehiclesDeps,
  cur: SimulatorViewportProps,
  activeModeProfile: ModeProfile,
  activeControlId: string | null,
  lastCrashSpot: { x: number; z: number; at: number } | null,
  manualWaterJetUntil: number,
  waterSprayTickAt: number,
  dt: number,
  clockElapsed: number,
): EmergencyVehiclesResult {
  let anyWaterJetActive = false;
  let nextSprayTickAt = waterSprayTickAt;
  const allVehCandidates: EmergencyCandidate[] = [];
  deps.rigMap.forEach((e, eid) => {
    if (e.meta.interaction === 'vehicle') {
      allVehCandidates.push({
        id: eid,
        position: e.rig.root.position,
        damage: deps.damageMap.get(eid) ?? 0,
        stage: deps.fireStateMap.get(eid)?.stage ?? 'intact',
      });
    }
  });
  const anyCrisis =
    allVehCandidates.some((c) => c.damage >= 0.28) ||
    (lastCrashSpot !== null && clockElapsed - lastCrashSpot.at < 12);

  deps.rigMap.forEach((entry, vid) => {
    if (entry.meta.interaction !== 'vehicle') return;
    const erole = getEmergencyRole(entry.meta.assetId);
    if (erole) {
      const sir = computeSirenState(clockElapsed, anyCrisis || cur.mode === 'play');
      entry.rig.sirenRedMeshes?.forEach((m) => {
        (m.material as THREE.MeshStandardMaterial).emissiveIntensity = sir.redIntensity;
      });
      entry.rig.sirenBlueMeshes?.forEach((m) => {
        (m.material as THREE.MeshStandardMaterial).emissiveIntensity = sir.blueIntensity;
      });
      const isEmergencyMoving = Math.abs(deps.dynMap.get(vid)?.speed ?? 0) > 0.5;
      if (
        activeModeProfile.audio.siren &&
        cur.mode === 'play' &&
        !cur.runSettings.paused &&
        !cur.guessSoundPlan &&
        (anyCrisis || isEmergencyMoving)
      ) {
        const sirenGain = computeSpatialGain(deps.camera.position, entry.rig.root.position, 'siren');
        if (sirenGain > 0.02) {
          cur.audioEngine.tickMovingSiren(erole, clockElapsed, anyCrisis, sirenGain);
        }
      }
    }

    if (!(cur.mode === 'play' && vid === activeControlId)) {
      const ds = deps.dynMap.get(vid);
      const autoL = computeAutoVehicleLights({
        speed: ds?.speed ?? 0,
        throttle: 0,
        brake: (ds?.speed ?? 0) < 0.2 && (deps.damageMap.get(vid) ?? 0) >= 0.28,
        damage: deps.damageMap.get(vid) ?? 0,
        clockSec: clockElapsed,
      });
      entry.rig.taillightMeshes.forEach((m) => {
        (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.brakeIntensity;
      });
      entry.rig.reverseLightMeshes?.forEach((m) => {
        (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.reverseIntensity;
      });
      entry.rig.leftSignalMeshes.forEach((m) => {
        (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.hazardLeftOn ? 2.4 : 0;
      });
      entry.rig.rightSignalMeshes.forEach((m) => {
        (m.material as THREE.MeshStandardMaterial).emissiveIntensity = autoL.hazardRightOn ? 2.4 : 0;
      });
    }

    if (erole === 'fire_truck' && !anyWaterJetActive) {
      const target = findNearestBurningTarget(entry.rig.root.position, allVehCandidates, vid);
      if (target) {
        const dist = Math.hypot(
          target.position.x - entry.rig.root.position.x,
          target.position.z - entry.rig.root.position.z,
        );
        if (dist < 24) {
          anyWaterJetActive = true;
          const yaw = entry.rig.root.rotation.y;
          const sc = entry.meta.scale;
          const nozX = entry.rig.root.position.x - Math.sin(yaw) * (0.4 * sc);
          const nozY = entry.rig.root.position.y + 3.05 * sc;
          const nozZ = entry.rig.root.position.z - Math.cos(yaw) * (0.4 * sc);
          const tx = target.position.x;
          const ty = target.position.y + 1.15;
          const tz = target.position.z;
          deps.realisticVfx.updateWaterJet(
            new THREE.Vector3(nozX, nozY, nozZ),
            new THREE.Vector3(tx, ty, tz),
            clockElapsed,
          );
          if (clockElapsed - nextSprayTickAt > 0.12) {
            nextSprayTickAt = clockElapsed;
            deps.realisticVfx.emitMist(new THREE.Vector3(tx, ty + 0.45, tz), '#e0f2fe', 4, 1.3);
            deps.realisticVfx.emitSmoke(new THREE.Vector3(tx, ty + 0.95, tz), '#e2e8f0', 2, 1.15, 0.48);
            if (Math.random() < 0.45) cur.audioEngine.playWaterSpray();
          }
          const { nextDamage, extinguished } = stepFireExtinguish(deps.damageMap.get(target.id) ?? 0, dt, 0.36);
          deps.damageMap.set(target.id, nextDamage);
          const tfs = deps.fireStateMap.get(target.id);
          if (tfs) {
            tfs.damage = nextDamage;
            if (nextDamage < 0.28) tfs.stage = 'intact';
            else if (nextDamage < 0.56) tfs.stage = 'smoking';
          }
          if (extinguished) {
            deps.fireStateMap.delete(target.id);
            deps.damageMap.delete(target.id);
            const te = deps.rigMap.get(target.id);
            if (te) {
              te.rig.bodyGroup.scale.set(1, 1, 1);
              te.rig.bodyGroup.rotation.set(0, 0, 0);
              updateRigColor(te.rig, te.meta.color);
              deps.realisticVfx.emitSmoke(te.rig.root.position, '#f1f5f9', 8, 1.5, 0.62);
              cur.onPlaygroundEvent?.('water', 'API DIPADAMKAN!', '#38bdf8');
            }
          }
        }
      }
    }

    if (erole === 'ambulance') {
      const injured = findNearestDamagedTarget(entry.rig.root.position, allVehCandidates, vid);
      if (injured) {
        const dist = Math.hypot(
          injured.position.x - entry.rig.root.position.x,
          injured.position.z - entry.rig.root.position.z,
        );
        if (dist < 10.5 && injured.stage !== 'burning' && injured.stage !== 'exploded') {
          const { nextDamage, extinguished } = stepFireExtinguish(deps.damageMap.get(injured.id) ?? 0, dt, 0.55);
          deps.damageMap.set(injured.id, nextDamage);
          if (extinguished) {
            deps.fireStateMap.delete(injured.id);
            deps.damageMap.delete(injured.id);
            const te = deps.rigMap.get(injured.id);
            if (te) {
              te.rig.bodyGroup.scale.set(1, 1, 1);
              te.rig.bodyGroup.rotation.set(0, 0, 0);
              updateRigColor(te.rig, te.meta.color);
              deps.realisticVfx.emitMist(te.rig.root.position, '#6ee7b7', 8, 1.2);
              cur.onPlaygroundEvent?.('heal', `${te.meta.name} PULIH!`, '#34d399');
            }
          }
        }
      }
    }
  });

  if (clockElapsed < manualWaterJetUntil) {
    anyWaterJetActive = true;
    deps.realisticVfx.updateWaterJet(deps.manualWaterJetOrigin, deps.manualWaterJetTarget, clockElapsed);
    if (Math.random() < 0.65) {
      deps.realisticVfx.emitFlame(deps.manualWaterJetOrigin, 0.52, 0.32, '#ff6a00');
      deps.realisticVfx.emitSparks(deps.manualWaterJetOrigin, 2, 0.72, '#fb923c');
    }
  }
  return { anyWaterJetActive, waterSprayTickAt: nextSprayTickAt };
}
