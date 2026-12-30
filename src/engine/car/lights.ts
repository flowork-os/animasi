import * as THREE from 'three';
import type { ModelRig } from '../../objects/types.ts';
import { mat, shadow } from '../../objects/shared.ts';

export function addProEmergencyLightbar(
  rig: ModelRig,
  parent: THREE.Object3D,
  y: number,
  z: number,
  width = 1.48,
): void {
  const baseMat = mat('#111827', 0.45, 0.6);
  const foot = shadow(new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 0.055, 0.24), baseMat));
  foot.position.set(0, y, z);
  parent.add(foot);

  for (const sx of [-1, 1]) {
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.22), baseMat);
    mount.position.set(sx * width * 0.36, y - 0.035, z);
    parent.add(mount);
  }

  const centerCap = new THREE.Mesh(new THREE.BoxGeometry(width * 0.16, 0.12, 0.3), mat('#e2e8f0', 0.25, 0.72));
  centerCap.position.set(0, y + 0.06, z);
  parent.add(centerCap);

  const redMat = mat('#dc2626', 0.15, 0.1, {
    emissive: new THREE.Color('#ef4444'),
    emissiveIntensity: 1.5,
  });
  const blueMat = mat('#2563eb', 0.15, 0.1, {
    emissive: new THREE.Color('#3b82f6'),
    emissiveIntensity: 0.45,
  });

  const redPod = new THREE.Mesh(new THREE.BoxGeometry(width * 0.38, 0.11, 0.26), redMat);
  redPod.position.set(-width * 0.27, y + 0.06, z);
  parent.add(redPod);

  const bluePod = new THREE.Mesh(new THREE.BoxGeometry(width * 0.38, 0.11, 0.26), blueMat);
  bluePod.position.set(width * 0.27, y + 0.06, z);
  parent.add(bluePod);

  const takedown = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.2, 0.055, 0.04),
    mat('#f8fafc', 0.15, 0.1, { emissive: new THREE.Color('#fef9c3'), emissiveIntensity: 0.8 }),
  );
  takedown.position.set(0, y + 0.06, z - 0.16);
  parent.add(takedown);

  if (!rig.sirenRedMeshes) rig.sirenRedMeshes = [];
  if (!rig.sirenBlueMeshes) rig.sirenBlueMeshes = [];
  rig.sirenRedMeshes.push(redPod);
  rig.sirenBlueMeshes.push(bluePod);
}

/**
 * Adds a sleek LED front & rear lighting cluster cleanly pushed outside beveled faces,
 * wiring headlights, taillights, turn signals, and reverse lamps into rig arrays.
 */
export function addProLightCluster(
  rig: ModelRig,
  parent: THREE.Object3D,
  opts: {
    frontX: number;
    frontY: number;
    frontZ: number;
    frontW?: number;
    frontH?: number;
    rearX: number;
    rearY: number;
    rearZ: number;
    rearW?: number;
    rearH?: number;
    fullRearBar?: boolean;
  },
): void {
  const {
    frontX,
    frontY,
    frontZ,
    frontW = 0.38,
    frontH = 0.12,
    rearX,
    rearY,
    rearZ,
    rearW = 0.42,
    rearH = 0.13,
    fullRearBar = false,
  } = opts;

  const headMat = mat('#fffbe6', 0.16, 0.1, {
    emissive: new THREE.Color('#fff4cc'),
    emissiveIntensity: 0.35,
  });
  const tailMat = mat('#991b1b', 0.2, 0.08, {
    emissive: new THREE.Color('#ef4444'),
    emissiveIntensity: 0.45,
  });
  const housingMat = mat('#0f172a', 0.4, 0.5);

  if (fullRearBar) {
    const barHousing = new THREE.Mesh(
      new THREE.BoxGeometry(rearX * 2 + rearW * 0.6, rearH * 0.85, 0.06),
      housingMat,
    );
    barHousing.position.set(0, rearY, rearZ - 0.015);
    parent.add(barHousing);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(rearX * 2, rearH * 0.42, 0.05), tailMat.clone());
    bar.position.set(0, rearY, rearZ + 0.015);
    parent.add(bar);
    rig.taillightMeshes.push(bar);
  }

  for (const s of [-1, 1]) {
    const fBezel = new THREE.Mesh(new THREE.BoxGeometry(frontW + 0.08, frontH + 0.06, 0.06), housingMat);
    fBezel.position.set(s * frontX, frontY, frontZ + 0.02);
    parent.add(fBezel);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(frontW, frontH, 0.05), headMat.clone());
    hl.position.set(s * frontX, frontY, frontZ - 0.015);
    parent.add(hl);
    rig.headlightMeshes.push(hl);

    const rBezel = new THREE.Mesh(new THREE.BoxGeometry(rearW + 0.08, rearH + 0.06, 0.06), housingMat);
    rBezel.position.set(s * rearX, rearY, rearZ - 0.02);
    parent.add(rBezel);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(rearW, rearH, 0.05), tailMat.clone());
    tl.position.set(s * rearX, rearY, rearZ + 0.015);
    parent.add(tl);
    rig.taillightMeshes.push(tl);

    const sigMat = mat('#d97706', 0.25, 0.05, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0,
    });
    const sf = new THREE.Mesh(new THREE.BoxGeometry(frontW * 0.36, frontH * 0.55, 0.055), sigMat);
    sf.position.set(s * (frontX + frontW * 0.42), frontY - frontH * 0.15, frontZ - 0.02);
    parent.add(sf);

    const sr = new THREE.Mesh(new THREE.BoxGeometry(rearW * 0.32, rearH * 0.52, 0.055), sigMat);
    sr.position.set(s * (rearX + rearW * 0.4), rearY + rearH * 0.12, rearZ + 0.02);
    parent.add(sr);

    if (s < 0) rig.leftSignalMeshes.push(sf, sr);
    else rig.rightSignalMeshes.push(sf, sr);

    const revMat = mat('#e2e8f0', 0.2, 0.08, {
      emissive: new THREE.Color('#f8fafc'),
      emissiveIntensity: 0,
    });
    const rev = new THREE.Mesh(new THREE.BoxGeometry(rearW * 0.28, rearH * 0.42, 0.055), revMat);
    rev.position.set(s * (rearX - rearW * 0.36), rearY - rearH * 0.22, rearZ + 0.02);
    parent.add(rev);
    if (!rig.reverseLightMeshes) rig.reverseLightMeshes = [];
    rig.reverseLightMeshes.push(rev);
  }
}
