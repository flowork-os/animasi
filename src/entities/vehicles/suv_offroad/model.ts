import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow, addDecalPlate } from '../../../objects/shared.ts';
import {
  addBadgePlate,
  addExhaustTip,
  addFlareArch,
  addGrilleBars,
  addProLightCluster,
  addProWheelPair,
  addWingMirror,
  addWipers,
  buildProfileExtrude,
  getHoneycombTexture,
} from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 4,
  id: 'suv_offroad',
  name: 'Mobil Off-Road',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#16a34a',
  defaultScale: 1,
  halfExtents: { x: 1.05, y: 0.98, z: 2.3 },
  mass: 2100,
  maxSpeed: 30,
  soundClass: 'sedan',
  tags: ['suv', '4x4', 'offroad', 'mobil'],
  description: 'SUV 4x4 ekspedisi modern dengan snorkel, winch bumper, ban knobby, dan roof rack LED.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, trimMat }) {
    const claddingMat = mat('#181c22', 0.85, 0.08);
    const chromeMat = mat('#cbd5e1', 0.2, 0.88);
    const darkGlass = mat('#0d1624', 0.07, 0.38, { transparent: true, opacity: 0.9 });
    const meshMat = new THREE.MeshStandardMaterial({
      map: getHoneycombTexture(),
      roughness: 0.55,
      metalness: 0.45,
    });

    // Rugged beveled lower SUV body (+shapeX -> -worldZ front)
    const lowerProfile: ReadonlyArray<readonly [number, number]> = [
      [-2.18, 0.54],
      [-2.16, 1.24],
      [-0.78, 1.24],
      [1.06, 1.24],
      [2.16, 1.12],
      [2.18, 0.58],
      [1.82, 0.46],
      [-1.82, 0.48],
    ];
    const lower = shadow(new THREE.Mesh(buildProfileExtrude(lowerProfile, 1.94, 0.09, 0.06, 3), paintMat));
    bodyGroup.add(lower);

    // Tall Defender/Land-Cruiser style upper greenhouse
    const cabProfile: ReadonlyArray<readonly [number, number]> = [
      [-1.96, 1.2],
      [-1.82, 1.88],
      [0.64, 1.9],
      [1.12, 1.2],
    ];
    const cab = shadow(new THREE.Mesh(buildProfileExtrude(cabProfile, 1.78, 0.08, 0.05, 3), paintMat));
    bodyGroup.add(cab);

    // Flush dark glass windows pushed outside beveled surfaces
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.56, 0.06), darkGlass);
    wind.position.set(0, 1.56, -1.03);
    wind.rotation.x = 0.58;
    bodyGroup.add(wind);
    addWipers(bodyGroup, 1.32, -1.16, 1.36, 0.58, claddingMat);

    const rearWin = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.48, 0.06), darkGlass);
    rearWin.position.set(0, 1.57, 1.97);
    rearWin.rotation.x = -0.18;
    bodyGroup.add(rearWin);

    for (const s of [-1, 1]) {
      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 2.38), darkGlass);
      sideGlass.position.set(s * 0.9, 1.57, 0.42);
      bodyGroup.add(sideGlass);
      for (const pz of [-0.08, 0.92]) {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.52, 0.1), claddingMat);
        pillar.position.set(s * 0.905, 1.57, pz);
        bodyGroup.add(pillar);
      }
      // Flared fender arches + running boards
      addFlareArch(bodyGroup, s * 0.96, 0.47, -1.42, 0.49, 0.09, 0.24, claddingMat);
      addFlareArch(bodyGroup, s * 0.96, 0.47, 1.42, 0.49, 0.09, 0.24, claddingMat);
      const step = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 1.75), claddingMat));
      step.position.set(s * 1.0, 0.46, 0);
      bodyGroup.add(step);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.16), claddingMat);
      handle.position.set(s * 0.99, 1.04, -0.04);
      bodyGroup.add(handle);
    }

    // Raised matte black expedition snorkel along right A-pillar
    const snorkelRun = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.9), claddingMat));
    snorkelRun.position.set(1.01, 1.15, -1.35);
    bodyGroup.add(snorkelRun);
    const snorkelUp = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.85, 10), claddingMat));
    snorkelUp.position.set(0.99, 1.58, -0.92);
    snorkelUp.rotation.x = 0.52;
    bodyGroup.add(snorkelUp);
    const snorkelHead = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.16), claddingMat);
    snorkelHead.position.set(0.99, 1.98, -0.72);
    bodyGroup.add(snorkelHead);

    // Winch front bumper, skid plate & D-ring shackles
    const bumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.28, 0.34), claddingMat));
    bumper.position.set(0, 0.58, -2.24);
    bodyGroup.add(bumper);
    const bullHoop = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.07, 0.07), darkSteel));
    bullHoop.position.set(0, 1.06, -2.35);
    bodyGroup.add(bullHoop);
    for (const s of [-0.56, 0.56]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.07), darkSteel);
      leg.position.set(s, 0.88, -2.34);
      bodyGroup.add(leg);
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 6, 12), mat('#ef4444', 0.3, 0.5));
      hook.position.set(s * 0.85, 0.5, -2.41);
      bodyGroup.add(hook);
    }
    const skid = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.34), trimMat));
    skid.position.set(0, 0.43, -2.14);
    skid.rotation.x = 0.28;
    bodyGroup.add(skid);

    // Slatted 4x4 grille
    addGrilleBars(bodyGroup, 1.18, 0.32, 0.94, -2.25, 3, claddingMat, chromeMat, meshMat);

    // Full roof expedition rack + front LED light bar
    for (const s of [-0.74, 0.74]) {
      const rail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 2.2), claddingMat));
      rail.position.set(s, 2.02, 0.42);
      bodyGroup.add(rail);
    }
    for (let z = -0.58; z <= 1.45; z += 0.5) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.04, 0.06), darkSteel);
      slat.position.set(0, 2.02, z);
      bodyGroup.add(slat);
    }
    const ledHousing = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.09, 0.1), claddingMat));
    ledHousing.position.set(0, 2.02, -0.72);
    bodyGroup.add(ledHousing);
    const ledBar = new THREE.Mesh(
      new THREE.BoxGeometry(1.22, 0.055, 0.04),
      mat('#f8fafc', 0.12, 0.1, { emissive: new THREE.Color('#fef9c3'), emissiveIntensity: 0.9 }),
    );
    ledBar.position.set(0, 2.02, -0.78);
    bodyGroup.add(ledBar);
    rig.headlightMeshes.push(ledBar);

    // Full-size knobby spare wheel on tailgate + rear ladder
    const spareTire = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.26, 20), mat('#171a1f', 0.92, 0.04)));
    spareTire.rotation.x = Math.PI / 2;
    spareTire.position.set(0, 1.08, 2.34);
    bodyGroup.add(spareTire);
    const spareRim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.28, 12), mat('#334155', 0.3, 0.8));
    spareRim.rotation.x = Math.PI / 2;
    spareRim.position.set(0, 1.08, 2.34);
    bodyGroup.add(spareRim);

    const rearBumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.22, 0.26), claddingMat));
    rearBumper.position.set(0, 0.56, 2.22);
    bodyGroup.add(rearBumper);

    addWingMirror(bodyGroup, 0.96, 1.28, -0.82, claddingMat, darkSteel, 1.05);
    addExhaustTip(bodyGroup, -0.68, 0.46, 2.18, 0.055, 0.2, chromeMat);

    // Knobby beadlock off-road wheels
    addProWheelPair(rig, root, {
      xOffset: 0.97,
      yCenter: 0.46,
      zPos: -1.42,
      radius: 0.46,
      width: 0.33,
      steerable: true,
      spokeCount: 6,
      spokeStyle: 'beadlock',
      rimColor: '#334155',
      caliperColor: '#f59e0b',
      knobby: true,
      centerLockColor: '#94a3b8',
    });
    addProWheelPair(rig, root, {
      xOffset: 0.97,
      yCenter: 0.46,
      zPos: 1.42,
      radius: 0.46,
      width: 0.33,
      steerable: false,
      spokeCount: 6,
      spokeStyle: 'beadlock',
      rimColor: '#334155',
      caliperColor: '#f59e0b',
      knobby: true,
      centerLockColor: '#94a3b8',
    });

    addProLightCluster(rig, bodyGroup, {
      frontX: 0.78,
      frontY: 0.96,
      frontZ: -2.26,
      frontW: 0.28,
      frontH: 0.14,
      rearX: 0.78,
      rearY: 0.98,
      rearZ: 2.24,
      rearW: 0.24,
      rearH: 0.26,
    });
    addBadgePlate(bodyGroup, '4X4 PRO', 0.48, 0.13, new THREE.Vector3(0, 0.58, -2.42), Math.PI, '#f8fafc', '#0f172a', '#16a34a');
    addBadgePlate(bodyGroup, '4X4 PRO', 0.48, 0.13, new THREE.Vector3(0.62, 0.78, 2.26), 0, '#f8fafc', '#0f172a', '#16a34a');
    addDecalPlate(rig, bodyGroup, 1.75, 0.42, new THREE.Vector3(1.01, 0.92, 0.2), Math.PI / 2);
  },
};

export default objectPlugin;
