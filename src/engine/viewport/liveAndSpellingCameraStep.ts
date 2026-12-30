import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { pickSpellingCameraShot } from '../../sim/edu.ts';
import { pickAutoCameraShot } from '../../sim/pluggable.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { ModelRig } from '../models.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface SpellingAndLiveCamDeps {
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  rigMap: Map<string, SceneRigEntry>;
  fwdVec: THREE.Vector3;
  rightVec: THREE.Vector3;
  camDesired: THREE.Vector3;
  lookTarget: THREE.Vector3;
  spellingCamLook: THREE.Vector3;
  frameBaseLook: THREE.Vector3;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  isShortRecording: () => boolean;
}

export function stepSpellingCamera(
  deps: SpellingAndLiveCamDeps,
  state: { spellingCamInit: boolean; frameAdZoomBlocked: boolean },
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  spellingFocusEntry: { rig: ModelRig; meta: SceneObject },
  spellingZoomFactor: number,
  spellingWordIdx: number,
  dt: number,
  clockElapsed: number,
): void {
  deps.controls.enabled = false;
  state.frameAdZoomBlocked = true;
  const isShortFrame = cur.recordAspect === '9:16' || deps.isShortRecording();
  const fp = spellingFocusEntry.rig.root.position;
  const fry = spellingFocusEntry.rig.root.rotation.y;
  deps.fwdVec.set(-Math.sin(fry), 0, -Math.cos(fry));
  deps.rightVec.set(Math.cos(fry), 0, -Math.sin(fry));
  const posSmooth = 1 - Math.exp(-3.8 * dt);
  const lookSmooth = 1 - Math.exp(-6.0 * dt);

  if (cur.cameraMode === 'top') {
    const mapSz = Math.max(180, cur.terrain.size);
    const topH = isShortFrame ? Math.max(85, mapSz * 0.4) : Math.max(135, mapSz * 0.65);
    const tx = isShortFrame ? fp.x : fp.x * 0.25;
    const tz = isShortFrame ? fp.z : fp.z * 0.25;
    deps.camDesired.set(tx, Math.max(topH, fp.y + 42), tz + (isShortFrame ? 14 : mapSz * 0.08));
    deps.lookTarget.set(tx, isShortFrame ? fp.y : 0, tz);
  } else if (cur.cameraMode === 'cinematic') {
    const mapSz = Math.max(180, cur.terrain.size);
    const wideDist = isShortFrame ? 26 : Math.max(32, mapSz * 0.15);
    const wideH = isShortFrame ? 14 : Math.max(19, mapSz * 0.095);
    const orbit = clockElapsed * 0.24;
    deps.camDesired.set(fp.x + Math.sin(orbit) * wideDist, Math.max(wideH, fp.y + wideH * 0.7), fp.z + Math.cos(orbit) * wideDist);
    deps.lookTarget.set(fp.x, fp.y + 1.8, fp.z);
  } else if (isShortFrame) {
    if (spellingZoomFactor > 0.01) {
      const zoomDist = THREE.MathUtils.lerp(17.5, 11.8, spellingZoomFactor);
      const zoomH = THREE.MathUtils.lerp(5.8, 3.8, spellingZoomFactor);
      const sway = Math.sin(clockElapsed * 0.55) * 2.2 * spellingZoomFactor;
      deps.camDesired.set(fp.x - deps.fwdVec.x * zoomDist + deps.rightVec.x * sway, fp.y + zoomH, fp.z - deps.fwdVec.z * zoomDist + deps.rightVec.z * sway);
      deps.lookTarget.set(fp.x + deps.fwdVec.x * 2.5, fp.y + 3.0, fp.z + deps.fwdVec.z * 2.5);
    } else {
      deps.camDesired.set(fp.x - deps.fwdVec.x * 17.5, fp.y + 5.8, fp.z - deps.fwdVec.z * 17.5);
      deps.lookTarget.set(fp.x + deps.fwdVec.x * 10.0, fp.y + 2.8, fp.z + deps.fwdVec.z * 10.0);
    }
  } else if (spellingZoomFactor > 0.01) {
    const zoomDist = THREE.MathUtils.lerp(14.0, 7.6, spellingZoomFactor);
    const zoomH = THREE.MathUtils.lerp(5.2, 2.8, spellingZoomFactor);
    const orbit = clockElapsed * 0.45;
    deps.camDesired.set(
      fp.x + deps.fwdVec.x * Math.cos(orbit) * zoomDist * 0.65 + deps.rightVec.x * zoomDist,
      fp.y + zoomH,
      fp.z + deps.fwdVec.z * Math.cos(orbit) * zoomDist * 0.65 + deps.rightVec.z * zoomDist,
    );
    deps.lookTarget.set(fp.x, fp.y + 2.0, fp.z);
  } else {
    const shot = pickSpellingCameraShot(spellingWordIdx);
    if (shot === 'side_sweep') {
      const drift = Math.sin(clockElapsed * 0.45) * 4.5;
      deps.camDesired.set(fp.x + deps.rightVec.x * 13.5 + deps.fwdVec.x * drift, fp.y + 4.4, fp.z + deps.rightVec.z * 13.5 + deps.fwdVec.z * drift);
      deps.lookTarget.set(fp.x + deps.fwdVec.x * 5.0, fp.y + 1.8, fp.z + deps.fwdVec.z * 5.0);
    } else if (shot === 'low_hero') {
      deps.camDesired.set(fp.x - deps.fwdVec.x * 13.0 + deps.rightVec.x * 3.0, fp.y + 3.6, fp.z - deps.fwdVec.z * 13.0 + deps.rightVec.z * 3.0);
      deps.lookTarget.set(fp.x + deps.fwdVec.x * 12, fp.y + 2.0, fp.z + deps.fwdVec.z * 12);
    } else if (shot === 'high_arc') {
      deps.camDesired.set(fp.x - deps.fwdVec.x * 18.0 + deps.rightVec.x * 5.0, fp.y + 12.5, fp.z - deps.fwdVec.z * 18.0 + deps.rightVec.z * 5.0);
      deps.lookTarget.set(fp.x + deps.fwdVec.x * 8.0, fp.y + 1.5, fp.z + deps.fwdVec.z * 8.0);
    } else {
      deps.camDesired.set(fp.x - deps.fwdVec.x * 15.0 + deps.rightVec.x * 2.2, fp.y + 5.6, fp.z - deps.fwdVec.z * 15.0 + deps.rightVec.z * 2.2);
      deps.lookTarget.set(fp.x + deps.fwdVec.x * 12, fp.y + 2.2, fp.z + deps.fwdVec.z * 12);
    }
  }
  const gFloor = deps.sampleWorldGround(cur.terrain, objs, deps.camDesired.x, deps.camDesired.z) + 1.8;
  if (deps.camDesired.y < gFloor) deps.camDesired.y = gFloor;
  deps.camera.position.lerp(deps.camDesired, posSmooth);
  if (!state.spellingCamInit) {
    deps.spellingCamLook.copy(deps.lookTarget);
    state.spellingCamInit = true;
  } else {
    deps.spellingCamLook.lerp(deps.lookTarget, lookSmooth);
  }
  deps.camera.lookAt(deps.spellingCamLook);
}

