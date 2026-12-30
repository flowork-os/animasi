import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { applyTerrainBrush, sampleTerrainHeight } from '../../sim/physics.ts';
import { pickFallbackMainActor } from '../../sim/actorModes.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportHandle, SimulatorViewportProps } from './types.ts';

export interface PointerControllerDeps {
  canvas: HTMLCanvasElement;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  terrainMesh: THREE.Mesh;
  brushRing: THREE.Mesh;
  selectionRing: THREE.Mesh;
  rigMap: Map<string, SceneRigEntry>;
  runDistMap: Map<string, number>;
  getActiveControlId: () => string | null;
  getProps: () => SimulatorViewportProps;
  getApi: () => SimulatorViewportHandle | null;
}

export interface PointerControllerHandle {
  isDraggingObject: () => boolean;
  isBrushingTerrain: () => boolean;
  dispose: () => void;
}

export function createPointerController(deps: PointerControllerDeps): PointerControllerHandle {
  const {
    canvas, camera, controls, terrainMesh, brushRing, selectionRing,
    rigMap, runDistMap, getActiveControlId, getProps, getApi,
  } = deps;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let isDraggingObj = false;
  let dragObjId: string | null = null;
  let isBrushing = false;
  let pointerDownPos = { x: 0, y: 0 };
  let flattenAnchorY: number | undefined;
  let lastBrushEmit = 0;

  const updatePointer = (ev: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  };

  const onPointerDown = (ev: PointerEvent) => {
    if (ev.button !== 0) return;
    const cur = getProps();
    cur.audioEngine.unlock();
    updatePointer(ev);
    pointerDownPos = { x: ev.clientX, y: ev.clientY };

    if (
      cur.mode === 'play' &&
      cur.battleSettings?.active &&
      (cur.battleSettings.sniperMode || cur.battleSettings.cameraPreset === 'sniper')
    ) {
      getApi()?.fireActiveWeapon();
      return;
    }

    if (cur.mode !== 'editor') return;
    raycaster.setFromCamera(pointer, camera);

    if (cur.runSettings.drawingTrack) {
      const selObj = cur.selectedId ? cur.objects.find((o) => o.id === cur.selectedId) : null;
      const selIsMovable =
        selObj &&
        (selObj.interaction === 'vehicle' ||
          selObj.interaction === 'aircraft' ||
          selObj.interaction === 'character');
      const fallbackActor = pickFallbackMainActor(cur.objects);
      const targetId = selIsMovable
        ? selObj.id
        : (fallbackActor?.id ?? getActiveControlId() ?? cur.objects.find((o) => o.interaction === 'vehicle')?.id);
      if (!targetId) {
        cur.onToast('Pilih kendaraan dulu untuk menggambar lintasan.');
        return;
      }
      const targetObj = cur.objects.find((o) => o.id === targetId);
      const nextNum = (targetObj?.waypoints.length ?? 0) + 1;

      const snapRoots = Array.from(rigMap.values())
        .filter((v) => v.rig.root.visible && v.meta.id !== targetId && v.meta.assetId !== 'road_strip')
        .map((v) => v.rig.root);
      const objHit = raycaster.intersectObjects(snapRoots, true)[0];
      if (objHit) {
        const hitId = objHit.object.userData.objectId as string | undefined;
        const hitEntry = hitId ? rigMap.get(hitId) : undefined;
        if (hitEntry) {
          const hx = Number(hitEntry.rig.root.position.x.toFixed(2));
          const hz = Number(hitEntry.rig.root.position.z.toFixed(2));
          const hy = Number(sampleTerrainHeight(cur.terrain, hx, hz).toFixed(2));
          if (!cur.runSettings.active) runDistMap.delete(targetId);
          cur.onAddWaypoint(targetId, { x: hx, y: hy, z: hz });
          cur.onToast(`Titik #${nextNum} tepat di "${hitEntry.meta.name}"!`);
          return;
        }
      }

      const hit = raycaster.intersectObject(terrainMesh, false)[0];
      if (hit) {
        if (!cur.runSettings.active) runDistMap.delete(targetId);
        cur.onAddWaypoint(targetId, {
          x: Number(hit.point.x.toFixed(2)),
          y: Number(hit.point.y.toFixed(2)),
          z: Number(hit.point.z.toFixed(2)),
        });
      }
      return;
    }

    if (cur.brush.tool !== 'none') {
      const hit = raycaster.intersectObject(terrainMesh, false)[0];
      if (hit) {
        isBrushing = true;
        controls.enabled = false;
        flattenAnchorY = sampleTerrainHeight(cur.terrain, hit.point.x, hit.point.z);
        const nextT = applyTerrainBrush(cur.terrain, hit.point.x, hit.point.z, cur.brush, 0.08, flattenAnchorY);
        cur.onTerrainChange(nextT);
        lastBrushEmit = performance.now();
      }
      return;
    }

    const roots = Array.from(rigMap.values())
      .filter((v) => v.rig.root.visible)
      .map((v) => v.rig.root);
    const hits = raycaster.intersectObjects(roots, true);
    if (hits.length > 0) {
      const objId = hits[0].object.userData.objectId as string | undefined;
      if (objId) {
        cur.onSelectObject(objId);
        if (objId === cur.selectedId) {
          isDraggingObj = true;
          dragObjId = objId;
          controls.enabled = false;
        }
      }
    }
  };

  const onPointerMove = (ev: PointerEvent) => {
    updatePointer(ev);
    const cur = getProps();

    if (cur.mode === 'editor' && cur.brush.tool !== 'none') {
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObject(terrainMesh, false)[0];
      if (hit) {
        brushRing.visible = true;
        brushRing.position.set(hit.point.x, hit.point.y + 0.16, hit.point.z);
        brushRing.scale.set(cur.brush.radius, cur.brush.radius, 1);
        if (isBrushing && performance.now() - lastBrushEmit > 55) {
          const nextT = applyTerrainBrush(cur.terrain, hit.point.x, hit.point.z, cur.brush, 0.08, flattenAnchorY);
          cur.onTerrainChange(nextT);
          lastBrushEmit = performance.now();
        }
      } else {
        brushRing.visible = false;
      }
      return;
    }
    brushRing.visible = false;

    if (isDraggingObj && dragObjId) {
      raycaster.setFromCamera(pointer, camera);
      const hit = raycaster.intersectObject(terrainMesh, false)[0];
      if (hit) {
        const entry = rigMap.get(dragObjId);
        if (entry) {
          const y =
            entry.meta.assetId === 'hot_air_balloon' || entry.meta.assetId === 'ring_gate'
              ? entry.meta.position.y
              : hit.point.y;
          entry.rig.root.position.set(hit.point.x, y, hit.point.z);
          entry.shadowDisc.position.set(hit.point.x, hit.point.y + 0.04, hit.point.z);
          selectionRing.position.set(hit.point.x, y + 0.14, hit.point.z);
        }
      }
    }
  };

  const onPointerUp = (ev: PointerEvent) => {
    if (isBrushing) {
      isBrushing = false;
      controls.enabled = true;
      flattenAnchorY = undefined;
    }
    const cur = getProps();
    if (isDraggingObj && dragObjId) {
      isDraggingObj = false;
      controls.enabled = true;
      const entry = rigMap.get(dragObjId);
      if (entry) {
        cur.onObjectTransform(
          dragObjId,
          {
            x: Number(entry.rig.root.position.x.toFixed(2)),
            y: Number(entry.rig.root.position.y.toFixed(2)),
            z: Number(entry.rig.root.position.z.toFixed(2)),
          },
          entry.rig.root.rotation.y,
        );
      }
      dragObjId = null;
      return;
    }

    const moved = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
    if (moved < 5 && cur.mode === 'editor' && !cur.runSettings.drawingTrack && cur.brush.tool === 'none') {
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const roots = Array.from(rigMap.values()).map((v) => v.rig.root);
      const hits = raycaster.intersectObjects(roots, true);
      if (hits.length === 0) {
        cur.onSelectObject(null);
      }
    }
  };

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);

  return {
    isDraggingObject: () => isDraggingObj,
    isBrushingTerrain: () => isBrushing,
    dispose: () => {
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    },
  };
}
