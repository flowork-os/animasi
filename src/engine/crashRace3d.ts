import * as THREE from 'three';
import type { AdBillboardItem } from '../sim/adBillboards.ts';
import { createSceneObjectFromCatalog } from '../sim/catalog.ts';
import type { TerrainState } from '../sim/types.ts';
import type { CrashEvent, CrashRacePlan, CrashRaceState } from '../sim/crashRace/index.ts';
import { buildSceneObjectRig, type ModelRig } from './models.ts';
import { createCrashRaceFxPool } from './crashRaceFx.ts';
import { buildCrashRaceTrack, type BuiltCrashTrackBundle } from './crashRaceTrackBuilder.ts';

interface RigBounds {
  minLocalY: number;
  centerY: number;
  halfW: number;
  halfH: number;
  halfL: number;
}

function measureRigBounds(root: THREE.Object3D): RigBounds {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(root);
  if (box.isEmpty()) {
    return { minLocalY: 0, centerY: 0.8, halfW: 1.0, halfH: 0.8, halfL: 2.0 };
  }
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  return {
    minLocalY: box.min.y,
    centerY: center.y,
    halfW: Math.max(0.4, size.x * 0.5),
    halfH: Math.max(0.4, size.y * 0.5),
    halfL: Math.max(0.8, size.z * 0.5),
  };
}

/** Keeps upright wheels flush on asphalt AND flipped roofs flush above asphalt (zero ground sinking!). */
function computeGroundClearanceLift(b: RigBounds, pitchRad: number, rollRad: number): number {
  const projHalfH =
    Math.abs(Math.cos(pitchRad) * Math.cos(rollRad)) * b.halfH +
    Math.abs(Math.sin(rollRad)) * b.halfW +
    Math.abs(Math.sin(pitchRad)) * b.halfL;
  const lowestLocal = b.centerY - projHalfH;
  return Math.max(-b.minLocalY, -lowestLocal);
}

