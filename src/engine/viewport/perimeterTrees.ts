import * as THREE from 'three';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import type { TerrainState } from '../../sim/types.ts';
import {
  computeBorderTreeData,
  getBorderTreePose,
  type BorderTreeData,
} from '../../sim/worldColliders.ts';

export interface PerimeterTreesHandle {
  borderTrunks: THREE.InstancedMesh;
  borderCrowns: THREE.InstancedMesh;
  getBorderTrees: () => BorderTreeData[];
  isDirty: () => boolean;
  clearDirty: () => void;
  applyBorderTreeInstance: (tree: BorderTreeData, nowSec: number) => void;
  layoutPerimeterTrees: (t: TerrainState) => void;
}

export function createPerimeterTrees(
  scene: THREE.Scene,
  initialTerrain: TerrainState,
): PerimeterTreesHandle {
  const borderTreeTrunkGeo = new THREE.CylinderGeometry(0.32, 0.48, 3.0, 6);
  const borderTreeCrownGeo = new THREE.ConeGeometry(2.5, 5.4, 7);
  const borderTreeCount = 96;
  const borderTrunks = new THREE.InstancedMesh(
    borderTreeTrunkGeo,
    new THREE.MeshStandardMaterial({ color: '#5c3c22', roughness: 0.95 }),
    borderTreeCount,
  );
  const borderCrowns = new THREE.InstancedMesh(
    borderTreeCrownGeo,
    new THREE.MeshStandardMaterial({ color: '#2e6333', roughness: 0.9 }),
    borderTreeCount,
  );

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const _treeQuat = new THREE.Quaternion();
  const _treeTiltQuat = new THREE.Quaternion();
  const _treeYawQuat = new THREE.Quaternion();
  const _treeAxis = new THREE.Vector3();
  const _treeUp = new THREE.Vector3(0, 1, 0);
  const _treeOffset = new THREE.Vector3();

  let borderTrees: BorderTreeData[] = [];
  let borderTreeDirty = false;

  const applyBorderTreeInstance = (tree: BorderTreeData, nowSec: number) => {
    const pose = getBorderTreePose(tree, nowSec);
    const effScale = tree.scale * pose.scale;
    _treeYawQuat.setFromAxisAngle(_treeUp, tree.rotY);
    if (pose.tiltRad > 0.001) {
      _treeAxis.set(tree.axisX, 0, tree.axisZ).normalize();
      _treeTiltQuat.setFromAxisAngle(_treeAxis, pose.tiltRad);
      _treeQuat.multiplyQuaternions(_treeTiltQuat, _treeYawQuat);
    } else {
      _treeQuat.copy(_treeYawQuat);
    }
    _treeOffset.set(0, 1.5 * effScale, 0).applyQuaternion(_treeQuat);
    dummy.position.set(tree.x + _treeOffset.x, tree.y + _treeOffset.y, tree.z + _treeOffset.z);
    dummy.quaternion.copy(_treeQuat);
    dummy.scale.set(effScale, effScale, effScale);
    dummy.updateMatrix();
    borderTrunks.setMatrixAt(tree.index, dummy.matrix);

    _treeOffset.set(0, 4.4 * effScale, 0).applyQuaternion(_treeQuat);
    dummy.position.set(tree.x + _treeOffset.x, tree.y + _treeOffset.y, tree.z + _treeOffset.z);
    dummy.quaternion.copy(_treeQuat);
    dummy.scale.set(effScale, effScale, effScale);
    dummy.updateMatrix();
    borderCrowns.setMatrixAt(tree.index, dummy.matrix);
    borderTreeDirty = true;
  };

  const layoutPerimeterTrees = (t: TerrainState) => {
    borderTrees = computeBorderTreeData(borderTreeCount, t.size, (px, pz) =>
      sampleTerrainHeight(t, px, pz),
    );
    for (let i = 0; i < borderTrees.length; i++) {
      applyBorderTreeInstance(borderTrees[i], 0);
      tint.setHSL(0.29 + ((i % 5) - 2) * 0.015, 0.38, 0.28 + (i % 4) * 0.03);
      borderCrowns.setColorAt(i, tint);
    }
    borderTrunks.instanceMatrix.needsUpdate = true;
    borderCrowns.instanceMatrix.needsUpdate = true;
    if (borderCrowns.instanceColor) borderCrowns.instanceColor.needsUpdate = true;
    borderTreeDirty = false;
  };

  layoutPerimeterTrees(initialTerrain);
  scene.add(borderTrunks, borderCrowns);

  return {
    borderTrunks,
    borderCrowns,
    getBorderTrees: () => borderTrees,
    isDirty: () => borderTreeDirty,
    clearDirty: () => {
      borderTreeDirty = false;
    },
    applyBorderTreeInstance,
    layoutPerimeterTrees,
  };
}
