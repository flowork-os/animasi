import * as THREE from 'three';
import type { AdBillboardItem } from '../sim/adBillboards.ts';
import { createSceneObjectFromCatalog } from '../sim/catalog.ts';
import type { TerrainState } from '../sim/types.ts';
import type { EscapeEvent, EscapeRunPlan, EscapeRunState } from '../sim/escapeRun/index.ts';
import { buildSceneObjectRig, type ModelRig } from './models.ts';
import { createCrashRaceFxPool } from './crashRaceFx.ts';
import { buildEscapeRunTrack, type BuiltEscapeTrackBundle } from './escapeRunTrackBuilder.ts';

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

function computeClearanceLift(b: RigBounds, pitchRad: number, rollRad: number): number {
  const projHalfH =
    Math.abs(Math.cos(pitchRad) * Math.cos(rollRad)) * b.halfH +
    Math.abs(Math.sin(rollRad)) * b.halfW +
    Math.abs(Math.sin(pitchRad)) * b.halfL;
  return Math.max(-b.minLocalY, -(b.centerY - projHalfH));
}

export function createEscapeRunStage() {
  const root = new THREE.Group();
  root.name = 'escape_run_stage';
  const trackGroup = new THREE.Group();
  const racersGroup = new THREE.Group();
  root.add(trackGroup, racersGroup);

  const fx = createCrashRaceFxPool(root);
  const racerRigs: ModelRig[] = [];
  const racerBounds: RigBounds[] = [];
  let builtTrack: BuiltEscapeTrackBundle | null = null;
  let baseGroundY = 0;
  let chaserRadius = 5.4;

  function populate(
    plan: EscapeRunPlan,
    groundY: number,
    terrain: TerrainState | null = null,
    adItems: readonly AdBillboardItem[] = [],
  ): void {
    baseGroundY = groundY;
    chaserRadius = plan.chaserRadius;
    fx.clear();
    builtTrack?.dispose();
    builtTrack = null;
    while (trackGroup.children.length > 0) trackGroup.remove(trackGroup.children[0]);
    while (racersGroup.children.length > 0) racersGroup.remove(racersGroup.children[0]);
    racerRigs.length = 0;
    racerBounds.length = 0;

    builtTrack = buildEscapeRunTrack(trackGroup, plan, groundY, terrain, adItems);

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
    }
  }

  function applyState(state: EscapeRunState, events: EscapeEvent[], dt: number): { x: number; y: number; z: number } {
    for (const ev of events) {
      if (ev.type === 'racer_crushed' || ev.type === 'barrel_hit') {
        const r = state.racers[ev.slotIndex];
        if (r) fx.emitBurst(r.x, baseGroundY + r.y + 0.9, r.z, ev.type === 'racer_crushed' ? 24 : 10);
      } else if (ev.type === 'ring_boost') {
        const r = state.racers[ev.slotIndex];
        if (r) fx.emitBurst(r.x, baseGroundY + r.y + 1.0, r.z, 12);
      }
    }

    if (builtTrack) {
      builtTrack.chaserMesh.position.set(0, baseGroundY + chaserRadius + state.chaser.bounceY, state.chaser.z);
      builtTrack.chaserMesh.rotation.x = state.chaser.spinAngle;
      for (const hs of state.hazardStates) {
        if (!hs.hit) continue;
        const mesh = builtTrack.hazardMeshes.get(hs.id);
        if (mesh && (hs.vx !== 0 || hs.vz !== 0)) {
          mesh.position.set(hs.x, baseGroundY + hs.y, hs.z);
          mesh.rotation.set(hs.rotX, 0, hs.rotZ);
        }
      }
    }

    let focusZ = 0;
    let focusX = 0;
    let focusY = 0;
    let activeCount = 0;

    state.racers.forEach((r, idx) => {
      const rig = racerRigs[idx];
      const b = racerBounds[idx];
      if (!rig || !b) return;
      const lift = computeClearanceLift(b, r.pitchRad, r.rollRad);
      rig.root.position.set(r.x, baseGroundY + r.y + lift, r.z);
      // Catalog rigs face -Z, so rotate PI to face +Z down the highway
      rig.root.rotation.set(r.pitchRad, Math.PI + r.yawRad, r.rollRad);
      if (r.status === 'running') {
        focusX += r.x;
        focusZ += r.z;
        focusY += baseGroundY + r.y;
        activeCount += 1;
      }
    });

    if (activeCount > 0) {
      focusX /= activeCount;
      focusZ /= activeCount;
      focusY = focusY / activeCount + 1.5;
    } else if (state.racers[0]) {
      focusX = state.racers[0].x;
      focusZ = state.racers[0].z;
      focusY = baseGroundY + state.racers[0].y + 1.5;
    }

    if (state.chaser.speed > 5 && Math.random() < 0.35) {
      fx.emitSmoke((Math.random() - 0.5) * 4, baseGroundY + 0.3, state.chaser.z - chaserRadius * 0.6, false);
    }
    fx.step(dt, () => baseGroundY);
    return { x: focusX, y: focusY, z: focusZ };
  }

  function dispose(): void {
    builtTrack?.dispose();
    builtTrack = null;
    fx.clear();
    while (trackGroup.children.length > 0) trackGroup.remove(trackGroup.children[0]);
    while (racersGroup.children.length > 0) racersGroup.remove(racersGroup.children[0]);
    racerRigs.length = 0;
    racerBounds.length = 0;
  }

  return { root, populate, applyState, dispose };
}

export type EscapeRunStage = ReturnType<typeof createEscapeRunStage>;
