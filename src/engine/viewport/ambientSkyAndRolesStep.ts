import type * as THREE from 'three';
import type { AppMode, SceneObject } from '../../sim/types.ts';
import type { SceneRigEntry } from './objectSync.ts';

export interface AmbientSkyAndRolesDeps {
  waterMesh: THREE.Mesh;
  cloudDeckGroup: THREE.Group;
  nightSkyGroup: THREE.Group;
  starPoints: THREE.Object3D;
  auroraGroup: THREE.Group;
  auroraMats: THREE.Material[];
  fireflyPoints: THREE.Object3D;
  fireflyGeo: THREE.BufferGeometry;
  fireflyCount: number;
  fireflyBase: Float32Array;
  primaryRoleRing: THREE.Mesh;
  secondaryRoleRing: THREE.Mesh;
  rigMap: Map<string, SceneRigEntry>;
}

export function stepAmbientSkyAndRoles(
  deps: AmbientSkyAndRolesDeps,
  mode: AppMode,
  objects: SceneObject[],
  activeBiomeWaterBaseY: number,
  activeBiomeWaveAmp: number,
  clockElapsed: number,
): void {
  if (deps.waterMesh.visible) {
    const safeWaveAmp = Number.isFinite(activeBiomeWaveAmp) ? activeBiomeWaveAmp : 0.08;
    deps.waterMesh.position.y = activeBiomeWaterBaseY + Math.sin(clockElapsed * 1.45) * safeWaveAmp;
  }
  if (deps.cloudDeckGroup.visible) {
    for (const cluster of deps.cloudDeckGroup.children) {
      const bx = Number(cluster.userData.baseX ?? 0);
      const spd = Number(cluster.userData.speed ?? 1);
      cluster.position.x = bx + Math.sin(clockElapsed * 0.08 * spd) * 14;
    }
  }
  if (deps.nightSkyGroup.visible) {
    deps.starPoints.rotation.y = clockElapsed * 0.008;
  }
  if (deps.auroraGroup.visible) {
    deps.auroraGroup.children.forEach((band, idx) => {
      const baseY = Number(band.userData.baseY ?? 0);
      band.position.y = baseY + Math.sin(clockElapsed * 0.45 + idx * 1.4) * 3.8;
      band.position.x = Math.sin(clockElapsed * 0.22 + idx * 0.9) * 10;
      const m = deps.auroraMats[idx];
      if (m && 'opacity' in m) {
        (m as THREE.MeshBasicMaterial).opacity = 0.2 + Math.sin(clockElapsed * 0.7 + idx * 1.8) * 0.08;
      }
    });
  }
  if (deps.fireflyPoints.visible) {
    const posAttr = deps.fireflyGeo.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < deps.fireflyCount; i++) {
      const bx = deps.fireflyBase[i * 3];
      const by = deps.fireflyBase[i * 3 + 1];
      const fz = deps.fireflyBase[i * 3 + 2];
      arr[i * 3] = bx + Math.sin(clockElapsed * 0.42 + i * 0.7) * 1.8;
      arr[i * 3 + 1] = by + Math.sin(clockElapsed * 0.85 + i * 1.3) * 0.75;
      arr[i * 3 + 2] = fz + Math.cos(clockElapsed * 0.38 + i * 0.9) * 1.8;
    }
    posAttr.needsUpdate = true;
  }
  if (mode === 'editor') {
    const primaryObj = objects.find((o) => o.isMainVehicle);
    const secondaryObj = objects.find((o) => o.isSecondaryVehicle);
    if (primaryObj && deps.rigMap.has(primaryObj.id)) {
      const pe = deps.rigMap.get(primaryObj.id)!;
      const pr = Math.max(pe.meta.halfExtents.x, pe.meta.halfExtents.z) * pe.meta.scale * 1.28;
      deps.primaryRoleRing.visible = pe.rig.root.visible;
      deps.primaryRoleRing.scale.set(pr, pr, 1);
      deps.primaryRoleRing.position.set(pe.rig.root.position.x, pe.rig.root.position.y + 0.18, pe.rig.root.position.z);
    } else {
      deps.primaryRoleRing.visible = false;
    }
    if (secondaryObj && deps.rigMap.has(secondaryObj.id)) {
      const se = deps.rigMap.get(secondaryObj.id)!;
      const sr = Math.max(se.meta.halfExtents.x, se.meta.halfExtents.z) * se.meta.scale * 1.28;
      deps.secondaryRoleRing.visible = se.rig.root.visible;
      deps.secondaryRoleRing.scale.set(sr, sr, 1);
      deps.secondaryRoleRing.position.set(se.rig.root.position.x, se.rig.root.position.y + 0.18, se.rig.root.position.z);
    } else {
      deps.secondaryRoleRing.visible = false;
    }
  } else {
    deps.primaryRoleRing.visible = false;
    deps.secondaryRoleRing.visible = false;
  }
}
