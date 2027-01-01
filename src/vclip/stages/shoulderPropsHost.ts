import * as THREE from 'three';
import type { ModelRig } from '../../engine/models.ts';
import {
  buildShoulderScatterPlan,
  computeShoulderActorMotion,
  getEntityWorldYawForZDir,
  getRoadCenterX,
  getRoadHalfWidth,
  getRoadRelativeYaw,
  SHOULDER_SAFETY_MARGIN_M,
  type RoadCurveSpec,
  type ShoulderScatterItem,
} from '../../sim/vclip/index.ts';
import { disposeObject3D } from '../disposeObject.ts';
import {
  addContactShadow,
  buildColorfulBall,
  buildEntityRigForShoulder,
  buildNaturalProp,
  buildParkBenchProp,
  buildSwingSet,
} from './shoulderPropBuilders.ts';

export interface ShoulderPropsHost {
  update: (active: boolean, seed: number, slotIndex: number, curve: RoadCurveSpec, timeSec: number, scrollZ?: number, heroSpeedMps?: number) => void;
  dispose: () => void;
}

interface MountedShoulder {
  item: ShoulderScatterItem;
  root: THREE.Group;
  swingPivot?: THREE.Object3D;
  ballMesh?: THREE.Object3D;
  vehicleRig?: ModelRig;
  animalRig?: ModelRig;
  animalLegs?: THREE.Object3D[];
  idx: number;
}

const WRAP_MIN_Z = -62;
const WRAP_SPAN_Z = 82;
const wrapZ = (raw: number) => (((raw - WRAP_MIN_Z) % WRAP_SPAN_Z) + WRAP_SPAN_Z) % WRAP_SPAN_Z + WRAP_MIN_Z;

/**
 * Living curved-shoulder prop host (Rules #2, #3, #4):
 * - ALL secondary vehicles (cars, city bus, police, SUV) actively DRIVE forward nose-first with spinning wheels.
 * - ALL ground animals actively WALK/PATROL nose-first along grass shoulder with leg stride.
 * - Colorful balls roll/bounce across grass, swings sway, and EVERY prop scrolls past with scrollZ.
 */
export function createShoulderPropsHost(scene: THREE.Scene): ShoulderPropsHost {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);
  let builtKey = '';
  let mounted: MountedShoulder[] = [];

  const clear = () => {
    for (const m of mounted) { group.remove(m.root); disposeObject3D(m.root); }
    mounted = [];
  };

  const update = (active: boolean, seed: number, slotIndex: number, curve: RoadCurveSpec, timeSec: number, scrollZ = 0, heroSpeedMps = 0) => {
    if (!active) { group.visible = false; return; }
    const key = `${seed}|${slotIndex}|${curve.kind}|${curve.amplitudeM.toFixed(2)}`;
    if (builtKey !== key) {
      builtKey = key;
      clear();
      const items = buildShoulderScatterPlan(seed, slotIndex, curve);
      items.forEach((item, idx) => {
        const holder = new THREE.Group();
        const entry: MountedShoulder = { item, root: holder, idx };
        if (item.kind === 'color_ball') {
          const { root, ball } = buildColorfulBall(item.tintHex); holder.add(root); entry.ballMesh = ball;
        } else if (item.kind === 'swing') {
          const { root, pivot } = buildSwingSet(item.tintHex); holder.add(root); entry.swingPivot = pivot;
        } else if (item.kind === 'bench') {
          holder.add(buildParkBenchProp());
        } else if (item.kind === 'parked_car' || item.kind === 'animal') {
          const built = buildEntityRigForShoulder(item);
          if (built) {
            holder.add(built.rig.root); addContactShadow(holder, item.kind === 'parked_car' ? 2.15 : 0.72);
            if (item.kind === 'parked_car') entry.vehicleRig = built.rig;
            else { entry.animalRig = built.rig; entry.animalLegs = built.legs; }
          } else holder.add(buildNaturalProp({ ...item, kind: 'rock' }));
        } else holder.add(buildNaturalProp(item));
        holder.scale.setScalar(item.scale); group.add(holder); mounted.push(entry);
      });
    }

    for (const m of mounted) {
      const it = m.item;
      const baseScrollZ = wrapZ(it.z + scrollZ);
      if (m.vehicleRig) {
        const mot = computeShoulderActorMotion({ kind: 'vehicle', side: it.side, phase: it.phase, heroSpeedMps, index: m.idx });
        const z = wrapZ(it.z + mot.dir * mot.speedMps * timeSec + scrollZ);
        const cx = getRoadCenterX(curve, z), hw = getRoadHalfWidth(curve, z);
        const lat = Math.max(hw + SHOULDER_SAFETY_MARGIN_M + 2.5, it.lateralOffsetM);
        m.root.position.set(cx + it.side * lat, 0, z);
        m.root.rotation.y = -getRoadRelativeYaw(curve, z) + getEntityWorldYawForZDir(mot.dir);
        const wheelSpin = -(timeSec * mot.speedMps) / 0.36;
        for (const w of m.vehicleRig.wheels) w.rotation.x = wheelSpin;
      } else if (m.animalRig) {
        const mot = computeShoulderActorMotion({ kind: 'animal', side: it.side, phase: it.phase, heroSpeedMps, index: m.idx });
        const z = wrapZ(it.z + mot.dir * mot.speedMps * timeSec + scrollZ);
        const cx = getRoadCenterX(curve, z), hw = getRoadHalfWidth(curve, z);
        const lat = Math.max(hw + SHOULDER_SAFETY_MARGIN_M + 1.35, it.lateralOffsetM + Math.sin(timeSec * 0.65 + it.phase) * 0.85);
        const dxDt = Math.cos(timeSec * 0.65 + it.phase) * 0.85 * 0.65 * it.side;
        const steerYaw = Math.atan2(dxDt, mot.dir * mot.speedMps) - (mot.dir > 0 ? Math.PI : 0);
        m.root.position.set(cx + it.side * lat, Math.abs(Math.sin(timeSec * 6.4 + it.phase)) * 0.085, z);
        m.root.rotation.y = -getRoadRelativeYaw(curve, z) + getEntityWorldYawForZDir(mot.dir) + steerYaw * 0.35;
        m.animalLegs?.forEach((leg, idx) => { leg.rotation.x = Math.sin(timeSec * 7.8 + it.phase + (idx % 2) * Math.PI) * 0.45; });
      } else {
        const cx = getRoadCenterX(curve, baseScrollZ), hw = getRoadHalfWidth(curve, baseScrollZ);
        const lat = Math.max(hw + SHOULDER_SAFETY_MARGIN_M + 1.1, it.lateralOffsetM);
        const rollX = m.ballMesh ? Math.sin(timeSec * 0.9 + it.phase) * 0.95 : 0;
        m.root.position.set(cx + it.side * Math.max(hw + SHOULDER_SAFETY_MARGIN_M + 0.9, lat + rollX), 0, baseScrollZ);
        if (m.swingPivot) m.swingPivot.rotation.x = Math.sin(timeSec * 1.9 + it.phase) * 0.34;
        if (m.ballMesh) { m.ballMesh.position.y = 0.42 + Math.abs(Math.sin(timeSec * 2.5 + it.phase)) * 0.18; m.ballMesh.rotation.z = -rollX / 0.42; m.ballMesh.rotation.x = timeSec * 1.6 + it.phase; }
        m.root.rotation.y = it.rotY;
      }
    }
    group.visible = true;
  };

  return { update, dispose: () => { clear(); scene.remove(group); } };
}
