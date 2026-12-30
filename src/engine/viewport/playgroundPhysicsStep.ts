import * as THREE from 'three';
import { stepActorAirHop } from '../../sim/actorModes.ts';
import { parsePaintTunnelSpec } from '../../sim/colorTunnel.ts';
import type { VehicleDynState } from '../../sim/physics.ts';
import {
  computeDominoFallAngle,
  computeTrampolineBounce,
  computeWobbleBridgeState,
  findNextChainDomino,
  stepSwingGateSpring,
} from '../../sim/playground.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { ModelRig } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { SceneRigEntry } from './objectSync.ts';

export interface PlaygroundPhysicsState {
  lastWashAmbientAt: number;
  lastPaintAmbientAt: number;
}

export interface PlaygroundPhysicsDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  actorAirHopMap: Map<string, { vy: number; yOff: number }>;
  squashMap: Map<string, number>;
  wobbleBridgeMap: Map<string, { hitAt: number; intensity: number }>;
  swingGateMap: Map<string, { angle: number; vel: number; cooldownUntil: number }>;
  trampolineBounceMap: Map<string, number>;
  dominoFallMap: Map<string, { hitAt: number; dir: 1 | -1; chainStep: number; nextTriggered: boolean }>;
  activeWashBayIds: Set<string>;
  activePaintTunnelIds: Set<string>;
  waterMesh: THREE.Mesh;
  camera: THREE.PerspectiveCamera;
  realisticVfx: RealisticVfxSystem;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
  triggerDominoHit: (domEntry: { rig: ModelRig; meta: SceneObject }, dir: 1 | -1, chainStep: number) => void;
}

