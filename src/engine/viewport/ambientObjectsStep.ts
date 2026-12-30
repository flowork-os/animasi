import * as THREE from 'three';
import { computeAnimalMotion } from '../../sim/animalMotion.ts';
import { isNaturalNightHeroAsset } from '../../sim/battle.ts';
import { computeAircraftMotion, computeBoatMotion } from '../../sim/craftMotion.ts';
import {
  computeBalloonMotion,
  computeBarrierBeacon,
  computeBarrelWarnPulse,
  computeCandleFlame,
  computeLampHalo,
  computeRingGateMotion,
  computeTreeSway,
} from '../../sim/environmentMotion.ts';
import {
  getNaturalGaitStyle,
  stepNaturalCharacterPose,
  type NaturalMotionState,
} from '../../sim/naturalMotion.ts';
import type { VehicleDynState } from '../../sim/physics.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { ModelRig } from '../models.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface NaturalRigBones {
  pelvis: THREE.Object3D | null;
  spine: THREE.Object3D | null;
  head: THREE.Object3D | null;
  thighL: THREE.Object3D | null;
  thighR: THREE.Object3D | null;
  shinL: THREE.Object3D | null;
  shinR: THREE.Object3D | null;
  footL: THREE.Object3D | null;
  footR: THREE.Object3D | null;
  upperArmL: THREE.Object3D | null;
  upperArmR: THREE.Object3D | null;
  forearmL: THREE.Object3D | null;
  forearmR: THREE.Object3D | null;
  propSwing: THREE.Object3D | null;
  tail1: THREE.Object3D | null;
  tail2: THREE.Object3D | null;
  foxTail1: THREE.Object3D | null;
  foxTail2: THREE.Object3D | null;
  earL: THREE.Object3D | null;
  earR: THREE.Object3D | null;
  pelvisBaseY: number;
}

export interface NaturalAnimEntry {
  bones: NaturalRigBones;
  state: NaturalMotionState;
  lastTick: number;
}

export interface AmbientObjectsDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  waterMesh: THREE.Object3D;
  hashPhaseSeed: (id: string) => number;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  getNaturalAnimEntry: (rig: ModelRig, seedKey: string) => NaturalAnimEntry | null;
}