export function createCrashRaceStage() {
  const root = new THREE.Group();
  root.name = 'crash_race_stage';
  const trackGroup = new THREE.Group();
  const racersGroup = new THREE.Group();
  root.add(trackGroup, racersGroup);

  const fx = createCrashRaceFxPool(root);
  const racerRigs: ModelRig[] = [];
  const racerBounds: RigBounds[] = [];
  const emittedWheels: number[] = [];
  let builtTrack: BuiltCrashTrackBundle | null = null;
  let rescueRig: ModelRig | null = null;
  let rescueLift = 0;
  let sirenRed: THREE.Mesh | null = null;
  let sirenBlue: THREE.Mesh | null = null;
  let baseGroundY = 0;
  let builtFinishZ = 300;

  function populate(
    plan: CrashRacePlan,
    groundY: number,
    terrain: TerrainState | null = null,
    adItems: readonly AdBillboardItem[] = [],
  ): void {
    baseGroundY = groundY;
    builtFinishZ = plan.finishZ;
    fx.clear();
    builtTrack?.dispose();
    builtTrack = null;
    while (trackGroup.children.length > 0) trackGroup.remove(trackGroup.children[0]);
    while (racersGroup.children.length > 0) racersGroup.remove(racersGroup.children[0]);
    racerRigs.length = 0;
    racerBounds.length = 0;
    emittedWheels.length = 0;

    builtTrack = buildCrashRaceTrack(trackGroup, plan, groundY, terrain, adItems);

    // Spawn real catalog rigs & measure exact Box3 clearance bounds at origin
    for (const rp of plan.racers) {
      const obj = createSceneObjectFromCatalog(rp.assetId, { x: 0, y: 0, z: 0 }, { visible: true, color: rp.colorHex });
      const rig = buildSceneObjectRig(obj);
      rig.root.position.set(0, 0, 0);
      rig.root.rotation.set(0, 0, 0);
      rig.root.scale.setScalar(obj.scale || 1);
      racerBounds.push(measureRigBounds(rig.root));
      rig.root.position.set(rp.laneOffset, groundY, 0);
      racersGroup.add(rig.root);
      racerRigs.push(rig);
      emittedWheels.push(0);
    }

    // Fire Truck rescue cameo (faces -Z at rotation.y = 0 — directly toward the crashed racers!)
    const rescueObj = createSceneObjectFromCatalog('fire_truck', { x: 0, y: 0, z: 0 }, { visible: true });
    rescueRig = buildSceneObjectRig(rescueObj);
    rescueRig.root.position.set(0, 0, 0);
    rescueRig.root.rotation.set(0, 0, 0);
    rescueLift = -measureRigBounds(rescueRig.root).minLocalY;
    rescueRig.root.visible = false;
    sirenRed = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
    sirenBlue = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 8), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
    sirenRed.position.set(-0.55, 2.85, -1.6);
    sirenBlue.position.set(0.55, 2.85, -1.6);
    rescueRig.root.add(sirenRed, sirenBlue);
    racersGroup.add(rescueRig.root);
  }

  function applyState(state: CrashRaceState, events: CrashEvent[], dt: number): { x: number; y: number; z: number } {
    for (const ev of events) {
      if (ev.type === 'crash_flip' || ev.type === 'vehicle_exploded') {
        const r = state.racers[ev.slotIndex];
        if (r) fx.emitBurst(r.x, baseGroundY + r.y + 0.8, r.z, ev.type === 'vehicle_exploded' ? 28 : 16);
      } else if (ev.type === 'edu_correct') {
        const r = state.racers[ev.slotIndex];
        if (r) fx.emitBurst(r.x, baseGroundY + r.y + 1.2, r.z, 20);
      } else if (ev.type === 'hazard_hit' || ev.type === 'edu_wrong') {
        const r = state.racers[ev.slotIndex];
        if (r) fx.emitBurst(r.x, baseGroundY + r.y + 0.7, r.z, 10);
      }
    }

    // Animate knocked plugin obstacles tumbling off the asphalt deck
    if (builtTrack) {
      for (const hs of state.hazardStates) {
        if (!hs.hit) continue;
        const mesh = builtTrack.hazardMeshes.get(hs.id);
        if (!mesh) continue;
        mesh.position.set(hs.x, baseGroundY + hs.y, hs.z);
        mesh.rotation.set(hs.rotX, hs.rotY, hs.rotZ);
      }
    }

    for (let i = 0; i < state.racers.length; i++) {
      const r = state.racers[i];
      const rig = racerRigs[i];
      const bounds = racerBounds[i];
      if (!rig || !bounds) continue;

      const lift = computeGroundClearanceLift(bounds, r.pitchRad, r.rollRad);
      rig.root.position.set(r.x, baseGroundY + r.y + lift, r.z);
      // All catalog vehicle rigs face local -Z! Math.PI + r.yawRad aims nose forward along +Z race direction.
      rig.root.rotation.order = 'YXZ';
      rig.root.rotation.set(r.pitchRad, Math.PI + r.yawRad, r.rollRad);

      if (!r.crashed) {
        // Negative X wheel rotation rolls a -Z-facing wheel FORWARD!
        for (const w of rig.wheels) w.rotation.x -= r.speed * dt * state.timeScale * 1.45;
        for (const p of rig.propellers) p.rotation.y += dt * 18;
      }
      if (r.wheelsLost > emittedWheels[i]) {
        emittedWheels[i] = r.wheelsLost;
        fx.emitDetachedWheel(r.x, baseGroundY + r.y + 0.6, r.z);
      }
      if (r.turboTimer > 0 && Math.random() < 0.75) {
        fx.emitFire(r.x, baseGroundY + r.y + 0.55, r.z - 2.3, 0.75);
      }
      if (r.stage === 'smoking' && Math.random() < 0.35) {
        fx.emitSmoke(r.x, baseGroundY + r.y + 0.9, r.z, false);
      } else if (r.stage === 'burning' || r.stage === 'exploded') {
        if (Math.random() < 0.72) fx.emitFire(r.x, baseGroundY + r.y + 0.8, r.z, r.fireIntensity);
        if (Math.random() < 0.58) fx.emitSmoke(r.x, baseGroundY + r.y + 1.0, r.z, true);
      }
    }

    if (rescueRig && sirenRed && sirenBlue) {
      rescueRig.root.visible = state.rescueActive;
      if (state.rescueActive) {
        const rz = builtFinishZ + 38 - state.rescueProgress01 * 30;
        rescueRig.root.position.set(6.5, baseGroundY + rescueLift, rz);
        rescueRig.root.rotation.y = 0; // local -Z faces oncoming racers!
        const flash = Math.sin(state.elapsedSec * 18) > 0;
        sirenRed.visible = flash;
        sirenBlue.visible = !flash;
      }
    }

    fx.step(dt * Math.max(0.25, state.timeScale), () => baseGroundY);
    const focus = state.racers[state.focusSlotIndex] ?? state.racers[0];
    return { x: focus?.x ?? 0, y: baseGroundY + (focus?.y ?? 0), z: focus?.z ?? 0 };
  }

  function dispose(): void {
    fx.dispose();
    builtTrack?.dispose();
    builtTrack = null;
  }

  return { root, populate, applyState, dispose };
}
