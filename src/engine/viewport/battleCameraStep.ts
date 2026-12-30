import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  computeShortsFocusCamera,
  computeSniperAimPoint,
  isMonsterAsset,
  type BattleCameraPreset,
  type BattleDirectorAngle,
  type BattleSettings,
} from '../../sim/battle.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { getWeaponForObject } from '../../sim/weapons.ts';
import type { ModelRig } from '../models.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface BattleCameraDeps {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  rigMap: Map<string, SceneRigEntry>;
  sniperSightLine: THREE.Line;
  sniperSightGeo: THREE.BufferGeometry;
  fwdVec: THREE.Vector3;
  rightVec: THREE.Vector3;
  camDesired: THREE.Vector3;
  lookTarget: THREE.Vector3;
  battleCamLook: THREE.Vector3;
  frameBaseLook: THREE.Vector3;
  restoreSniperHiddenHero: () => void;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  isShortRecording: () => boolean;
}

export interface BattleCameraState {
  battleHeroHiddenForSniperId: string | null;
  battlePrevSniperTargetId: string | null;
  battleLockedTargetId: string | null;
  battleCamInit: boolean;
  battleLastCamPreset: string;
  frameBaseLookReady: boolean;
  frameAdZoomBlocked: boolean;
}

export function stepBattleCamera(
  deps: BattleCameraDeps,
  state: BattleCameraState,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  battleCfg: BattleSettings | undefined,
  battleHeroEntry: { rig: ModelRig; meta: SceneObject },
  battleHeroTargetEntry: { rig: ModelRig; meta: SceneObject } | null,
  camPreset: BattleCameraPreset,
  battleActiveDirectorAngle: BattleDirectorAngle,
  battleZoneCamAngle: number,
  dt: number,
): void {
  deps.controls.enabled = false;
  const isShortFrame = cur.recordAspect === '9:16' || deps.isShortRecording();
  const fp = battleHeroEntry.rig.root.position;
  const fry = battleHeroEntry.rig.root.rotation.y;
  deps.fwdVec.set(-Math.sin(fry), 0, -Math.cos(fry));
  deps.rightVec.set(Math.cos(fry), 0, -Math.sin(fry));
  const isCloseupDirector = battleActiveDirectorAngle === 'closeup';
  const mapSz = Math.max(180, cur.terrain.size);
  let targetFov = 52;
  const posSmooth = 1 - Math.exp((isShortFrame ? -8.5 : camPreset === 'sniper' ? -12.0 : -4.2) * dt);
  const lookSmooth = 1 - Math.exp((isShortFrame ? -12.0 : camPreset === 'sniper' ? -14.0 : -6.2) * dt);
  let sniperTargetSwitched = false;
  const heroSniperSightOn = Boolean(
    battleCfg?.sniperMode || camPreset === 'sniper' || getWeaponForObject(battleHeroEntry.meta).weaponId === 'sniper_rail',
  );

  if (camPreset === 'sniper') {
    if (state.battleHeroHiddenForSniperId !== battleHeroEntry.meta.id) {
      deps.restoreSniperHiddenHero();
      state.battleHeroHiddenForSniperId = battleHeroEntry.meta.id;
    }
    battleHeroEntry.rig.root.visible = false;
    const heroShadowDisc = deps.rigMap.get(battleHeroEntry.meta.id)?.shadowDisc;
    if (heroShadowDisc) heroShadowDisc.visible = false;

    const curLockedId = battleHeroTargetEntry?.meta.id ?? null;
    if (curLockedId !== state.battlePrevSniperTargetId) {
      sniperTargetSwitched = true;
      state.battlePrevSniperTargetId = curLockedId;
    }
    state.battleLockedTargetId = curLockedId;

    let aimDirX = deps.fwdVec.x, aimDirZ = deps.fwdVec.z;
    let lookPtX = fp.x + aimDirX * 65, lookPtY = fp.y + 2.15, lookPtZ = fp.z + aimDirZ * 65;
    if (battleHeroTargetEntry) {
      const aimPt = computeSniperAimPoint(battleHeroTargetEntry.rig.root.position, isMonsterAsset(battleHeroTargetEntry.meta));
      const dx = aimPt.x - fp.x, dz = aimPt.z - fp.z;
      const d = Math.hypot(dx, dz) || 1;
      aimDirX = dx / d; aimDirZ = dz / d;
      lookPtX = aimPt.x; lookPtY = aimPt.y; lookPtZ = aimPt.z;
      if (!battleCfg?.manualControl) {
        let dyaw = Math.atan2(-dx, -dz) - battleHeroEntry.rig.root.rotation.y;
        while (dyaw > Math.PI) dyaw -= Math.PI * 2;
        while (dyaw < -Math.PI) dyaw += Math.PI * 2;
        battleHeroEntry.rig.root.rotation.y += dyaw * (1 - Math.exp(-16 * dt));
      }
    }
    deps.camDesired.set(fp.x - aimDirX * 0.45, fp.y + 2.95, fp.z - aimDirZ * 0.45);
    deps.lookTarget.set(lookPtX, lookPtY, lookPtZ);
    targetFov = isShortFrame ? 26 : 30;
  } else {
    deps.restoreSniperHiddenHero();
    state.battleLockedTargetId = null;
    state.battlePrevSniperTargetId = null;
    if (isCloseupDirector) {
      deps.camDesired.set(fp.x - deps.fwdVec.x * 10.5 + deps.rightVec.x * 2.4, fp.y + 4.4, fp.z - deps.fwdVec.z * 10.5 + deps.rightVec.z * 2.4);
      deps.lookTarget.set(fp.x, fp.y + 2.0, fp.z);
      targetFov = isShortFrame ? 42 : 44;
    } else if (isShortFrame) {
      const solved = computeShortsFocusCamera({ x: fp.x, y: fp.y, z: fp.z }, fry, camPreset, mapSz, battleZoneCamAngle);
      deps.camDesired.set(solved.camPos.x, solved.camPos.y, solved.camPos.z);
      deps.lookTarget.set(solved.lookAt.x, solved.lookAt.y, solved.lookAt.z);
      targetFov = solved.fov;
    } else if (camPreset === 'top') {
      deps.camDesired.set(0, Math.max(168, mapSz * 0.78), Math.max(18, mapSz * 0.08));
      deps.lookTarget.set(0, 0, 0);
      targetFov = 56;
    } else if (camPreset === 'follow') {
      deps.camDesired.set(fp.x - deps.fwdVec.x * 16.5 + deps.rightVec.x * 3.8, fp.y + 6.8, fp.z - deps.fwdVec.z * 16.5 + deps.rightVec.z * 3.8);
      deps.lookTarget.set(fp.x + deps.fwdVec.x * 5.0, fp.y + 2.2, fp.z + deps.fwdVec.z * 5.0);
      targetFov = 52;
    } else {
      const wideH = Math.max(24, mapSz * 0.12);
      const wideDist = Math.max(36, mapSz * 0.17);
      deps.camDesired.set(fp.x + Math.sin(battleZoneCamAngle) * wideDist, Math.max(wideH, fp.y + wideH * 0.8), fp.z + Math.cos(battleZoneCamAngle) * wideDist);
      deps.lookTarget.set(fp.x, fp.y + 1.8, fp.z);
      targetFov = 56;
    }
  }

  if (camPreset !== 'top') {
    const gFloor = deps.sampleWorldGround(cur.terrain, objs, deps.camDesired.x, deps.camDesired.z) + 2.2;
    if (deps.camDesired.y < gFloor) deps.camDesired.y = gFloor;
  }
  if (!state.battleCamInit || state.battleLastCamPreset !== camPreset) {
    deps.camera.position.copy(deps.camDesired);
    deps.battleCamLook.copy(deps.lookTarget);
    deps.camera.fov = targetFov;
    deps.camera.updateProjectionMatrix();
    state.battleCamInit = true;
    state.battleLastCamPreset = camPreset;
  } else {
    if (Math.abs(deps.camera.fov - targetFov) > 0.08) {
      deps.camera.fov += (targetFov - deps.camera.fov) * Math.min(1, dt * 6.5);
      deps.camera.updateProjectionMatrix();
    }
    if (camPreset === 'sniper' && battleHeroTargetEntry) {
      deps.camera.position.copy(deps.camDesired);
      if (sniperTargetSwitched) deps.battleCamLook.lerp(deps.lookTarget, Math.min(1, dt * 16));
      else deps.battleCamLook.copy(deps.lookTarget);
    } else {
      deps.camera.position.lerp(deps.camDesired, posSmooth);
      deps.battleCamLook.lerp(deps.lookTarget, lookSmooth);
    }
  }
  if (deps.scene.fog instanceof THREE.Fog && (camPreset === 'top' || camPreset === 'wide')) {
    deps.scene.fog.near = Math.max(deps.scene.fog.near, mapSz * 0.9);
    deps.scene.fog.far = Math.max(deps.scene.fog.far, mapSz * 2.2);
  }
  deps.camera.lookAt(deps.battleCamLook);
  deps.frameBaseLook.copy(deps.battleCamLook);
  state.frameBaseLookReady = true;
  state.frameAdZoomBlocked = camPreset === 'sniper' || camPreset === 'top' || isCloseupDirector;

  if (heroSniperSightOn && battleHeroTargetEntry) {
    const aimPt = computeSniperAimPoint(battleHeroTargetEntry.rig.root.position, isMonsterAsset(battleHeroTargetEntry.meta));
    const posAttr = deps.sniperSightGeo.getAttribute('position') as THREE.BufferAttribute;
    if (camPreset === 'sniper') {
      const dir = new THREE.Vector3(aimPt.x - deps.camera.position.x, aimPt.y - deps.camera.position.y, aimPt.z - deps.camera.position.z).normalize();
      posAttr.setXYZ(0, deps.camera.position.x + dir.x * 2.2, deps.camera.position.y + dir.y * 2.2 - 0.08, deps.camera.position.z + dir.z * 2.2);
    } else {
      const hYaw = battleHeroEntry.rig.root.rotation.y;
      posAttr.setXYZ(0, fp.x + Math.cos(hYaw) * 0.72 - Math.sin(hYaw) * 1.8, fp.y + 2.1, fp.z - Math.sin(hYaw) * 0.72 - Math.cos(hYaw) * 1.8);
    }
    posAttr.setXYZ(1, aimPt.x, aimPt.y, aimPt.z);
    posAttr.needsUpdate = true;
    deps.sniperSightLine.visible = true;
  } else {
    deps.sniperSightLine.visible = false;
  }
}
