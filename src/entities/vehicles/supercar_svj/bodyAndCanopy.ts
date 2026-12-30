import * as THREE from 'three';
import { mat, shadow } from '../../../objects/shared.ts';
import { buildProfileExtrude } from '../../../engine/realisticCarParts.ts';

export function buildSvjBodyAndCanopy(
  bodyGroup: THREE.Group,
  paintMat: THREE.MeshStandardMaterial,
  glassMat: THREE.MeshStandardMaterial,
  carbonMat: THREE.MeshStandardMaterial,
  matteBlack: THREE.MeshStandardMaterial,
  goldV12: THREE.MeshStandardMaterial,
): void {
  const hullProfile: ReadonlyArray<readonly [number, number]> = [
    [2.38, 0.22], [2.44, 0.34], [2.16, 0.56], [1.42, 0.72], [0.86, 0.78],
    [-0.55, 0.84], [-1.58, 0.89], [-2.32, 0.76], [-2.38, 0.42], [-2.18, 0.24], [2.38, 0.22],
  ];
  bodyGroup.add(shadow(new THREE.Mesh(buildProfileExtrude(hullProfile, 1.98, 0.065, 0.04, 3), paintMat)));

  const haunchGeo = new THREE.BoxGeometry(0.24, 0.48, 2.05);
  for (const s of [-1, 1]) {
    const haunch = shadow(new THREE.Mesh(haunchGeo, paintMat));
    haunch.position.set(s * 0.96, 0.52, 1.12);
    haunch.rotation.y = s * 0.03;
    bodyGroup.add(haunch);

    const frontFender = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 1.38), paintMat));
    frontFender.position.set(s * 0.92, 0.46, -1.35);
    bodyGroup.add(frontFender);

    const skirt = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 2.2), carbonMat));
    skirt.position.set(s * 1.03, 0.21, 0.02);
    bodyGroup.add(skirt);

    const scoopOuter = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.78), matteBlack);
    scoopOuter.position.set(s * 0.99, 0.6, 0.62);
    scoopOuter.rotation.x = -0.14;
    bodyGroup.add(scoopOuter);

    const scoopBlade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.045, 0.56), carbonMat);
    scoopBlade.position.set(s * 1.01, 0.61, 0.62);
    scoopBlade.rotation.x = -0.14;
    bodyGroup.add(scoopBlade);

    for (const wz of [-1.36, 1.36]) {
      const well = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.32, 16), matteBlack);
      well.rotation.z = Math.PI / 2;
      well.position.set(s * 0.88, wz < 0 ? 0.34 : 0.37, wz);
      bodyGroup.add(well);
    }

    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.36, 0.02), matteBlack);
    seam.position.set(s * 1.0, 0.56, -0.58);
    seam.rotation.x = 0.32;
    bodyGroup.add(seam);
  }

  const darkGlass = mat('#0f172a', 0.08, 0.85, { transparent: true, opacity: 0.9 });
  const canopyProfile: ReadonlyArray<readonly [number, number]> = [
    [0.92, 0.74], [0.08, 1.15], [-0.74, 1.1], [-1.12, 0.82], [0.92, 0.74],
  ];
  bodyGroup.add(shadow(new THREE.Mesh(buildProfileExtrude(canopyProfile, 1.66, 0.045, 0.03, 2), darkGlass)));

  const roofCap = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 0.96), paintMat));
  roofCap.position.set(0, 1.155, 0.24);
  bodyGroup.add(roofCap);

  const glShield = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.62), glassMat);
  glShield.position.set(0, 0.965, -0.53);
  glShield.rotation.set(Math.PI + 1.08, 0, 0);
  bodyGroup.add(glShield);

  for (const s of [-1, 1]) {
    const snorkel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.72), carbonMat);
    snorkel.position.set(s * 0.62, 1.05, 0.82);
    snorkel.rotation.x = -0.18;
    bodyGroup.add(snorkel);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.06, 0.88), matteBlack);
    pillar.position.set(s * 0.76, 0.96, -0.45);
    pillar.rotation.x = 0.39;
    bodyGroup.add(pillar);
  }

  const seatMat = mat('#1e293b', 0.82, 0.08);
  for (const sx of [-0.36, 0.36]) {
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.36), seatMat);
    seat.position.set(sx, 0.72, 0.12);
    seat.rotation.x = -0.22;
    bodyGroup.add(seat);
  }

  const bayWell = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 1.08), matteBlack);
  bayWell.position.set(0, 0.91, 1.38);
  bayWell.rotation.x = -0.14;
  bodyGroup.add(bayWell);
  for (const sx of [-0.26, 0.26]) {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.82), goldV12);
    bank.position.set(sx, 0.94, 1.36);
    bank.rotation.x = -0.14;
    bodyGroup.add(bank);
  }
  const xBrace = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.85), carbonMat);
  xBrace.position.set(0, 0.99, 1.38);
  xBrace.rotation.set(-0.14, 0.48, 0);
  bodyGroup.add(xBrace);
  const xBrace2 = xBrace.clone();
  xBrace2.rotation.y = -0.48;
  bodyGroup.add(xBrace2);
  for (let l = 0; l < 4; l++) {
    const louver = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.025, 0.09), carbonMat);
    louver.position.set(0, 0.99 - l * 0.045, 1.06 + l * 0.24);
    louver.rotation.x = 0.25;
    bodyGroup.add(louver);
  }
}
