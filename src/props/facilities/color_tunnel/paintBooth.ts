import * as THREE from 'three';
import { mat, shadow } from '../../../objects/shared.ts';
import type { PaintTunnelSpec } from '../../../sim/colorTunnel.ts';
import {
  buildRollerMesh,
  createGrayscaleCurtainTexture,
  createGrayscaleSprayFanTexture,
  createPaintSignTexture,
} from './texturesAndRollers.ts';

export function buildPaintWashBooth(
  bodyGroup: THREE.Group,
  paintSpec: PaintTunnelSpec,
  archCount: number,
  spacing: number,
  trimMat: THREE.MeshStandardMaterial,
  darkSteel: THREE.MeshStandardMaterial,
): void {
  const col = new THREE.Color(paintSpec.hex);
  const archMat = mat(paintSpec.hex, 0.18, 0.14, { emissive: col, emissiveIntensity: 0.34 });
  const tankMat = mat(paintSpec.hex, 0.22, 0.24, { emissive: col, emissiveIntensity: 0.14 });
  const beaconMat = mat(paintSpec.hex, 0.14, 0.06, { emissive: col, emissiveIntensity: 0.65 });
  const rollerMat = mat(paintSpec.hex, 0.52, 0.05, { emissive: col, emissiveIntensity: 0.16 });
  const floorMat = mat(paintSpec.hex, 0.12, 0.22, { transparent: true, opacity: 0.82, emissive: col, emissiveIntensity: 0.2 });
  bodyGroup.userData.paintBoothMats = [archMat, tankMat, beaconMat, rollerMat, floorMat];

  for (let k = 0; k < archCount; k++) {
    const zOff = (k - (archCount - 1) / 2) * spacing;
    const archG = new THREE.Group();
    archG.position.z = zOff;
    const frame = shadow(new THREE.Mesh(new THREE.TorusGeometry(5.05, 0.22, 12, 36, Math.PI), darkSteel));
    frame.position.y = 1.25;
    archG.add(frame);
    const mainBand = shadow(new THREE.Mesh(new THREE.TorusGeometry(4.62, 0.38, 14, 36, Math.PI), archMat));
    mainBand.position.y = 1.25;
    archG.add(mainBand);
    const innerGlow = new THREE.Mesh(
      new THREE.TorusGeometry(4.18, 0.14, 10, 32, Math.PI),
      mat('#ffffff', 0.16, 0.08, { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.55 }),
    );
    innerGlow.position.y = 1.25;
    archG.add(innerGlow);
    for (const sx of [-4.62, 4.62]) {
      const plinth = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 0.32, 16), darkSteel));
      plinth.position.set(sx, 0.16, 0);
      archG.add(plinth);
      const colPost = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 1.65, 16), tankMat));
      colPost.position.set(sx, 1.0, 0);
      archG.add(colPost);
      const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), beaconMat);
      beacon.position.set(sx, 1.96, 0);
      archG.add(beacon);
    }
    bodyGroup.add(archG);
  }

  for (const sx of [-3.4, 3.4]) {
    const beam = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, spacing * (archCount - 1) + 0.6), darkSteel));
    beam.position.set(sx, 4.85, 0);
    bodyGroup.add(beam);
  }

  const tank = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 5.4, 24), tankMat));
  tank.rotation.z = Math.PI / 2;
  tank.position.set(0, 7.1, 0);
  bodyGroup.add(tank);
  for (const sx of [-2.7, 2.7]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 14), trimMat);
    cap.scale.set(0.35, 1, 1);
    cap.position.set(sx, 7.1, 0);
    bodyGroup.add(cap);
  }
  for (const sx of [-3.6, 3.6]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.55, 10), trimMat);
    pipe.position.set(sx, 5.8, 0);
    bodyGroup.add(pipe);
  }

  const signMat = new THREE.MeshBasicMaterial({ map: createPaintSignTexture(paintSpec.nameEn, paintSpec.hex), side: THREE.DoubleSide });
  bodyGroup.userData.paintSignMat = signMat;
  const signFront = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.45), signMat);
  signFront.name = 'paint_sign_front';
  signFront.position.set(0, 6.45, spacing + 0.9);
  bodyGroup.add(signFront);
  const signBack = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.45), signMat);
  signBack.name = 'paint_sign_back';
  signBack.position.set(0, 6.45, -spacing - 0.9);
  signBack.rotation.y = Math.PI;
  bodyGroup.add(signBack);

  const brushL = buildRollerMesh(3.4, 0.72, rollerMat, darkSteel, true);
  brushL.name = 'paint_brush_l';
  brushL.position.set(-2.95, 2.0, -0.5);
  bodyGroup.add(brushL);
  const brushR = buildRollerMesh(3.4, 0.72, rollerMat, darkSteel, true);
  brushR.name = 'paint_brush_r';
  brushR.position.set(2.95, 2.0, -0.5);
  bodyGroup.add(brushR);
  const brushTop = buildRollerMesh(5.6, 0.62, rollerMat, darkSteel, false);
  brushTop.name = 'paint_brush_top';
  brushTop.position.set(0, 3.85, 0.8);
  bodyGroup.add(brushTop);

  const curtainMat = new THREE.MeshBasicMaterial({
    map: createGrayscaleCurtainTexture(), color: col.clone(), transparent: true, opacity: 0.54, side: THREE.DoubleSide, depthWrite: false,
  });
  const curtain = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.6), curtainMat);
  curtain.name = 'paint_curtain';
  curtain.position.set(0, 2.55, 1.6);
  bodyGroup.add(curtain);

  const sprayGroup = new THREE.Group();
  sprayGroup.name = 'paint_spray_group';
  const fanMat = new THREE.MeshBasicMaterial({
    map: createGrayscaleSprayFanTexture(), color: col.clone(), transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false,
  });
  bodyGroup.userData.paintFanMat = fanMat;
  for (const sx of [-3.65, 3.65]) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, spacing * 1.45), darkSteel);
    bar.position.set(sx, 2.5, 0);
    bodyGroup.add(bar);
    for (const sz of [-1.5, 0, 1.5]) {
      const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 8), trimMat);
      nozzle.rotation.z = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
      nozzle.position.set(sx + (sx < 0 ? 0.18 : -0.18), 2.5, sz);
      bodyGroup.add(nozzle);
      const fanHolder = new THREE.Group();
      fanHolder.position.set(sx + (sx < 0 ? 0.25 : -0.25), 2.5, sz);
      fanHolder.rotation.z = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
      const fan = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.9), fanMat);
      fan.position.y = -1.45;
      fanHolder.add(fan);
      sprayGroup.add(fanHolder);
    }
  }
  for (const ox of [-1.9, 0, 1.9]) {
    const topNozzle = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 8), trimMat);
    topNozzle.position.set(ox, 4.95, 0);
    bodyGroup.add(topNozzle);
    const topFan = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.2), fanMat);
    topFan.position.set(ox, 3.3, 0);
    sprayGroup.add(topFan);
  }
  bodyGroup.add(sprayGroup);

  const floorPool = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.16, spacing * archCount + 2.0), floorMat);
  floorPool.name = 'paint_floor_pool';
  floorPool.position.y = 0.08;
  bodyGroup.add(floorPool);
  for (const sx of [-3.85, 3.85]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, spacing * archCount + 1.8), mat('#facc15', 0.32, 0.15));
    rail.position.set(sx, 0.16, 0);
    bodyGroup.add(rail);
  }
}