export function stepPlaygroundPhysics(
  deps: PlaygroundPhysicsDeps,
  state: PlaygroundPhysicsState,
  terrain: TerrainState,
  objs: SceneObject[],
  activeBiomeWaterBaseY: number,
  dt: number,
  clockElapsed: number,
): void {
  deps.actorAirHopMap.forEach((hop, aid) => {
    const entry = deps.rigMap.get(aid);
    if (!entry || entry.meta.interaction === 'aircraft') {
      deps.actorAirHopMap.delete(aid);
      return;
    }
    const px = entry.rig.root.position.x;
    const pz = entry.rig.root.position.z;
    const rawGy = deps.sampleWorldGround(terrain, objs, px, pz);
    const isBoatOnWater =
      entry.meta.assetId === 'kapal_laut' && deps.waterMesh.visible && rawGy < activeBiomeWaterBaseY;
    const baseGy = isBoatOnWater ? activeBiomeWaterBaseY - 0.12 : rawGy;
    const res = stepActorAirHop(hop, dt);
    if (res.bounceSquash !== null) deps.squashMap.set(aid, res.bounceSquash);
    if (res.landed || !res.nextHop) {
      deps.actorAirHopMap.delete(aid);
      entry.rig.root.position.y = baseGy;
      entry.shadowDisc.position.set(px, (isBoatOnWater ? activeBiomeWaterBaseY - 0.08 : rawGy) + 0.04, pz);
      entry.shadowDisc.scale.setScalar(entry.meta.scale);
      const ds = deps.dynMap.get(aid);
      if (ds) ds.position.y = baseGy;
      return;
    }
    deps.actorAirHopMap.set(aid, res.nextHop);
    entry.rig.root.position.y = baseGy + res.yOff;
    entry.shadowDisc.position.set(px, (isBoatOnWater ? activeBiomeWaterBaseY - 0.08 : rawGy) + 0.04, pz);
    entry.shadowDisc.scale.setScalar(entry.meta.scale * (res.yOff > 0.2 ? Math.max(0.42, 1 - res.yOff * 0.06) : 1));
    const ds = deps.dynMap.get(aid);
    if (ds) ds.position.y = baseGy + res.yOff;
  });

  deps.wobbleBridgeMap.forEach((info, wid) => {
    const entry = deps.rigMap.get(wid);
    const deck = entry?.rig.bodyGroup.getObjectByName('wobble_deck');
    if (!entry || !deck) {
      deps.wobbleBridgeMap.delete(wid);
      return;
    }
    const st = computeWobbleBridgeState(clockElapsed - info.hitAt, info.intensity);
    deck.rotation.set(st.pitchRad, 0, st.rollRad);
    deck.position.y = st.dipY;
    if (!st.active) deps.wobbleBridgeMap.delete(wid);
  });

  deps.swingGateMap.forEach((info, gid) => {
    const entry = deps.rigMap.get(gid);
    const leftDoor = entry?.rig.bodyGroup.getObjectByName('swing_door_left');
    const rightDoor = entry?.rig.bodyGroup.getObjectByName('swing_door_right');
    if (!entry || !leftDoor || !rightDoor) {
      deps.swingGateMap.delete(gid);
      return;
    }
    const next = stepSwingGateSpring(info.angle, info.vel, dt);
    info.angle = next.angle;
    info.vel = next.angularVel;
    leftDoor.rotation.y = next.angle;
    rightDoor.rotation.y = -next.angle;
    if (next.settled && clockElapsed >= info.cooldownUntil) deps.swingGateMap.delete(gid);
  });

  deps.trampolineBounceMap.forEach((hitAt, tid) => {
    const entry = deps.rigMap.get(tid);
    const pad = entry?.rig.bodyGroup.getObjectByName('trampoline_pad');
    if (!entry || !pad) {
      deps.trampolineBounceMap.delete(tid);
      return;
    }
    const b = computeTrampolineBounce(clockElapsed - hitAt);
    pad.scale.set(b.scaleX, b.scaleY, b.scaleZ);
    if (!b.active) deps.trampolineBounceMap.delete(tid);
  });

  const shouldEmitAmbientWashMist = clockElapsed - state.lastWashAmbientAt > 0.36;
  let emittedAmbientWash = false;
  deps.rigMap.forEach((entry, wid) => {
    if (entry.meta.assetId !== 'foam_car_wash') return;
    const isWashing = deps.activeWashBayIds.has(wid);
    const bl = entry.rig.bodyGroup.getObjectByName('wash_brush_l');
    const br = entry.rig.bodyGroup.getObjectByName('wash_brush_r');
    const bt = entry.rig.bodyGroup.getObjectByName('wash_brush_top');
    if (bl) bl.rotation.y += (isWashing ? 11.5 : 2.6) * dt;
    if (br) br.rotation.y -= (isWashing ? 11.5 : 2.6) * dt;
    if (bt) bt.rotation.x += (isWashing ? 9.5 : 2.2) * dt;
    const foamCurtain = entry.rig.bodyGroup.getObjectByName('wash_foam_curtain') as THREE.Mesh | undefined;
    if (foamCurtain) {
      const fm = foamCurtain.material as THREE.MeshBasicMaterial;
      if (fm.map) {
        fm.map.offset.y += (isWashing ? 1.85 : 0.72) * dt;
        fm.opacity = isWashing ? 0.94 : 0.74;
      }
    }
    const sprayGroup = entry.rig.bodyGroup.getObjectByName('wash_spray_group');
    if (sprayGroup) {
      sprayGroup.scale.setScalar(isWashing ? 1.08 + Math.sin(clockElapsed * 18) * 0.03 : 0.96 + Math.sin(clockElapsed * 8) * 0.02);
      const firstMesh = sprayGroup.children[0]?.children[0] as THREE.Mesh | undefined;
      if (firstMesh) {
        const sm = firstMesh.material as THREE.MeshBasicMaterial;
        if (sm.map) sm.map.offset.y += (isWashing ? 5.2 : 2.6) * dt;
        sm.opacity = isWashing ? 0.92 : 0.64;
      }
    }
    const floorFoam = entry.rig.bodyGroup.getObjectByName('wash_floor_foam') as THREE.Mesh | undefined;
    if (floorFoam) {
      const ffm = floorFoam.material as THREE.MeshBasicMaterial;
      if (ffm.map) {
        ffm.map.offset.x += 0.14 * dt;
        ffm.map.offset.y += (isWashing ? 0.42 : 0.16) * dt;
        ffm.opacity = isWashing ? 0.9 : 0.68;
      }
    }
    if (shouldEmitAmbientWashMist && deps.camera.position.distanceTo(entry.rig.root.position) < 95) {
      emittedAmbientWash = true;
      const bp = entry.rig.root.position;
      const sc = entry.meta.scale;
      deps.realisticVfx.emitMist(new THREE.Vector3(bp.x + (Math.random() - 0.5) * 4.2 * sc, bp.y + 1.4 * sc, bp.z - 1.4 * sc), '#e0f2fe', 2, 0.95 * sc);
      deps.realisticVfx.emitSmoke(new THREE.Vector3(bp.x + (Math.random() - 0.5) * 3.8 * sc, bp.y + 2.4 * sc, bp.z + 1.8 * sc), '#f8fafc', 1, 0.85 * sc, 0.42);
    }
  });
  if (emittedAmbientWash) state.lastWashAmbientAt = clockElapsed;

  const shouldEmitPaintAmbient = clockElapsed - state.lastPaintAmbientAt > 0.34;
  let emittedPaintAmbient = false;
  deps.rigMap.forEach((entry, tid) => {
    if (entry.meta.assetId !== 'color_tunnel') return;
    const spec = parsePaintTunnelSpec(entry.meta.decalText);
    if (!spec) return;
    const isSpraying = deps.activePaintTunnelIds.has(tid);
    const spinSpeed = isSpraying ? 7.8 : 1.5;
    const brushL = entry.rig.bodyGroup.getObjectByName('paint_brush_l');
    if (brushL) brushL.rotation.y += spinSpeed * dt;
    const brushR = entry.rig.bodyGroup.getObjectByName('paint_brush_r');
    if (brushR) brushR.rotation.y -= spinSpeed * dt;
    const brushTop = entry.rig.bodyGroup.getObjectByName('paint_brush_top');
    if (brushTop) brushTop.rotation.x += spinSpeed * dt;
    const curtain = entry.rig.bodyGroup.getObjectByName('paint_curtain') as THREE.Mesh | undefined;
    if (curtain) {
      const cm = curtain.material as THREE.MeshBasicMaterial;
      if (cm.map) {
        cm.map.offset.y += (isSpraying ? 2.5 : 0.65) * dt;
        cm.opacity = isSpraying ? 0.72 : 0.5;
      }
    }
    const sprayGroup = entry.rig.bodyGroup.getObjectByName('paint_spray_group');
    if (sprayGroup) {
      sprayGroup.scale.setScalar(isSpraying ? 1.14 + Math.sin(clockElapsed * 20) * 0.07 : 0.94 + Math.sin(clockElapsed * 7) * 0.03);
    }
    if (shouldEmitPaintAmbient && deps.camera.position.distanceTo(entry.rig.root.position) < 110) {
      emittedPaintAmbient = true;
      const bp = entry.rig.root.position;
      const sc = entry.meta.scale;
      deps.realisticVfx.emitMist(new THREE.Vector3(bp.x + (Math.random() - 0.5) * 4.5 * sc, bp.y + 1.8 * sc, bp.z + (Math.random() - 0.5) * 2.4 * sc), spec.hex, isSpraying ? 3 : 1, (isSpraying ? 1.08 : 0.72) * sc);
    }
  });
  if (emittedPaintAmbient) state.lastPaintAmbientAt = clockElapsed;

  deps.dominoFallMap.forEach((info, did) => {
    const entry = deps.rigMap.get(did);
    if (!entry) {
      deps.dominoFallMap.delete(did);
      return;
    }
    const elapsed = clockElapsed - info.hitAt;
    if (elapsed > 8.5) {
      entry.rig.bodyGroup.rotation.set(0, 0, 0);
      deps.dominoFallMap.delete(did);
      deps.spawnBurst(entry.rig.root.position, entry.meta.color, 4);
      return;
    }
    const st = computeDominoFallAngle(elapsed, info.dir);
    entry.rig.bodyGroup.rotation.x = -st.tiltRad;
    if (st.shouldTriggerNext && !info.nextTriggered) {
      info.nextTriggered = true;
      const candidates: { id: string; x: number; z: number; fallen: boolean }[] = [];
      deps.rigMap.forEach((cand, cid) => {
        if (cand.meta.assetId === 'domino_block') {
          candidates.push({ id: cid, x: cand.rig.root.position.x, z: cand.rig.root.position.z, fallen: deps.dominoFallMap.has(cid) });
        }
      });
      const nextId = findNextChainDomino(
        { id: did, x: entry.rig.root.position.x, z: entry.rig.root.position.z, rotY: entry.meta.rotationY },
        candidates,
        info.dir,
      );
      if (nextId) {
        const nextEntry = deps.rigMap.get(nextId);
        if (nextEntry) deps.triggerDominoHit(nextEntry, info.dir, info.chainStep + 1);
      }
    }
  });
}
