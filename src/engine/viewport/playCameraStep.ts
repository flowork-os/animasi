import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface ActiveBoothCameraInfo {
  actorId: string;
  phase: 'washing' | 'showcase';
  boothPos: THREE.Vector3;
  boothRotY: number;
  boothScale: number;
}

export interface PlayCameraState {
  smoothedLookReady: boolean;
  topFogBoosted: boolean;
  cockpitHiddenId: string | null;
  frameAdZoomBlocked: boolean;
  frameBaseLookReady: boolean;
}

export interface PlayCameraDeps {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  sniperSightLine: THREE.Object3D;
  fwdVec: THREE.Vector3;
  rightVec: THREE.Vector3;
  camDesired: THREE.Vector3;
  lookTarget: THREE.Vector3;
  smoothedLookTarget: THREE.Vector3;
  frameBaseLook: THREE.Vector3;
  restoreCockpitHidden: () => void;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  isShortRecording: () => boolean;
}

export function stepPlayOrEditorCamera(
  deps: PlayCameraDeps,
  state: PlayCameraState,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  activeEntry: SceneRigEntry | null | undefined,
  activeBoothCameraInfo: ActiveBoothCameraInfo | null,
  adZoomOrbitDragging: boolean,
  editorPointerBusy: boolean,
  dt: number,
  clockElapsed: number,
): void {
  if (cur.mode === 'play' && activeEntry) {
    deps.sniperSightLine.visible = false;
    const isShortPlay = cur.recordAspect === '9:16' || deps.isShortRecording();
    const p = activeEntry.rig.root.position;
    const ry = activeEntry.rig.root.rotation.y;
    deps.fwdVec.set(-Math.sin(ry), 0, -Math.cos(ry));
    deps.rightVec.set(Math.cos(ry), 0, -Math.sin(ry));
    const damp = 1 - Math.exp((isShortPlay ? -10.5 : -6.5) * dt);

    const boothShot =
      activeBoothCameraInfo && activeBoothCameraInfo.actorId === activeEntry.meta.id
        ? activeBoothCameraInfo
        : null;
    if (boothShot && (cur.cameraMode === 'follow' || cur.cameraMode === 'cinematic')) {
      deps.controls.enabled = false;
      const zoomDamp = boothShot.phase === 'showcase' ? 1 - Math.exp(-6.5 * dt) : 1 - Math.exp(-4.8 * dt);
      if (boothShot.phase === 'washing') {
        const bRy = boothShot.boothRotY;
        const bFwdX = -Math.sin(bRy);
        const bFwdZ = -Math.cos(bRy);
        const bRightX = Math.cos(bRy);
        const bRightZ = -Math.sin(bRy);
        const sc = boothShot.boothScale || 1;
        const backOff = (isShortPlay ? 21.0 : 14.0) * sc;
        const sideOff = (isShortPlay ? 0.0 : 5.2) * sc;
        const tx = boothShot.boothPos.x - bFwdX * backOff + bRightX * sideOff;
        const tz = boothShot.boothPos.z - bFwdZ * backOff + bRightZ * sideOff;
        const ty = Math.max(deps.sampleWorldGround(cur.terrain, objs, tx, tz) + 2.2, boothShot.boothPos.y + (isShortPlay ? 7.2 : 5.2) * sc);
        deps.camDesired.set(tx, ty, tz);
        deps.camera.position.lerp(deps.camDesired, zoomDamp);
        deps.lookTarget.set(boothShot.boothPos.x, boothShot.boothPos.y + 2.6 * sc, boothShot.boothPos.z);
      } else {
        const sc = activeEntry.meta.scale || 1;
        const baseHeroDist = activeEntry.meta.interaction === 'aircraft' ? 10.5 : Math.max(7.2, activeEntry.meta.halfExtents.z * sc * 3.05);
        const heroDist = isShortPlay ? baseHeroDist * 1.38 : baseHeroDist;
        const heroSide = isShortPlay ? 0.8 : (activeEntry.meta.interaction === 'aircraft' ? 5.2 : Math.max(4.4, activeEntry.meta.halfExtents.x * sc * 2.8));
        const tx = p.x + deps.fwdVec.x * heroDist + deps.rightVec.x * heroSide;
        const tz = p.z + deps.fwdVec.z * heroDist + deps.rightVec.z * heroSide;
        const ty = Math.max(deps.sampleWorldGround(cur.terrain, objs, tx, tz) + 1.3, p.y + Math.max(2.3, activeEntry.meta.halfExtents.y * sc * (isShortPlay ? 2.0 : 1.55)));
        deps.camDesired.set(tx, ty, tz);
        deps.camera.position.lerp(deps.camDesired, zoomDamp);
        deps.lookTarget.set(p.x, p.y + Math.max(1.1, activeEntry.meta.halfExtents.y * sc * 0.72), p.z);
      }
      if (!state.smoothedLookReady) {
        deps.smoothedLookTarget.copy(deps.lookTarget);
        state.smoothedLookReady = true;
      } else {
        deps.smoothedLookTarget.lerp(deps.lookTarget, 1 - Math.exp(-7.2 * dt));
      }
      deps.camera.lookAt(deps.smoothedLookTarget);
      state.frameAdZoomBlocked = true;
    } else if (cur.cameraMode === 'follow') {
      deps.controls.enabled = false;
      const dist = activeEntry.meta.interaction === 'aircraft' ? 14 : activeEntry.meta.interaction === 'character' ? 7 : 10.5;
      const camH = activeEntry.meta.interaction === 'aircraft' ? 4.8 : activeEntry.meta.interaction === 'character' ? 3.2 : 4.2;
      deps.camDesired.set(p.x - deps.fwdVec.x * dist, Math.max(deps.sampleWorldGround(cur.terrain, objs, p.x - deps.fwdVec.x * dist, p.z - deps.fwdVec.z * dist) + 1.5, p.y + camH), p.z - deps.fwdVec.z * dist);
      deps.camera.position.lerp(deps.camDesired, damp);
      const lookAhead = isShortPlay ? 0 : 2.5;
      deps.lookTarget.set(p.x + deps.fwdVec.x * lookAhead, p.y + 1.6, p.z + deps.fwdVec.z * lookAhead);
      if (!state.smoothedLookReady) {
        deps.smoothedLookTarget.copy(deps.lookTarget);
        state.smoothedLookReady = true;
      } else {
        deps.smoothedLookTarget.lerp(deps.lookTarget, 1 - Math.exp(-8.0 * dt));
      }
      deps.camera.lookAt(deps.smoothedLookTarget);
      deps.frameBaseLook.copy(deps.smoothedLookTarget);
      state.frameBaseLookReady = true;
    } else if (cur.cameraMode === 'cinematic') {
      deps.controls.enabled = false;
      const ang = clockElapsed * 0.28;
      deps.camDesired.set(p.x + Math.cos(ang) * 16, p.y + 6.5, p.z + Math.sin(ang) * 16);
      deps.camera.position.lerp(deps.camDesired, damp * (isShortPlay ? 0.95 : 0.6));
      deps.lookTarget.set(p.x, p.y + 1.5, p.z);
      deps.camera.lookAt(deps.lookTarget);
      deps.frameBaseLook.copy(deps.lookTarget);
      state.frameBaseLookReady = true;
    } else if (cur.cameraMode === 'top') {
      deps.controls.enabled = false;
      state.frameAdZoomBlocked = true;
      const mapSz = Math.max(180, cur.terrain.size);
      const topH = isShortPlay ? Math.max(85, mapSz * 0.4) : Math.max(125, mapSz * 0.72);
      const tx = isShortPlay ? p.x : p.x * 0.12;
      const tz = isShortPlay ? p.z : p.z * 0.12;
      deps.camDesired.set(tx, Math.max(topH, p.y + 42), tz + (isShortPlay ? 14 : mapSz * 0.08));
      deps.camera.position.lerp(deps.camDesired, damp);
      deps.camera.lookAt(tx, isShortPlay ? p.y : 0, tz);
      if (deps.scene.fog instanceof THREE.Fog) {
        deps.scene.fog.near = Math.max(cur.visual.fogDistance * 0.42, mapSz * 1.15);
        deps.scene.fog.far = Math.max(cur.visual.fogDistance, mapSz * 2.8);
        state.topFogBoosted = true;
      }
    } else if (cur.cameraMode === 'cockpit') {
      deps.controls.enabled = false;
      state.frameAdZoomBlocked = true;
      if (state.cockpitHiddenId !== activeEntry.meta.id) {
        deps.restoreCockpitHidden();
        state.cockpitHiddenId = activeEntry.meta.id;
      }
      activeEntry.rig.root.visible = false;
      const sc = activeEntry.meta.scale || 1;
      const isChar = activeEntry.meta.interaction === 'character';
      const fwdOff = isChar ? 0.3 : activeEntry.meta.halfExtents.z * sc * 0.85;
      const rawEyeY = isChar ? 1.65 * sc : Math.max(1.85, activeEntry.meta.halfExtents.y * sc * 1.48);
      const camX = p.x + deps.fwdVec.x * fwdOff;
      const camZ = p.z + deps.fwdVec.z * fwdOff;
      const gUnder = deps.sampleWorldGround(cur.terrain, objs, camX, camZ);
      const camY = Math.max(gUnder + 1.35, p.y + rawEyeY);
      const gAhead = deps.sampleWorldGround(cur.terrain, objs, camX + deps.fwdVec.x * 16, camZ + deps.fwdVec.z * 16);
      deps.camera.position.set(camX, camY, camZ);
      deps.lookTarget.set(camX + deps.fwdVec.x * 24, Math.max(gAhead + 1.1, camY - 0.35), camZ + deps.fwdVec.z * 24);
      deps.camera.lookAt(deps.lookTarget);
    } else {
      deps.restoreCockpitHidden();
      deps.controls.enabled = true;
      deps.controls.target.lerp(deps.lookTarget.set(p.x, p.y + 1.4, p.z), damp * (isShortPlay ? 0.95 : 0.5));
      deps.controls.update();
      deps.frameBaseLook.copy(deps.controls.target);
      state.frameBaseLookReady = true;
      if (adZoomOrbitDragging) state.frameAdZoomBlocked = true;
    }
    if (cur.cameraMode !== 'cockpit') deps.restoreCockpitHidden();
    if (cur.cameraMode !== 'top' && state.topFogBoosted) {
      if (deps.scene.fog instanceof THREE.Fog) {
        deps.scene.fog.near = Math.max(25, cur.visual.fogDistance * 0.42);
        deps.scene.fog.far = cur.visual.fogDistance;
      }
      state.topFogBoosted = false;
    }
  } else {
    deps.sniperSightLine.visible = false;
    deps.restoreCockpitHidden();
    if (state.topFogBoosted) {
      if (deps.scene.fog instanceof THREE.Fog) {
        deps.scene.fog.near = Math.max(25, cur.visual.fogDistance * 0.42);
        deps.scene.fog.far = cur.visual.fogDistance;
      }
      state.topFogBoosted = false;
    }
    deps.controls.enabled = !editorPointerBusy;
    if (deps.controls.enabled) deps.controls.update();
  }
}
