import * as THREE from 'three';
import { mat, shadow } from '../../objects/shared.ts';
import type { TankMaterialPalette } from './textures.ts';

export function addSmokeLauncherBank(
  parent: THREE.Object3D,
  pos: THREE.Vector3,
  sideSign: 1 | -1,
  count: number,
  palette: TankMaterialPalette,
): void {
  const bank = new THREE.Group();
  bank.position.copy(pos);
  bank.rotation.y = sideSign * -0.32;
  bank.add(new THREE.Mesh(new THREE.BoxGeometry(0.14 + count * 0.06, 0.12, 0.12), palette.steel));
  for (let i = 0; i < count; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const tube = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.28, 8), palette.gunMetal));
    tube.rotation.x = Math.PI / 2 - 0.36 - row * 0.14;
    tube.position.set((col - 1) * 0.095, 0.05 + row * 0.095, -0.09);
    bank.add(tube);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.03, 8), palette.rubber);
    cap.rotation.x = Math.PI / 2 - 0.36 - row * 0.14;
    cap.position.set((col - 1) * 0.095, 0.1 + row * 0.11, -0.22);
    bank.add(cap);
  }
  parent.add(bank);
}

export function addTurretBasketRack(
  parent: THREE.Object3D,
  width: number,
  height: number,
  depth: number,
  zCenter: number,
  yBottom: number,
  palette: TankMaterialPalette,
): void {
  const rack = new THREE.Group();
  rack.position.set(0, yBottom, zCenter);
  const railMat = palette.steel;
  rack.add(new THREE.Mesh(new THREE.BoxGeometry(width, 0.035, depth), palette.grille));
  for (const ry of [height * 0.5, height]) {
    const rearRail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.035, 0.035), railMat);
    rearRail.position.set(0, ry, depth / 2);
    rack.add(rearRail);
    for (const sx of [-width / 2, width / 2]) {
      const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, depth), railMat);
      sideRail.position.set(sx, ry, 0);
      rack.add(sideRail);
    }
  }
  const rearPosts = Math.max(4, Math.round(width / 0.34));
  for (let i = 0; i <= rearPosts; i++) {
    const px = -width / 2 + (i / rearPosts) * width;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.03, height, 0.03), railMat);
    post.position.set(px, height / 2, depth / 2);
    rack.add(post);
  }
  for (const sx of [-width / 2, width / 2]) {
    for (const sz of [-depth * 0.35, 0, depth * 0.35]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.03, height, 0.03), railMat);
      post.position.set(sx, height / 2, sz);
      rack.add(post);
    }
  }
  const tarp = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, width * 0.62, 10), palette.bronze));
  tarp.rotation.z = Math.PI / 2;
  tarp.position.set(0, 0.17, 0.04);
  rack.add(tarp);
  parent.add(rack);
}

export function addTankCannon(
  parent: THREE.Object3D,
  opts: {
    y: number;
    mantletZ: number;
    mantletW: number;
    mantletH: number;
    barrelLength: number;
    barrelRadius: number;
    evacPosRatio: number;
    evacRadiusScale?: number;
    evacLength?: number;
    hasThermalBands?: boolean;
    coaxOffsetX?: number;
    barrelMat?: THREE.MeshStandardMaterial;
    evacMat?: THREE.MeshStandardMaterial;
    palette: TankMaterialPalette;
  },
): void {
  const bMat = opts.barrelMat ?? opts.palette.gunMetal;
  const eMat = opts.evacMat ?? opts.palette.armorDark;
  const mantlet = shadow(new THREE.Mesh(new THREE.BoxGeometry(opts.mantletW, opts.mantletH, 0.44), opts.palette.armorDark));
  mantlet.position.set(0, opts.y, opts.mantletZ);
  parent.add(mantlet);
  const collar = shadow(new THREE.Mesh(new THREE.CylinderGeometry(opts.barrelRadius * 1.95, opts.barrelRadius * 2.25, 0.34, 12), opts.palette.rubber));
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, opts.y, opts.mantletZ - 0.28);
  parent.add(collar);
  const coax = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 6), opts.palette.gunMetal);
  coax.rotation.x = Math.PI / 2;
  coax.position.set(opts.coaxOffsetX ?? 0.24, opts.y + 0.03, opts.mantletZ - 0.3);
  parent.add(coax);
  const startZ = opts.mantletZ - 0.36;
  const barrel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(opts.barrelRadius * 0.84, opts.barrelRadius * 1.15, opts.barrelLength, 14), bMat));
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, opts.y, startZ - opts.barrelLength / 2);
  parent.add(barrel);
  if (opts.hasThermalBands !== false) {
    for (const ratio of [0.22, 0.62, 0.82]) {
      const rBand = opts.barrelRadius * (1.15 - 0.31 * ratio) + 0.015;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(rBand, rBand, 0.06, 12), opts.palette.steel);
      band.rotation.x = Math.PI / 2;
      band.position.set(0, opts.y, startZ - opts.barrelLength * ratio);
      parent.add(band);
    }
  }
  const evacZ = startZ - opts.barrelLength * opts.evacPosRatio;
  const evacR = opts.barrelRadius * (opts.evacRadiusScale ?? 1.62);
  const evacL = opts.evacLength ?? 0.68;
  const evac = shadow(new THREE.Mesh(new THREE.CylinderGeometry(evacR, evacR, evacL, 14), eMat));
  evac.rotation.x = Math.PI / 2;
  evac.position.set(0, opts.y + 0.012, evacZ);
  parent.add(evac);
  for (const dir of [-1, 1] as const) {
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(dir < 0 ? opts.barrelRadius * 0.96 : evacR, dir < 0 ? evacR : opts.barrelRadius * 1.04, 0.13, 14), eMat);
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0, opts.y + 0.01, evacZ + dir * (evacL / 2 + 0.065));
    parent.add(cone);
  }
  const tipZ = startZ - opts.barrelLength;
  const muzzle = shadow(new THREE.Mesh(new THREE.CylinderGeometry(opts.barrelRadius * 1.18, opts.barrelRadius * 1.1, 0.24, 12), opts.palette.gunMetal));
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, opts.y, tipZ + 0.08);
  parent.add(muzzle);
  const mrs = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.14, 0.04), opts.palette.steel);
  mrs.position.set(0, opts.y + opts.barrelRadius * 1.38, tipZ + 0.14);
  parent.add(mrs);
  const bore = new THREE.Mesh(new THREE.CircleGeometry(opts.barrelRadius * 0.72, 12), mat('#05070a', 0.95, 0.05));
  bore.rotation.y = Math.PI;
  bore.position.set(0, opts.y, tipZ - 0.041);
  parent.add(bore);
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(opts.barrelRadius * 0.92, 0.011, 6, 14), opts.palette.muzzleGlow);
  glowRing.position.set(0, opts.y, tipZ - 0.036);
  parent.add(glowRing);
}
