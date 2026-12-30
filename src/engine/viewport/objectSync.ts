import * as THREE from 'three';
import {
  pickFallbackMainActor,
  pickPlayMainCharacter,
  resolveTourMainActor,
} from '../../sim/actorModes.ts';
import { parsePaintTunnelSpec } from '../../sim/colorTunnel.ts';
import { normalizeNumberValue } from '../../sim/edu.ts';
import { sampleTerrainHeight, type VehicleDynState } from '../../sim/physics.ts';
import { normalizeAlphabetLetter, normalizeShapeKind } from '../../sim/pluggable.ts';
import type { SceneObject } from '../../sim/types.ts';
import { getCachedCustomModel } from '../modelLoader.ts';
import {
  applyDecalToRig,
  buildSceneObjectRig,
  updateRigColor,
  type ModelRig,
} from '../models.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface SceneRigEntry {
  rig: ModelRig;
  shadowDisc: THREE.Mesh;
  meta: SceneObject;
  customKeyBuilt?: string;
}

export interface ObjectSyncDeps {
  scene: THREE.Scene;
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  runDistMap: Map<string, number>;
  runSmoothSpeedMap: Map<string, number>;
  runSmoothYawMap: Map<string, number>;
  brokenSet: Set<string>;
  sandboxHiddenIds: Set<string>;
  actorAirHopMap: Map<string, { vy: number; yOff: number }>;
  knockbackMap: Map<string, unknown>;
  contactShadowTex: THREE.CanvasTexture;
  selectionRing: THREE.Mesh;
  waterMesh: THREE.Mesh;
  getActiveBiomeWaterBaseY: () => number;
  getActiveControlId: () => string | null;
  setActiveControlId: (id: string | null) => void;
  getDriverCharacterId: () => string | null;
  getProps: () => SimulatorViewportProps;
  rebuildTracks: (objs: SceneObject[], selectedId: string | null) => void;
}

