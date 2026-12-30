import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { VehicleDynState } from '../../sim/physics.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { getCachedCustomModel } from '../modelLoader.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface CameraAndCaptureDeps {
  container: HTMLElement;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  canvas: HTMLCanvasElement;
  waterMesh: THREE.Mesh;
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  actorAirHopMap: Map<string, { vy: number; yOff: number }>;
  sandboxHiddenIds?: Set<string>;
  brokenSet?: Set<string>;
  getActiveBiomeWaterBaseY: () => number;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  flushPendingSyncs: () => void;
  getProps: () => SimulatorViewportProps;
}

export function createCameraAndCaptureApi(deps: CameraAndCaptureDeps) {
  const {
    container, renderer, scene, camera, controls, canvas, waterMesh,
    rigMap, dynMap, actorAirHopMap, sandboxHiddenIds, brokenSet,
    getActiveBiomeWaterBaseY, sampleWorldGround, flushPendingSyncs, getProps,
  } = deps;

  const focusObject = (id: string): boolean => {
    flushPendingSyncs();
    const entry = rigMap.get(id);
    if (!entry) return false;
    sandboxHiddenIds?.delete(id);
    brokenSet?.delete(id);
    entry.rig.root.visible = true;
    entry.shadowDisc.visible = entry.meta.assetId !== 'road_strip';
    const p = entry.rig.root.position;
    const yaw = entry.rig.root.rotation.y || 0;
    const radius =
      Math.max(entry.meta.halfExtents.x, entry.meta.halfExtents.z, 1.2) * (entry.meta.scale || 1);
    const isChar = entry.meta.interaction === 'character';
    const dist = isChar
      ? Math.max(5.5, Math.min(9.5, radius * 4.4))
      : Math.max(7.2, Math.min(18, radius * 3.1));
    const heightOffset = isChar ? 2.4 : Math.max(3.2, radius * 1.15);
    const targetY = p.y + (isChar ? 1.45 : Math.max(1.0, radius * 0.4));
    const camYaw = yaw + 0.52;
    controls.target.set(p.x, targetY, p.z);
    camera.position.set(
      p.x - Math.sin(camYaw) * dist,
      p.y + heightOffset,
      p.z - Math.cos(camYaw) * dist,
    );
    controls.update();
    renderer.render(scene, camera);
    return true;
  };

  const resetCamera = () => {
    controls.target.set(0, 1.5, -2);
    camera.position.set(18, 13, 28);
    controls.update();
  };

  const captureThumbnail = (): string | undefined => {
    try {
      renderer.render(scene, camera);
      return canvas.toDataURL('image/jpeg', 0.6);
    } catch {
      return undefined;
    }
  };

  const captureHighResPng = (w = 1920, h = 1080): string | undefined => {
    try {
      const prevW = container.clientWidth || window.innerWidth;
      const prevH = container.clientHeight || window.innerHeight;
      const prevPr = renderer.getPixelRatio();
      renderer.setPixelRatio(1);
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      const dataUrl = canvas.toDataURL('image/png');
      renderer.setPixelRatio(prevPr);
      renderer.setSize(prevW, prevH, false);
      camera.aspect = prevW / prevH;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
      return dataUrl;
    } catch {
      return undefined;
    }
  };

  const renderPreviewThumbnail = (customModelKey: string): string | undefined => {
    try {
      const preview = getCachedCustomModel(customModelKey);
      if (!preview) return undefined;
      const miniScene = new THREE.Scene();
      miniScene.background = new THREE.Color('#131b29');
      miniScene.add(new THREE.HemisphereLight('#ffffff', '#334155', 1.4));
      const dir = new THREE.DirectionalLight('#fff2cc', 2.0);
      dir.position.set(8, 12, 10);
      miniScene.add(dir);
      miniScene.add(preview);
      const box = new THREE.Box3().setFromObject(preview);
      const center = new THREE.Vector3();
      const size = new THREE.Vector3();
      box.getCenter(center);
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z, 1);
      const miniCam = new THREE.PerspectiveCamera(42, 1, 0.1, maxDim * 20);
      miniCam.position.set(
        center.x + maxDim * 1.15,
        center.y + maxDim * 0.75,
        center.z + maxDim * 1.25,
      );
      miniCam.lookAt(center);

      const prevW = container.clientWidth || window.innerWidth;
      const prevH = container.clientHeight || window.innerHeight;
      renderer.setSize(256, 256, false);
      renderer.render(miniScene, miniCam);
      const thumb = canvas.toDataURL('image/jpeg', 0.8);
      renderer.setSize(prevW, prevH, false);
      renderer.render(scene, camera);
      return thumb;
    } catch {
      return undefined;
    }
  };

  const snapAllObjectsToGround = () => {
    const props = getProps();
    const t = props.terrain;
    const all = props.objects;
    const waterY = getActiveBiomeWaterBaseY();
    actorAirHopMap.clear();
    rigMap.forEach((entry, id) => {
      if (entry.meta.assetId === 'hot_air_balloon' || entry.meta.assetId === 'ring_gate') return;
      const gy = sampleWorldGround(t, all, entry.rig.root.position.x, entry.rig.root.position.z);
      if (entry.meta.interaction === 'aircraft' && !entry.meta.isParked && entry.rig.root.position.y > gy + 0.5) {
        return;
      }
      const isBoatOnWater = entry.meta.assetId === 'kapal_laut' && waterMesh.visible && gy < waterY;
      const targetY = isBoatOnWater ? waterY - 0.12 : gy;
      entry.rig.root.position.y = targetY;
      entry.shadowDisc.position.set(
        entry.rig.root.position.x,
        (isBoatOnWater ? waterY - 0.08 : gy) + 0.04,
        entry.rig.root.position.z,
      );
      entry.shadowDisc.scale.setScalar(entry.meta.scale);
      const ds = dynMap.get(id);
      if (ds) ds.position.y = targetY;
    });
  };

  return {
    focusObject,
    resetCamera,
    captureThumbnail,
    captureHighResPng,
    renderPreviewThumbnail,
    snapAllObjectsToGround,
  };
}
