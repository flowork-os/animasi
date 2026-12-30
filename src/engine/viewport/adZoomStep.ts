import * as THREE from 'three';
import {
  computeAdBillboardZoomCamera,
  isAdZoomSurfaceModeEligible,
  stepAdZoomDirector,
  type AdZoomCandidate,
  type AdZoomDirectorState,
} from '../../sim/adZoomDirector.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { ModelRig } from '../models.ts';
import type { AdBillboardEntry } from './adBillboardsSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface AdZoomStepState {
  adZoomState: AdZoomDirectorState;
  adZoomSavedFov: number;
  adZoomApplied: boolean;
}

export interface AdZoomStepDeps {
  camera: THREE.PerspectiveCamera;
  adBillboardEntries: Map<string, AdBillboardEntry>;
  frameBaseLook: THREE.Vector3;
  adZoomCamPos: THREE.Vector3;
  adZoomLookAt: THREE.Vector3;
  adZoomSavedPos: THREE.Vector3;
  adZoomSavedLook: THREE.Vector3;
  adZoomBlendedLook: THREE.Vector3;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  isShortRecording: () => boolean;
}

export function stepAdZoomPass(
  deps: AdZoomStepDeps,
  state: AdZoomStepState,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  battleActiveNow: boolean,
  battleHeroEntry: { rig: ModelRig; meta: SceneObject } | null | undefined,
  activeEntry: { rig: ModelRig; meta: SceneObject } | null | undefined,
  frameAdZoomBlocked: boolean,
  frameBaseLookReady: boolean,
  clockElapsed: number,
): void {
  const adZoomSurface =
    cur.adSurfaceMode ??
    (battleActiveNow
      ? 'battle'
      : cur.activeStudioSubMode === 'battle'
        ? 'battle'
        : cur.activeStudioSubMode === 'track'
          ? 'track'
          : cur.activeStudioSubMode === 'manual'
            ? 'free'
            : undefined);
  const adZoomEligible =
    cur.mode === 'play' &&
    Boolean(cur.adBillboardsConfig?.enabled) &&
    deps.adBillboardEntries.size > 0 &&
    isAdZoomSurfaceModeEligible(adZoomSurface);
  const adZoomFocusEntry = battleActiveNow && battleHeroEntry ? battleHeroEntry : activeEntry;
  const adZoomFocusPos = adZoomFocusEntry
    ? {
        x: adZoomFocusEntry.rig.root.position.x,
        y: adZoomFocusEntry.rig.root.position.y,
        z: adZoomFocusEntry.rig.root.position.z,
      }
    : null;
  const adZoomCandidates: AdZoomCandidate[] = [];
  if (adZoomEligible) {
    deps.adBillboardEntries.forEach((entry, instanceId) => {
      adZoomCandidates.push({
        instanceId,
        x: entry.rig.group.position.x,
        y: entry.rig.group.position.y,
        z: entry.rig.group.position.z,
        rotationY: entry.rig.group.rotation.y,
        boardCenterY: entry.rig.collider.boardCenterY,
        boardW: entry.rig.collider.boardW,
        boardH: entry.rig.collider.boardH,
        visible: entry.rig.group.visible,
        smashed: entry.smash !== null,
        doubleSided: Boolean(cur.adBillboardsConfig?.doubleSided),
        placementKind: entry.placement.placementKind,
      });
    });
  }
  state.adZoomState = stepAdZoomDirector(state.adZoomState, {
    nowSec: clockElapsed,
    eligible: adZoomEligible,
    blocked: frameAdZoomBlocked || !frameBaseLookReady,
    candidates: adZoomCandidates,
    focusPos: adZoomFocusPos,
    seed: clockElapsed * 1.73 + deps.adBillboardEntries.size * 3.1,
  });
  if (state.adZoomState.phase === 'zooming' && state.adZoomState.blend > 0.001 && adZoomFocusPos) {
    const targetCand = adZoomCandidates.find((c) => c.instanceId === state.adZoomState.targetInstanceId);
    if (targetCand) {
      const isShortZoom = Boolean(cur.recordAspect === '9:16' || deps.isShortRecording());
      const zoomPose = computeAdBillboardZoomCamera(targetCand, adZoomFocusPos, deps.camera.fov, isShortZoom);
      const groundFloor = deps.sampleWorldGround(cur.terrain, objs, zoomPose.camPos.x, zoomPose.camPos.z) + 1.8;
      deps.adZoomCamPos.set(zoomPose.camPos.x, Math.max(groundFloor, zoomPose.camPos.y), zoomPose.camPos.z);
      deps.adZoomLookAt.set(zoomPose.lookAt.x, zoomPose.lookAt.y, zoomPose.lookAt.z);

      deps.adZoomSavedPos.copy(deps.camera.position);
      deps.adZoomSavedLook.copy(deps.frameBaseLook);
      state.adZoomSavedFov = deps.camera.fov;
      state.adZoomApplied = true;

      const b = state.adZoomState.blend;
      deps.camera.position.lerp(deps.adZoomCamPos, b);
      deps.adZoomBlendedLook.copy(deps.frameBaseLook).lerp(deps.adZoomLookAt, b);
      deps.camera.fov = THREE.MathUtils.lerp(state.adZoomSavedFov, zoomPose.targetFov, b);
      deps.camera.updateProjectionMatrix();
      deps.camera.lookAt(deps.adZoomBlendedLook);
    }
  }
}