export function stepAmbientObjects(
  deps: AmbientObjectsDeps,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  activeControlId: string | null,
  activeBiomeWaterBaseY: number,
  naturalFrameTick: number,
  dt: number,
  clockElapsed: number,
): void {
  deps.rigMap.forEach((entry) => {
    const { meta, rig } = entry;
    if (rig.mixer) {
      rig.mixer.update(dt);
    } else if (rig.isCustomModel && (meta.interaction === 'character' || meta.interaction === 'animal')) {
      const ds = deps.dynMap.get(meta.id);
      if (Math.abs(ds?.speed ?? 0) > 0.2 || cur.runSettings.active) {
        rig.bodyGroup.position.y = Math.abs(Math.sin(clockElapsed * 8 + meta.position.x)) * 0.14;
        rig.bodyGroup.rotation.z = Math.sin(clockElapsed * 8 + meta.position.x) * 0.06;
      }
    }
    if (meta.assetId === 'hot_air_balloon') {
      const bm = computeBalloonMotion(clockElapsed, deps.hashPhaseSeed(meta.id));
      rig.root.position.y = meta.position.y + bm.bobY;
      rig.bodyGroup.rotation.set(bm.tiltX, bm.yaw, bm.tiltZ);
      const flame = rig.bodyGroup.getObjectByName('balloon_flame') as THREE.Mesh | undefined;
      if (flame) {
        flame.scale.set(1, bm.burnerScaleY, 1);
        (flame.material as THREE.MeshStandardMaterial).emissiveIntensity = bm.burnerIntensity;
      }
    }
    if (meta.assetId === 'helicopter' || meta.assetId === 'prop_plane' || meta.assetId === 'kapal_laut' || (rig.isCustomModel && rig.propellers.length > 0)) {
      const isFlown = cur.mode === 'play' && meta.id === activeControlId;
      const speedNow = deps.dynMap.get(meta.id)?.speed ?? 0;
      const seed = deps.hashPhaseSeed(meta.id);
      if (meta.assetId === 'helicopter' || meta.assetId === 'prop_plane') {
        const gUnder = deps.sampleWorldGround(cur.terrain, objs, rig.root.position.x, rig.root.position.z);
        const alt = Math.max(0, rig.root.position.y - gUnder);
        const am = computeAircraftMotion({ assetId: meta.assetId, speed: speedNow, basePitch: 0, baseRoll: 0, isFlown, altitudeAboveGround: alt, clockSec: clockElapsed, phaseSeed: seed });
        rig.propellers.forEach((p, idx) => {
          if (meta.assetId === 'helicopter') {
            if (idx === 0) p.rotation.y += am.mainPropRate * dt;
            else p.rotation.x += am.tailPropRate * dt;
          } else {
            p.rotation.z += am.mainPropRate * dt;
          }
        });
        if (!isFlown && alt > 1.2) {
          rig.bodyGroup.position.y = am.hoverOffsetY;
          rig.bodyGroup.rotation.set(am.pitch, 0, am.roll);
        }
      } else if (meta.assetId === 'kapal_laut') {
        const bm = computeBoatMotion({ speed: speedNow, basePitch: 0, baseRoll: 0, clockSec: clockElapsed, phaseSeed: seed });
        rig.propellers.forEach((p, idx) => {
          if (idx === 0) p.rotation.y += bm.radarRate * dt;
          else p.rotation.z += bm.propRate * dt;
        });
        if (deps.waterMesh.visible && meta.id !== activeControlId) {
          const gUnder = deps.sampleWorldGround(cur.terrain, objs, rig.root.position.x, rig.root.position.z);
          if (gUnder < activeBiomeWaterBaseY) {
            rig.root.position.y = activeBiomeWaterBaseY - 0.12 + bm.heaveY;
            rig.bodyGroup.rotation.set(bm.pitch, 0, bm.roll);
          }
        }
      } else {
        const spinRate = isFlown ? 24 : 3.5;
        rig.propellers.forEach((p) => { p.rotation.z += spinRate * dt; });
      }
    }
    if (meta.interaction === 'animal' && rig.limbs.length > 0) {
      const speedNow = Math.abs(deps.dynMap.get(meta.id)?.speed ?? 0);
      if (cur.mode === 'play' && !cur.runSettings.paused && speedNow > 0.35) {
        cur.audioEngine.tickMovementStep(meta.assetId, speedNow, Math.max(4, meta.maxSpeed || 10), clockElapsed);
      }
      const am = computeAnimalMotion({ assetId: meta.assetId, speed: speedNow, clockSec: clockElapsed, phaseSeed: deps.hashPhaseSeed(meta.id) });
      rig.limbs.forEach((limb, idx) => { limb.rotation.x = am.legAngles[idx % 4]; });
      const animalBody = rig.bodyGroup.getObjectByName('animal_body');
      if (animalBody) {
        animalBody.position.y = (animalBody.userData.baseY ??= animalBody.position.y) + am.bodyBobY;
        animalBody.rotation.set(am.bodyPitch, 0, am.bodyRoll);
        animalBody.scale.y = am.breathScaleY;
      }
      const animalHead = rig.bodyGroup.getObjectByName('animal_head');
      if (animalHead) animalHead.rotation.set(am.headPitch, am.headYaw, 0);
      const animalTail = rig.bodyGroup.getObjectByName('animal_tail');
      if (animalTail) animalTail.rotation.set(am.tailPitch, am.tailYaw, 0);
      const earL = rig.bodyGroup.getObjectByName('animal_ear_l');
      if (earL) earL.rotation.x = am.earFlickL;
      const earR = rig.bodyGroup.getObjectByName('animal_ear_r');
      if (earR) earR.rotation.x = am.earFlickR;
    }
    if (meta.assetId === 'oak_tree') {
      const canopy = rig.bodyGroup.getObjectByName('tree_canopy');
      if (canopy) {
        const sw = computeTreeSway({ assetId: 'oak_tree', clockSec: clockElapsed, phaseSeed: deps.hashPhaseSeed(meta.id) });
        canopy.rotation.set(sw.canopyPitch, sw.canopyYaw, sw.canopyRoll);
      }
    } else if (meta.assetId === 'pine_tree') {
      const sw = computeTreeSway({ assetId: 'pine_tree', clockSec: clockElapsed, phaseSeed: deps.hashPhaseSeed(meta.id) });
      for (let i = 0; i < 4; i++) {
        const tier = rig.bodyGroup.getObjectByName(`tree_tier_${i}`);
        if (tier) tier.rotation.set(sw.tierPitch[i], sw.canopyYaw * (0.5 + i * 0.25), sw.tierRoll[i]);
      }
    } else if (meta.assetId === 'street_lamp') {
      const halo = rig.bodyGroup.getObjectByName('lamp_halo') as THREE.Mesh | undefined;
      if (halo && rig.lampBulbMeshes.length > 0) {
        const bulbMat = rig.lampBulbMeshes[0].material as THREE.MeshStandardMaterial;
        const ls = computeLampHalo(bulbMat.emissiveIntensity, clockElapsed, deps.hashPhaseSeed(meta.id));
        (halo.material as THREE.MeshBasicMaterial).opacity = ls.haloOpacity;
        halo.visible = ls.haloOpacity > 0.005;
        halo.scale.set(ls.haloScale, 1, ls.haloScale);
      }
    } else if (meta.assetId === 'barrier') {
      const bState = computeBarrierBeacon(clockElapsed, deps.hashPhaseSeed(meta.id));
      const bL = rig.bodyGroup.getObjectByName('barrier_beacon_l') as THREE.Mesh | undefined;
      const bR = rig.bodyGroup.getObjectByName('barrier_beacon_r') as THREE.Mesh | undefined;
      if (bL) (bL.material as THREE.MeshStandardMaterial).emissiveIntensity = bState.leftIntensity;
      if (bR) (bR.material as THREE.MeshStandardMaterial).emissiveIntensity = bState.rightIntensity;
    } else if (meta.assetId === 'crate' && meta.isExplosiveBarrel) {
      const cap = rig.bodyGroup.getObjectByName('barrel_warn_cap') as THREE.Mesh | undefined;
      if (cap) (cap.material as THREE.MeshStandardMaterial).emissiveIntensity = computeBarrelWarnPulse(clockElapsed, deps.hashPhaseSeed(meta.id));
    } else if (meta.assetId === 'ring_gate') {
      const rg = computeRingGateMotion(clockElapsed, deps.hashPhaseSeed(meta.id));
      const spinner = rig.bodyGroup.getObjectByName('ring_spinner');
      if (spinner) spinner.rotation.z = rg.spinZ;
      for (let i = 0; i < 12; i++) {
        const inten = rg.ledIntensities[i];
        const lf = rig.bodyGroup.getObjectByName(`ring_led_${i}`) as THREE.Mesh | undefined;
        const lb = rig.bodyGroup.getObjectByName(`ring_led_back_${i}`) as THREE.Mesh | undefined;
        if (lf) (lf.material as THREE.MeshStandardMaterial).emissiveIntensity = inten;
        if (lb) (lb.material as THREE.MeshStandardMaterial).emissiveIntensity = inten;
      }
    } else if (meta.assetId === 'birthday_cake') {
      const seed = deps.hashPhaseSeed(meta.id);
      for (let i = 0; i < 5; i++) {
        const fPivot = rig.bodyGroup.getObjectByName(`cake_flame_${i}`);
        if (fPivot) {
          const cf = computeCandleFlame(clockElapsed, i, seed);
          fPivot.scale.set(1, cf.scaleY, 1);
          fPivot.rotation.z = cf.tiltZ;
          const mesh = fPivot.children[0] as THREE.Mesh | undefined;
          if (mesh) (mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = cf.intensity;
        }
      }
    }
    if (isNaturalNightHeroAsset(meta)) {
      const nat = deps.getNaturalAnimEntry(rig, meta.id);
      if (nat && nat.lastTick !== naturalFrameTick) {
        const speedNow = Math.abs(deps.dynMap.get(meta.id)?.speed ?? 0);
        const pose = stepNaturalCharacterPose(nat.state, getNaturalGaitStyle(meta.assetId), speedNow, dt, rig.root.rotation.y, false);
        nat.lastTick = naturalFrameTick;
        const b = nat.bones;
        if (b.pelvis) {
          b.pelvis.position.y = b.pelvisBaseY + pose.pelvisY;
          b.pelvis.position.x = pose.pelvisX;
          b.pelvis.rotation.set(pose.pelvisPitch, pose.pelvisYaw, pose.pelvisRoll);
        }
        if (b.spine) {
          b.spine.rotation.set(pose.spinePitch, pose.spineYaw, pose.spineRoll);
          b.spine.scale.y = pose.spineScaleY;
        }
        if (b.head) b.head.rotation.set(pose.headPitch, pose.headYaw, pose.headRoll);
        if (b.thighL) b.thighL.rotation.x = pose.thighLX;
        if (b.thighR) b.thighR.rotation.x = pose.thighRX;
        if (b.shinL) b.shinL.rotation.x = pose.shinLX;
        if (b.shinR) b.shinR.rotation.x = pose.shinRX;
        if (b.footL) b.footL.rotation.x = pose.footLX;
        if (b.footR) b.footR.rotation.x = pose.footRX;
        if (b.upperArmL) { b.upperArmL.rotation.x = pose.upperArmLX; b.upperArmL.rotation.z = pose.upperArmLZ; }
        if (b.upperArmR) { b.upperArmR.rotation.x = pose.upperArmRX; b.upperArmR.rotation.z = pose.upperArmRZ; }
        if (b.forearmL) b.forearmL.rotation.x = pose.forearmLX;
        if (b.forearmR) b.forearmR.rotation.x = pose.forearmRX;
        if (b.propSwing) { b.propSwing.rotation.x = -(pose.upperArmRX + pose.forearmRX) + pose.propSwingX; b.propSwing.rotation.z = pose.propSwingZ; }
        if (b.tail1) { b.tail1.rotation.x = pose.tail1X; b.tail1.rotation.z = pose.tail1Z; }
        if (b.tail2) { b.tail2.rotation.x = pose.tail2X; b.tail2.rotation.z = pose.tail2Z; }
        if (b.foxTail1) { b.foxTail1.rotation.x = pose.foxTail1X; b.foxTail1.rotation.y = pose.foxTail1Y; }
        if (b.foxTail2) { b.foxTail2.rotation.x = pose.foxTail2X; b.foxTail2.rotation.y = pose.foxTail2Y; }
        if (b.earL) { b.earL.rotation.x = pose.earLX; b.earL.rotation.z = pose.earLZ; }
        if (b.earR) { b.earR.rotation.x = pose.earRX; b.earR.rotation.z = pose.earRZ; }
      }
    }
  });
}
