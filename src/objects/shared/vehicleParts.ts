import * as THREE from 'three';
import type { ModelRig } from '../types.ts';

export function mat(
  color: string | number,
  roughness = 0.65,
  metalness = 0.1,
  opts: Partial<THREE.MeshStandardMaterialParameters> = {},
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...opts });
}

export function shadow(mesh: THREE.Mesh, cast = true, receive = true): THREE.Mesh {
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  return mesh;
}

export function addWheelPair(
  rig: ModelRig,
  parent: THREE.Object3D,
  xOffset: number,
  yCenter: number,
  zPos: number,
  radius: number,
  width: number,
  steerable: boolean,
): void {
  const tireMat = mat('#1e2228', 0.92, 0.04);
  const rimMat = mat('#cbd5e1', 0.28, 0.72);

  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * xOffset, yCenter, zPos);

    const spinGroup = new THREE.Group();
    const tire = shadow(new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat));
    tire.rotation.z = Math.PI / 2;
    spinGroup.add(tire);

    const rim = shadow(
      new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.04, 12), rimMat),
      false,
      true,
    );
    rim.rotation.z = Math.PI / 2;
    spinGroup.add(rim);

    spinGroup.add(new THREE.Mesh(new THREE.BoxGeometry(width + 0.07, radius * 0.16, radius * 0.85), mat('#475569', 0.4, 0.6)));
    pivot.add(spinGroup);
    parent.add(pivot);
    rig.wheels.push(spinGroup);
    if (steerable) rig.frontSteerPivots.push(pivot);
  }
}

export function addVehicleLights(
  rig: ModelRig,
  parent: THREE.Object3D,
  halfW: number,
  frontY: number,
  frontZ: number,
  rearY: number,
  rearZ: number,
): void {
  const headMat = mat('#fffbe6', 0.2, 0.1, { emissive: new THREE.Color('#fff4cc'), emissiveIntensity: 0.15 });
  const tailMat = mat('#dc2626', 0.25, 0.08, { emissive: new THREE.Color('#ef4444'), emissiveIntensity: 0.25 });
  const sigLMat = mat('#d97706', 0.28, 0.05, { emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0 });
  const sigRMat = mat('#d97706', 0.28, 0.05, { emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0 });

  for (const s of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), headMat.clone());
    hl.position.set(s * (halfW - 0.34), frontY, frontZ);
    parent.add(hl);
    rig.headlightMeshes.push(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.16, 0.08), tailMat.clone());
    tl.position.set(s * (halfW - 0.34), rearY, rearZ);
    parent.add(tl);
    rig.taillightMeshes.push(tl);

    const sigMat = s < 0 ? sigLMat.clone() : sigRMat.clone();
    const sf = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.08), sigMat);
    sf.position.set(s * (halfW - 0.12), frontY, frontZ);
    parent.add(sf);

    const sr = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.08), sigMat);
    sr.position.set(s * (halfW - 0.12), rearY, rearZ);
    parent.add(sr);

    const revMat = mat('#e2e8f0', 0.2, 0.08, { emissive: new THREE.Color('#f8fafc'), emissiveIntensity: 0 });
    const rev = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), revMat);
    rev.position.set(s * (halfW - 0.56), rearY, rearZ);
    parent.add(rev);
    if (!rig.reverseLightMeshes) rig.reverseLightMeshes = [];
    rig.reverseLightMeshes.push(rev);

    if (s < 0) rig.leftSignalMeshes.push(sf, sr);
    else rig.rightSignalMeshes.push(sf, sr);
  }
}

export function addEmergencyLightbar(
  rig: ModelRig,
  parent: THREE.Object3D,
  y: number,
  z: number,
  width = 1.15,
): void {
  const barBase = new THREE.Mesh(new THREE.BoxGeometry(width + 0.14, 0.08, 0.28), mat('#1e293b', 0.55, 0.4));
  barBase.position.set(0, y, z);
  parent.add(barBase);
  const red = new THREE.Mesh(new THREE.BoxGeometry(width * 0.46, 0.16, 0.24), mat('#dc2626', 0.18, 0.1, { emissive: new THREE.Color('#ef4444'), emissiveIntensity: 1.4 }));
  red.position.set(-width * 0.25, y + 0.11, z);
  parent.add(red);
  const blue = new THREE.Mesh(new THREE.BoxGeometry(width * 0.46, 0.16, 0.24), mat('#2563eb', 0.18, 0.1, { emissive: new THREE.Color('#3b82f6'), emissiveIntensity: 0.4 }));
  blue.position.set(width * 0.25, y + 0.11, z);
  parent.add(blue);
  if (!rig.sirenRedMeshes) rig.sirenRedMeshes = [];
  if (!rig.sirenBlueMeshes) rig.sirenBlueMeshes = [];
  rig.sirenRedMeshes.push(red);
  rig.sirenBlueMeshes.push(blue);
}

export function addDecalPlate(
  rig: ModelRig,
  parent: THREE.Object3D,
  w: number,
  h: number,
  pos: THREE.Vector3,
  rotY = Math.PI / 2,
): void {
  const plateMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, visible: false });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), plateMat);
  mesh.position.copy(pos);
  mesh.rotation.y = rotY;
  parent.add(mesh);
  rig.decalMesh = mesh;
}
