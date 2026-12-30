import * as THREE from 'three';
import type { ModelRig } from '../../objects/types.ts';
import { shadow } from '../../objects/shared.ts';
import { buildProfileExtrude } from '../realisticCarParts.ts';
import type { TankMaterialPalette } from './textures.ts';

export function addRoofMachineGun(
  parent: THREE.Object3D,
  pos: THREE.Vector3,
  palette: TankMaterialPalette,
  isRemoteStation = true,
): void {
  const g = new THREE.Group();
  g.position.copy(pos);
  if (isRemoteStation) {
    g.add(shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.16, 10), palette.steel)));
    const yoke = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.22), palette.armorDark));
    yoke.position.set(0, 0.16, 0);
    g.add(yoke);
    const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.16), palette.gunMetal);
    sensor.position.set(0.14, 0.24, -0.05);
    g.add(sensor);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.038, 10), palette.opticGlass);
    lens.rotation.y = Math.PI;
    lens.position.set(0.14, 0.24, -0.132);
    g.add(lens);
  }
  const receiverY = isRemoteStation ? 0.25 : 0.1;
  const receiver = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.11, 0.44), palette.gunMetal));
  receiver.position.set(0, receiverY, -0.04);
  g.add(receiver);
  const ammoBox = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.22), palette.bronze);
  ammoBox.position.set(-0.11, receiverY - 0.02, 0.04);
  g.add(ammoBox);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.68, 8), palette.gunMetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, receiverY + 0.015, -0.56);
  g.add(barrel);
  const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.26, 8), palette.steel);
  jacket.rotation.x = Math.PI / 2;
  jacket.position.set(0, receiverY + 0.015, -0.35);
  g.add(jacket);
  parent.add(g);
}

export function addCommanderSight(
  parent: THREE.Object3D,
  pos: THREE.Vector3,
  palette: TankMaterialPalette,
  tall = true,
): void {
  const s = new THREE.Group();
  s.position.copy(pos);
  const h = tall ? 0.3 : 0.2;
  const base = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, h, 10), palette.armorDark));
  base.position.y = h / 2;
  s.add(base);
  const head = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.26), palette.armorDark));
  head.position.set(0, h + 0.07, 0);
  s.add(head);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), palette.opticGlass);
  glass.rotation.y = Math.PI;
  glass.position.set(0, h + 0.07, -0.133);
  s.add(glass);
  parent.add(s);
}

export function addTankDetails(
  parent: THREE.Object3D,
  opts: {
    antennas: ReadonlyArray<readonly [number, number, number, number]>;
    towZFront?: number;
    towZRear?: number;
    towY?: number;
    towX?: number;
    palette: TankMaterialPalette;
  },
): void {
  for (const [ax, ay, az, len] of opts.antennas) {
    const springBase = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.14, 8), opts.palette.rubber);
    springBase.position.set(ax, ay + 0.07, az);
    parent.add(springBase);
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.02, len, 6), opts.palette.gunMetal);
    whip.position.set(ax, ay + 0.14 + len / 2, az + 0.06);
    whip.rotation.x = 0.09;
    parent.add(whip);
  }
  const ty = opts.towY ?? 0.72;
  const tx = opts.towX ?? 0.68;
  for (const zPos of [opts.towZFront, opts.towZRear]) {
    if (zPos === undefined) continue;
    for (const sx of [-tx, tx]) {
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.024, 6, 10, Math.PI * 1.3), opts.palette.steel);
      hook.position.set(sx, ty, zPos);
      hook.rotation.y = Math.PI / 2;
      parent.add(hook);
    }
  }
}

export function addTankLights(
  rig: ModelRig,
  bodyGroup: THREE.Group,
  opts: {
    frontX: number; frontY: number; frontZ: number;
    rearX: number; rearY: number; rearZ: number;
    palette: TankMaterialPalette;
  },
): void {
  const headMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3', emissive: '#fef08a', emissiveIntensity: 0.9, roughness: 0.15, metalness: 0.1,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#ef4444', emissive: '#b91c1c', emissiveIntensity: 0.65, roughness: 0.25, metalness: 0.1,
  });
  for (const sx of [-1, 1] as const) {
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.18), opts.palette.steel);
    guard.position.set(sx * opts.frontX, opts.frontY, opts.frontZ);
    bodyGroup.add(guard);
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.04), headMat);
    hl.position.set(sx * opts.frontX, opts.frontY, opts.frontZ - 0.095);
    bodyGroup.add(hl);
    rig.headlightMeshes.push(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.04), tailMat);
    tl.position.set(sx * opts.rearX, opts.rearY, opts.rearZ + 0.03);
    bodyGroup.add(tl);
    rig.taillightMeshes.push(tl);
  }
}

export function buildArmoredWedge(
  profile: ReadonlyArray<readonly [number, number]>,
  width: number,
  bevelThickness: number,
  bevelSize: number,
  material: THREE.Material,
): THREE.Mesh {
  return shadow(new THREE.Mesh(buildProfileExtrude(profile, width, bevelThickness, bevelSize, 2), material));
}
