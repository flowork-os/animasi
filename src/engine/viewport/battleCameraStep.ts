import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  computeSegmentGroundFloor,
  computeShortsFocusCamera,
  computeSniperAimPoint,
  isMonsterAsset,
  resolveObstructedBattleCamera,
  shouldSnapBattleCamera,
  type BattleCameraPreset,
  type BattleDirectorAngle,
  type BattleSettings,
  type CameraObstacleCylinder,
} from '../../sim/battle.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { getWeaponForObject } from '../../sim/weapons.ts';
import type { ModelRig } from '../models.ts';
import type { AdBillboardEntry } from './adBillboardsSync.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface BattleCameraDeps {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  rigMap: Map<string, SceneRigEntry>;
  brokenSet?: Set<string>;
  adBillboardEntries?: Map<string, AdBillboardEntry>;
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

const SKIP_OBSTACLE_IDS = new Set([
  'road_strip', 'mud_puddle', 'crosswalk', 'speed_bump', 'lane_mark', 'finish_line', 'tire_track',
]);

function collectBattleCamObstacles(
  deps: Pick<BattleCameraDeps, 'rigMap' | 'brokenSet' | 'adBillboardEntries'>,
  heroId: string,
  heroPos: THREE.Vector3,
  desiredPos: THREE.Vector3,
): CameraObstacleCylinder[] {
  const out: CameraObstacleCylinder[] = [];
  const segLen = Math.hypot(desiredPos.x - heroPos.x, desiredPos.z - heroPos.z);
  const maxCheck = segLen + 14;
  deps.rigMap.forEach((e, oid) => {
    if (oid === heroId || !e.rig.root.visible || deps.brokenSet?.has(oid)) return;
    if (SKIP_OBSTACLE_IDS.has(e.meta.assetId)) return;
    const sc = Math.max(0.5, e.meta.scale);
    const height = Math.max(1.0, (e.meta.halfExtents.y || 1) * 2 * sc);
    const radius = Math.max(0.8, Math.max(e.meta.halfExtents.x, e.meta.halfExtents.z) * sc);
    if (height < 1.5 || radius < 0.85) return;
    const pos = e.rig.root.position;
    if (Math.hypot(pos.x - heroPos.x, pos.z - heroPos.z) > maxCheck + radius) return;
    out.push({ x: pos.x, y: pos.y, z: pos.z, radius, height });
  });
  deps.adBillboardEntries?.forEach((entry) => {
    if (!entry.rig.group.visible || entry.smash !== null) return;
    const p = entry.rig.group.position;
    const r = Math.max(1.6, entry.rig.collider.boardW * 0.52);
    const h = Math.max(4.0, entry.rig.collider.boardCenterY + entry.rig.collider.boardH * 0.5);
    if (Math.hypot(p.x - heroPos.x, p.z - heroPos.z) > maxCheck + r) return;
    out.push({ x: p.x, y: p.y, z: p.z, radius: r, height: h });
  });
  return out;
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
  const presetChanged = state.battleLastCamPreset !== camPreset;
  const posRate = camPreset === 'sniper' ? -10.5 : isShortFrame ? -7.2 : isCloseupDirector ? -5.0 : -4.4;
  const lookRate = camPreset === 'sniper' ? -12.0 : isShortFrame ? -10.0 : -6.2;
  const posSmooth = 1 - Math.exp(posRate * dt);
  const lookSmooth = 1 - Math.exp(lookRate * dt);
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
    state.battlePrevSniperTargetId = curLockedId;
    state.battleLockedTargetId = curLockedId;

    let aimDirX = deps.fwdVec.x, aimDirZ = deps.fwdVec.z;
    let lookPtX = fp.x + aimDirX * 65, lookPtY = fp.y + 2.15, lookPtZ = fp.z + aimDirZ * 65;
    if (battleHeroTargetEntry) {
      const aimPt = computeSniperAimPoint(battleHeroTargetEntry.rig.root.position, isMonsterAsset(battleHeroTargetEntry.meta));
      const dx = aimPt.x - fp.x, dz = aimPt.z - fp.z;
      const d = Math.hypot(dx, dz) || 1;
      aimDirX = dx / d; aimDirZ = dz / d;
      lookPtX = aimPt.x; lookPtY = aimPt.y; lookPtZ = aimPt.z;
    }
    deps.camDesired.set(fp.x - aimDirX * 0.45, fp.y + 2.95, fp.z - aimDirZ * 0.45);
    deps.lookTarget.set(lookPtX, lookPtY, lookPtZ);
    targetFov = isShortFrame ? 26 : 30;
  } else {
    deps.restoreSniperHiddenHero();
    state.battleLockedTargetId = null;
    state.battlePrevSniperTargetId = null;
    if (isCloseupDirector) {
      deps.camDesired.set(fp.x - deps.fwdVec.x * 11.5 + deps.rightVec.x * 2.6, fp.y + 5.2, fp.z - deps.fwdVec.z * 11.5 + deps.rightVec.z * 2.6);
      deps.lookTarget.set(fp.x, fp.y + 2.0, fp.z);
      targetFov = isShortFrame ? 42 : 45;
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
      deps.camDesired.set(fp.x - deps.fwdVec.x * 17.5 + deps.rightVec.x * 3.8, fp.y + 7.6, fp.z - deps.fwdVec.z * 17.5 + deps.rightVec.z * 3.8);
      deps.lookTarget.set(fp.x + deps.fwdVec.x * 5.0, fp.y + 2.2, fp.z + deps.fwdVec.z * 5.0);
      targetFov = 52;
    } else {
      const wideH = Math.max(26, mapSz * 0.13);
      const wideDist = Math.max(38, mapSz * 0.18);
      deps.camDesired.set(fp.x + Math.sin(battleZoneCamAngle) * wideDist, Math.max(wideH, fp.y + wideH * 0.82), fp.z + Math.cos(battleZoneCamAngle) * wideDist);
      deps.lookTarget.set(fp.x, fp.y + 1.8, fp.z);
      targetFov = 56;
    }
  }

  if (camPreset !== 'top') {
    const sampleCount = 6;
    const terrainSamples: number[] = [];
    for (let i = 0; i < sampleCount; i++) {
      const t = i / (sampleCount - 1);
      terrainSamples.push(deps.sampleWorldGround(cur.terrain, objs, fp.x + (deps.camDesired.x - fp.x) * t, fp.z + (deps.camDesired.z - fp.z) * t));
    }
    if (camPreset === 'sniper') {
      const gFloor = computeSegmentGroundFloor(terrainSamples, fp.y, 2.2, 2.0);
      if (deps.camDesired.y < gFloor) deps.camDesired.y = gFloor;
    } else {
      const obstacles = collectBattleCamObstacles(deps, battleHeroEntry.meta.id, fp, deps.camDesired);
      const solved = resolveObstructedBattleCamera({
        heroPos: { x: fp.x, y: fp.y, z: fp.z },
        desiredPos: { x: deps.camDesired.x, y: deps.camDesired.y, z: deps.camDesired.z },
        terrainSamples,
        obstacles,
        minGroundClearance: 2.6,
        minDist: 5.5,
        maxLift: camPreset === 'wide' ? 18 : 11.5,
      });
      deps.camDesired.set(solved.x, solved.y, solved.z);
    }
  }

  if (shouldSnapBattleCamera(state.battleCamInit, false)) {
    deps.camera.position.copy(deps.camDesired);
    deps.battleCamLook.copy(deps.lookTarget);
    deps.camera.fov = targetFov;
    deps.camera.updateProjectionMatrix();
    state.battleCamInit = true;
    state.battleLastCamPreset = camPreset;
  } else {
    if (presetChanged) state.battleLastCamPreset = camPreset;
    if (Math.abs(deps.camera.fov - targetFov) > 0.08) {
      deps.camera.fov += (targetFov - deps.camera.fov) * Math.min(1, dt * 6.0);
      deps.camera.updateProjectionMatrix();
    }
    deps.camera.position.lerp(deps.camDesired, posSmooth);
    deps.battleCamLook.lerp(deps.lookTarget, lookSmooth);
  }
  if (deps.scene.fog instanceof THREE.Fog && (camPreset === 'top' || camPreset === 'wide')) {
    deps.scene.fog.near = Math.max(deps.scene.fog.near, mapSz * 0.9);
    deps.scene.fog.far = Math.max(deps.scene.fog.far, mapSz * 2.2);
  }
  deps.camera.lookAt(deps.battleCamLook);
  deps.frameBaseLook.copy(deps.battleCamLook);
  state.frameBaseLookReady = true;
  state.frameAdZoomBlocked = camPreset === 'sniper';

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