export function applyObjectsSync(
  deps: ObjectSyncDeps,
  objs: SceneObject[],
  selectedId: string | null,
): void {
  const {
    scene, rigMap, dynMap, runDistMap, runSmoothSpeedMap, runSmoothYawMap,
    brokenSet, sandboxHiddenIds, actorAirHopMap, knockbackMap, contactShadowTex,
    selectionRing, waterMesh, getActiveBiomeWaterBaseY, getActiveControlId,
    setActiveControlId, getDriverCharacterId, getProps, rebuildTracks,
  } = deps;
  const props = getProps();
  const keep = new Set(objs.map((o) => o.id));

  for (const [id, entry] of rigMap.entries()) {
    if (!keep.has(id)) {
      scene.remove(entry.rig.root);
      scene.remove(entry.shadowDisc);
      rigMap.delete(id);
      dynMap.delete(id);
      runDistMap.delete(id);
      runSmoothSpeedMap.delete(id);
      runSmoothYawMap.delete(id);
    }
  }

  const terrain = props.terrain;
  const waterY = getActiveBiomeWaterBaseY();

  for (const obj of objs) {
    let entry = rigMap.get(obj.id);
    const customAvailable = typeof obj.customModelKey === 'string' && obj.customModelKey
      ? Boolean(getCachedCustomModel(obj.customModelKey))
      : false;
    const customKeyMarker =
      obj.assetId === 'letter_block'
        ? `letter:${normalizeAlphabetLetter(obj.decalText ?? obj.name)}:${obj.color}`
        : obj.assetId === 'number_block'
          ? `number:${normalizeNumberValue(obj.decalText ?? obj.name)}:${obj.color}`
          : obj.assetId === 'shape_block'
            ? `shape:${normalizeShapeKind(obj.decalText ?? obj.name)}:${obj.color}`
            : obj.assetId === 'color_tunnel'
              ? `tunnel:${parsePaintTunnelSpec(obj.decalText) ? 'paint_booth' : 'rainbow'}`
              : obj.customModelKey
                ? `${obj.customModelKey}:${customAvailable ? '1' : '0'}`
                : undefined;

    if (!entry || entry.meta.assetId !== obj.assetId || entry.customKeyBuilt !== customKeyMarker) {
      if (entry) {
        scene.remove(entry.rig.root);
        scene.remove(entry.shadowDisc);
      }
      let rig: ModelRig;
      try {
        rig = buildSceneObjectRig(obj);
      } catch {
        rig = buildSceneObjectRig({ ...obj, assetId: 'crate', customModelKey: undefined });
        props.onToast(`Gagal menampilkan aset "${obj.name}", memakai placeholder.`);
      }
      rig.root.userData.objectId = obj.id;
      rig.root.traverse((c) => {
        c.userData.objectId = obj.id;
      });
      scene.add(rig.root);

      const shadowSize = Math.max(obj.halfExtents.x, obj.halfExtents.z) * 2.5;
      const shadowDisc = new THREE.Mesh(
        new THREE.PlaneGeometry(shadowSize, shadowSize),
        new THREE.MeshBasicMaterial({
          map: contactShadowTex,
          transparent: true,
          depthWrite: false,
          opacity: obj.assetId === 'road_strip' || obj.assetId === 'hot_air_balloon' ? 0 : 0.65,
        }),
      );
      shadowDisc.rotation.x = -Math.PI / 2;
      scene.add(shadowDisc);

      entry = { rig, shadowDisc, meta: { ...obj }, customKeyBuilt: customKeyMarker };
      rigMap.set(obj.id, entry);
    }

    const isLivePaintBooth =
      Boolean(entry) &&
      entry.meta.assetId === 'color_tunnel' &&
      obj.assetId === 'color_tunnel' &&
      Boolean(parsePaintTunnelSpec(entry.meta.decalText)) &&
      Boolean(parsePaintTunnelSpec(obj.decalText)) &&
      Boolean(props.runSettings.active);
    const preservedColor = isLivePaintBooth ? entry.meta.color : obj.color;
    const preservedDecal = isLivePaintBooth ? entry.meta.decalText : obj.decalText;
    entry.meta = {
      ...obj,
      color: preservedColor,
      decalText: preservedDecal,
      position: { ...obj.position },
      waypoints: obj.waypoints.map((w) => ({ ...w })),
    };
    if (!isLivePaintBooth) {
      updateRigColor(entry.rig, obj.color);
      applyDecalToRig(entry.rig, obj.decalText ?? '');
    }
    entry.rig.root.visible = obj.visible && !brokenSet.has(obj.id) && !sandboxHiddenIds.has(obj.id);
    entry.rig.root.scale.setScalar(obj.scale);
    entry.shadowDisc.scale.setScalar(obj.scale);
    entry.shadowDisc.visible = entry.rig.root.visible && obj.assetId !== 'road_strip';

    const preserveDyn =
      (props.mode === 'play' || Boolean(props.battleSettings?.active)) && dynMap.has(obj.id);
    if (!preserveDyn) {
      actorAirHopMap.delete(obj.id);
      knockbackMap.delete(obj.id);
      const terrainY = sampleTerrainHeight(terrain, obj.position.x, obj.position.z);
      const isBoatOnWater = obj.assetId === 'kapal_laut' && waterMesh.visible && terrainY < waterY;
      const isAerialKeepY =
        obj.assetId === 'hot_air_balloon' ||
        obj.assetId === 'ring_gate' ||
        (obj.interaction === 'aircraft' && !obj.isParked && obj.position.y > terrainY + 0.5);
      const isStackOrSurface = obj.interaction === 'surface' || obj.assetId === 'crate';
      const groundY = isAerialKeepY
        ? obj.position.y
        : isBoatOnWater
          ? waterY - 0.12
          : isStackOrSurface
            ? Math.max(obj.position.y, terrainY)
            : terrainY;
      entry.rig.root.position.set(obj.position.x, groundY, obj.position.z);
      entry.rig.root.rotation.y = obj.rotationY;
      entry.shadowDisc.position.set(
        obj.position.x,
        (isBoatOnWater ? waterY - 0.08 : terrainY) + 0.04,
        obj.position.z,
      );
      dynMap.set(obj.id, {
        position: { x: obj.position.x, y: groundY, z: obj.position.z },
        rotationY: obj.rotationY,
        speed: 0,
        steerAngle: 0,
        wheelSpin: 0,
        pitch: 0,
        roll: 0,
        verticalVel: 0,
      });
    } else {
      const ds = dynMap.get(obj.id);
      if (ds && obj.assetId !== 'hot_air_balloon' && obj.assetId !== 'ring_gate') {
        const ty = sampleTerrainHeight(terrain, ds.position.x, ds.position.z);
        const minAllowY = obj.assetId === 'kapal_laut' && waterMesh.visible && ty < waterY ? waterY - 0.12 : ty;
        if (ds.position.y < minAllowY) {
          ds.position.y = minAllowY;
          entry.rig.root.position.y = minAllowY;
          entry.shadowDisc.position.y = minAllowY + 0.04;
        }
      }
    }
  }

  const mainObj =
    props.spelling?.active || props.runSettings.active
      ? resolveTourMainActor(objs, props.spelling?.tourActorId)
      : (pickPlayMainCharacter(objs) ?? pickFallbackMainActor(objs));
  const curActive = getActiveControlId();
  if (!curActive || !rigMap.has(curActive)) {
    setActiveControlId(mainObj?.id ?? null);
  } else if (props.mode === 'editor' && mainObj && rigMap.has(mainObj.id) && !getDriverCharacterId()) {
    setActiveControlId(mainObj.id);
  }

  if (selectedId && rigMap.has(selectedId) && props.mode === 'editor') {
    const sel = rigMap.get(selectedId)!;
    const r = Math.max(sel.meta.halfExtents.x, sel.meta.halfExtents.z) * sel.meta.scale * 1.15;
    selectionRing.visible = true;
    selectionRing.scale.set(r, r, 1);
    selectionRing.position.set(
      sel.rig.root.position.x,
      sel.rig.root.position.y + 0.14,
      sel.rig.root.position.z,
    );
  } else {
    selectionRing.visible = false;
  }

  rebuildTracks(objs, selectedId);
}