export function stepLiveAutoCamera(
  deps: SpellingAndLiveCamDeps,
  state: { lastAutoFocusId: string | null; frameBaseLookReady: boolean },
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  camIntervalSec: number,
  dt: number,
  clockElapsed: number,
): void {
  deps.controls.enabled = false;
  const movers = Array.from(deps.rigMap.values()).filter(
    (e) => e.rig.root.visible && (e.meta.waypoints.length >= 2 || e.meta.interaction === 'vehicle' || e.meta.interaction === 'aircraft' || e.meta.interaction === 'character'),
  );
  if (movers.length === 0) return;
  const shotInterval = Math.max(6, camIntervalSec);
  const focusEntry = movers[Math.floor(clockElapsed / shotInterval) % movers.length];
  if (focusEntry.meta.id !== state.lastAutoFocusId) {
    state.lastAutoFocusId = focusEntry.meta.id;
    cur.onFocusedObjectChange?.(focusEntry.meta);
  }
  const shot = pickAutoCameraShot(clockElapsed, shotInterval);
  const fp = focusEntry.rig.root.position;
  const fry = focusEntry.rig.root.rotation.y;
  deps.fwdVec.set(-Math.sin(fry), 0, -Math.cos(fry));
  deps.rightVec.set(Math.cos(fry), 0, -Math.sin(fry));

  if (shot === 'side') {
    deps.camDesired.set(fp.x + deps.rightVec.x * 13, fp.y + 4.5, fp.z + deps.rightVec.z * 13);
    deps.lookTarget.set(fp.x, fp.y + 1.5, fp.z);
  } else if (shot === 'chase_low') {
    deps.camDesired.set(fp.x - deps.fwdVec.x * 11, fp.y + 2.8, fp.z - deps.fwdVec.z * 11);
    deps.lookTarget.set(fp.x + deps.fwdVec.x * 5, fp.y + 1.5, fp.z + deps.fwdVec.z * 5);
  } else if (shot === 'drone_orbit') {
    const ang = clockElapsed * 0.25;
    deps.camDesired.set(fp.x + Math.cos(ang) * 24, fp.y + 14, fp.z + Math.sin(ang) * 24);
    deps.lookTarget.set(fp.x, fp.y + 1.0, fp.z);
  } else if (shot === 'wide_scenic') {
    const ang = clockElapsed * 0.1;
    deps.camDesired.set(Math.cos(ang) * 66, 26, Math.sin(ang) * 58);
    deps.lookTarget.set(fp.x * 0.4, 1.5, fp.z * 0.4);
  } else {
    deps.camDesired.set(fp.x + deps.fwdVec.x * 14 + deps.rightVec.x * 3.5, fp.y + 2.4, fp.z + deps.fwdVec.z * 14 + deps.rightVec.z * 3.5);
    deps.lookTarget.set(fp.x, fp.y + 1.4, fp.z);
  }
  const isShortLive = cur.recordAspect === '9:16' || deps.isShortRecording();
  if (isShortLive) {
    deps.lookTarget.set(fp.x, fp.y + 1.6, fp.z);
    if (shot === 'wide_scenic') {
      const ang = clockElapsed * 0.16;
      deps.camDesired.set(fp.x + Math.cos(ang) * 28, Math.max(16, fp.y + 14), fp.z + Math.sin(ang) * 28);
    }
  }
  const gFloor = deps.sampleWorldGround(cur.terrain, objs, deps.camDesired.x, deps.camDesired.z) + 1.4;
  if (deps.camDesired.y < gFloor) deps.camDesired.y = gFloor;
  deps.camera.position.lerp(deps.camDesired, 1 - Math.exp((isShortLive ? -7.5 : -3.2) * dt));
  deps.camera.lookAt(deps.lookTarget);
  deps.frameBaseLook.copy(deps.lookTarget);
  state.frameBaseLookReady = true;
}
