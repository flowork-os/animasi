import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import {
  createFloorSoapFoamTexture,
  createFoamCurtainTexture,
  createWashFloorGrateTexture,
  createWashSignTexture,
} from './textures.ts';
import { buildWashBrushesAndSpray } from './brushesAndSpray.ts';

const objectPlugin: ObjectPlugin = {
  order: 44,
  id: 'foam_car_wash',
  name: 'Cuci Mobil Berbusa',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#0284c7',
  defaultScale: 1,
  halfExtents: { x: 4.8, y: 4.4, z: 4.2 },
  mass: 2400,
  maxSpeed: 0,
  tags: ['cuci', 'busa', 'carwash', 'sabun', 'semprot', 'air', 'padam'],
  description: 'Terowongan cuci mobil otomatis dengan tirai busa sabun aktif, semprotan air bertekanan dari segala sisi, sikat rol berputar, serta pemadam asap/api.',
  build3D({ bodyGroup, trimMat }) {
    const steelMat = mat('#cbd5e1', 0.25, 0.78);
    const frameMat = mat('#1e293b', 0.36, 0.56);
    const fasciaMat = mat('#0284c7', 0.24, 0.35);
    const glassMat = new THREE.MeshStandardMaterial({
      color: '#bae6fd',
      roughness: 0.1,
      metalness: 0.25,
      transparent: true,
      opacity: 0.36,
    });
    const ledStripMat = mat('#38bdf8', 0.18, 0.1, {
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 1.0,
    });
    const nozzleMat = mat('#eab308', 0.25, 0.72);

    for (const sx of [-4.35, 4.35]) {
      for (const sz of [-3.15, 0, 3.15]) {
        const plinth = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.34, 0.86), mat('#475569', 0.78, 0.1)));
        plinth.position.set(sx, 0.17, sz);
        bodyGroup.add(plinth);

        const col = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 5.25, 0.46), frameMat));
        col.position.set(sx, 2.75, sz);
        bodyGroup.add(col);

        if (sz !== 0) {
          const bumper = shadow(
            new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.92, 10), mat('#facc15', 0.32, 0.12)),
          );
          bumper.position.set(sx * 0.89, 0.46, sz * 1.15);
          bodyGroup.add(bumper);
          const cap = new THREE.Mesh(
            new THREE.SphereGeometry(0.15, 10, 8),
            mat(sz > 0 ? '#22c55e' : '#38bdf8', 0.2, 0.1, {
              emissive: new THREE.Color(sz > 0 ? '#22c55e' : '#38bdf8'),
              emissiveIntensity: 0.95,
            }),
          );
          cap.position.set(sx * 0.89, 0.94, sz * 1.15);
          bodyGroup.add(cap);
        }
      }

      const beam = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.62, 7.2), fasciaMat));
      beam.position.set(sx, 5.25, 0);
      bodyGroup.add(beam);

      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.7, 5.9), glassMat);
      sideGlass.position.set(sx, 2.48, 0);
      bodyGroup.add(sideGlass);
    }

    const roofDeck = shadow(new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.28, 7.4), frameMat));
    roofDeck.position.set(0, 5.05, 0);
    bodyGroup.add(roofDeck);

    const roofCanopy = shadow(new THREE.Mesh(new THREE.BoxGeometry(9.75, 0.58, 7.65), fasciaMat));
    roofCanopy.position.set(0, 5.45, 0);
    bodyGroup.add(roofCanopy);

    const pumpBox = shadow(new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.68, 2.6), steelMat));
    pumpBox.position.set(0, 6.02, 0);
    bodyGroup.add(pumpBox);
    const soapTank = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.5, 14), mat('#38bdf8', 0.25, 0.25));
    soapTank.rotation.z = Math.PI / 2;
    soapTank.position.set(-1.3, 6.45, 0);
    bodyGroup.add(soapTank);
    const waterTank = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.48, 1.5, 14), mat('#0284c7', 0.25, 0.25));
    waterTank.rotation.z = Math.PI / 2;
    waterTank.position.set(1.3, 6.45, 0);
    bodyGroup.add(waterTank);

    const signTex = createWashSignTexture();
    const signMat = new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.22,
      metalness: 0.12,
      emissive: new THREE.Color('#38bdf8'),
      emissiveMap: signTex,
      emissiveIntensity: 0.42,
    });
    for (const sz of [-3.86, 3.86]) {
      const signPanel = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 1.05), signMat);
      signPanel.position.set(0, 5.46, sz);
      if (sz < 0) signPanel.rotation.y = Math.PI;
      bodyGroup.add(signPanel);

      const led = new THREE.Mesh(new THREE.BoxGeometry(9.1, 0.12, 0.08), ledStripMat);
      led.position.set(0, 4.92, sz);
      bodyGroup.add(led);
    }

    const foamPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 7.8, 12), steelMat);
    foamPipe.rotation.z = Math.PI / 2;
    foamPipe.position.set(0, 4.8, 2.35);
    bodyGroup.add(foamPipe);

    const foamCurtainTex = createFoamCurtainTexture();
    const foamCurtainMat = new THREE.MeshBasicMaterial({
      map: foamCurtainTex,
      color: '#f0f9ff',
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const foamCurtain = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.15), foamCurtainMat);
    foamCurtain.name = 'wash_foam_curtain';
    foamCurtain.position.set(0, 2.7, 2.35);
    bodyGroup.add(foamCurtain);

    const foamCurtainBack = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 3.6), foamCurtainMat);
    foamCurtainBack.position.set(0, 2.85, 2.02);
    bodyGroup.add(foamCurtainBack);

    buildWashBrushesAndSpray(bodyGroup, trimMat, steelMat, nozzleMat);

    const grateTex = createWashFloorGrateTexture();
    const wetPad = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 7.8),
      new THREE.MeshStandardMaterial({
        map: grateTex,
        roughness: 0.14,
        metalness: 0.38,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    wetPad.rotation.x = -Math.PI / 2;
    wetPad.position.y = 0.205;
    wetPad.receiveShadow = true;
    bodyGroup.add(wetPad);

    const floorFoamTex = createFloorSoapFoamTexture();
    const floorFoam = new THREE.Mesh(
      new THREE.PlaneGeometry(7.9, 7.2),
      new THREE.MeshBasicMaterial({
        map: floorFoamTex,
        color: '#f8fafc',
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      }),
    );
    floorFoam.name = 'wash_floor_foam';
    floorFoam.rotation.x = -Math.PI / 2;
    floorFoam.position.y = 0.225;
    bodyGroup.add(floorFoam);
  },
};

export default objectPlugin;
