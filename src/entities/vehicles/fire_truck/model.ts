import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow, addDecalPlate } from '../../../objects/shared.ts';
import {
  addBadgePlate,
  addExhaustTip,
  addFlareArch,
  addGrilleBars,
  addProEmergencyLightbar,
  addProLightCluster,
  addProWheelPair,
  addWingMirror,
  addWipers,
  buildProfileExtrude,
  getHoneycombTexture,
} from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 6,
  id: 'fire_truck',
  name: 'Truk Pemadam',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#dc2626',
  defaultScale: 1,
  halfExtents: { x: 1.32, y: 1.55, z: 3.45 },
  mass: 7200,
  maxSpeed: 26,
  soundClass: 'truck',
  tags: ['pemadam', 'kebakaran', 'air', 'rescue', 'sirine'],
  description: 'Truk pemadam kebakaran heavy pumper dengan kabin kru panoramik, roller shutter aluminium, tangga atap, dan meriam semprot air.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, chassisMat, trimMat }) {
    const whiteMat = mat('#f8fafc', 0.34, 0.08);
    const yellowMat = mat('#facc15', 0.34, 0.1);
    const chromeMat = mat('#d4dce5', 0.16, 0.92);
    const shutterMat = mat('#cbd5e1', 0.36, 0.65);
    const rubberMat = mat('#111419', 0.88, 0.06);
    const darkGlass = mat('#0d1624', 0.07, 0.38, { transparent: true, opacity: 0.9 });
    const meshMat = new THREE.MeshStandardMaterial({
      map: getHoneycombTexture(),
      roughness: 0.55,
      metalness: 0.45,
    });

    // Heavy ladder chassis
    for (const sx of [-0.56, 0.56]) {
      const rail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 6.45), chassisMat));
      rail.position.set(sx, 0.68, 0.02);
      bodyGroup.add(rail);
    }

    // Beveled flat-front crew cab (+shapeX -> -worldZ front)
    const cabProfile: ReadonlyArray<readonly [number, number]> = [
      [0.85, 0.84],
      [3.04, 0.84],
      [3.12, 1.58],
      [3.02, 2.52],
      [2.82, 2.66],
      [0.85, 2.66],
    ];
    const cab = shadow(new THREE.Mesh(buildProfileExtrude(cabProfile, 2.38, 0.09, 0.06, 3), paintMat));
    bodyGroup.add(cab);

    // White high-vis safety stripe across cab & rear body
    const cabStripe = new THREE.Mesh(new THREE.BoxGeometry(2.43, 0.24, 2.24), whiteMat);
    cabStripe.position.set(0, 1.24, -1.96);
    bodyGroup.add(cabStripe);

    // Wide panoramic crew windshield + wipers
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.82, 0.07), darkGlass);
    wind.position.set(0, 2.08, -3.14);
    wind.rotation.x = 0.08;
    bodyGroup.add(wind);
    addWipers(bodyGroup, 1.72, -3.2, 1.84, 0.08, rubberMat);

    for (const s of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 1.56), darkGlass);
      sw.position.set(s * 1.195, 2.08, -1.96);
      bodyGroup.add(sw);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.74, 0.1), rubberMat);
      pillar.position.set(s * 1.2, 2.08, -1.94);
      bodyGroup.add(pillar);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.18), chromeMat);
      handle.position.set(s * 1.22, 1.48, -1.5);
      bodyGroup.add(handle);
      addFlareArch(bodyGroup, s * 1.16, 0.54, -2.18, 0.58, 0.1, 0.26, rubberMat);
    }

    // Iconic chrome front grille + heavy diamond-plate bumper with siren bell
    addGrilleBars(bodyGroup, 1.42, 0.5, 1.26, -3.17, 4, chromeMat, chromeMat, meshMat);
    const bumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.36, 0.42), yellowMat));
    bumper.position.set(0, 0.72, -3.2);
    bodyGroup.add(bumper);
    const bell = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 0.18, 12), chromeMat));
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0.72, 0.94, -3.32);
    bodyGroup.add(bell);

    // Beveled rear equipment & water tank body
    const rearProfile: ReadonlyArray<readonly [number, number]> = [
      [-3.12, 0.84],
      [-3.12, 2.48],
      [-2.96, 2.58],
      [-0.78, 2.58],
      [-0.78, 0.84],
    ];
    const rearBody = shadow(new THREE.Mesh(buildProfileExtrude(rearProfile, 2.38, 0.08, 0.05, 3), paintMat));
    bodyGroup.add(rearBody);
    const rearStripe = new THREE.Mesh(new THREE.BoxGeometry(2.43, 0.24, 3.88), whiteMat);
    rearStripe.position.set(0, 1.24, 1.18);
    bodyGroup.add(rearStripe);

    // Slatted aluminum roller shutter equipment bays + pump gauge panel
    for (const s of [-1, 1]) {
      for (const bz of [0.22, 1.56, 2.6]) {
        const bayW = bz === 0.22 ? 0.96 : 1.05;
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.02, bayW), darkSteel);
        frame.position.set(s * 1.195, 1.72, bz);
        bodyGroup.add(frame);
        if (bz === 0.22) {
          // Pump control panel with gauges
          const panel = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.86, 0.82), mat('#1e293b', 0.4, 0.6));
          panel.position.set(s * 1.205, 1.72, bz);
          bodyGroup.add(panel);
          for (const gy of [1.9, 1.65]) {
            for (const gz of [0.02, 0.22, 0.42]) {
              const gauge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 10), chromeMat);
              gauge.rotation.z = Math.PI / 2;
              gauge.position.set(s * 1.23, gy, gz);
              bodyGroup.add(gauge);
            }
          }
        } else {
          // Corrugated horizontal slats
          for (let sy = 1.32; sy <= 2.12; sy += 0.16) {
            const slat = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, bayW - 0.1), shutterMat);
            slat.position.set(s * 1.205, sy, bz);
            bodyGroup.add(slat);
          }
        }
      }
      // Rear fender guard
      const mud = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 2.52), rubberMat));
      mud.position.set(s * 1.15, 1.08, 1.38);
      bodyGroup.add(mud);
    }

    // Rear chevron safety bumper + hose reel step
    const rearStep = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.22, 0.34), trimMat));
    rearStep.position.set(0, 0.66, 3.24);
    bodyGroup.add(rearStep);

    // Detailed aluminum roof extension ladder on support racks
    const ladderGroup = new THREE.Group();
    for (const s of [-0.36, 0.36]) {
      const rail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 4.25), chromeMat));
      rail.position.set(s, 0, 0);
      ladderGroup.add(rail);
    }
    for (let i = -1.9; i <= 1.91; i += 0.42) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), trimMat);
      rung.rotation.z = Math.PI / 2;
      rung.position.set(0, 0, i);
      ladderGroup.add(rung);
    }
    ladderGroup.position.set(-0.22, 2.74, 1.15);
    ladderGroup.rotation.x = -0.03;
    bodyGroup.add(ladderGroup);

    // Articulated deck water cannon monitor turret
    const tBase = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.24, 14), darkSteel));
    tBase.position.set(0.62, 2.76, -1.55);
    bodyGroup.add(tBase);
    const tBody = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), paintMat));
    tBody.position.set(0.62, 2.94, -1.55);
    bodyGroup.add(tBody);
    const barrel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.09, 0.88, 12), chromeMat));
    barrel.rotation.x = Math.PI / 2 - 0.24;
    barrel.position.set(0.62, 3.04, -1.96);
    bodyGroup.add(barrel);
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.18, 10), yellowMat);
    nozzle.rotation.x = Math.PI / 2 - 0.24;
    nozzle.position.set(0.62, 3.14, -2.38);
    bodyGroup.add(nozzle);

    // Cab LED emergency lightbar + rear flashing beacons
    addProEmergencyLightbar(rig, bodyGroup, 2.74, -2.42, 1.98);
    for (const s of [-0.95, 0.95]) {
      const pod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.12, 0.16, 10),
        mat(s < 0 ? '#dc2626' : '#2563eb', 0.15, 0.1, {
          emissive: new THREE.Color(s < 0 ? '#ef4444' : '#3b82f6'),
          emissiveIntensity: s < 0 ? 1.4 : 0.45,
        }),
      );
      pod.position.set(s, 2.72, 2.92);
      bodyGroup.add(pod);
      if (!rig.sirenRedMeshes) rig.sirenRedMeshes = [];
      if (!rig.sirenBlueMeshes) rig.sirenBlueMeshes = [];
      if (s < 0) rig.sirenRedMeshes.push(pod);
      else rig.sirenBlueMeshes.push(pod);
    }

    addWingMirror(bodyGroup, 1.23, 2.08, -2.56, chromeMat, darkSteel, 1.32);
    addExhaustTip(bodyGroup, -0.84, 0.56, 3.02, 0.065, 0.24, chromeMat);

    // Heavy fire engine wheels
    addProWheelPair(rig, root, {
      xOffset: 1.15,
      yCenter: 0.52,
      zPos: -2.18,
      radius: 0.52,
      width: 0.36,
      steerable: true,
      spokeCount: 8,
      spokeStyle: 'twin_spoke',
      rimColor: '#cbd5e1',
      caliperColor: '#ef4444',
      centerLockColor: '#dc2626',
    });
    for (const rz of [0.72, 2.02]) {
      addProWheelPair(rig, root, {
        xOffset: 1.13,
        yCenter: 0.52,
        zPos: rz,
        radius: 0.52,
        width: 0.42,
        steerable: false,
        spokeCount: 8,
        spokeStyle: 'twin_spoke',
        rimColor: '#94a3b8',
        caliperColor: '#ef4444',
        centerLockColor: '#dc2626',
      });
    }

    addProLightCluster(rig, bodyGroup, {
      frontX: 0.94,
      frontY: 1.1,
      frontZ: -3.19,
      frontW: 0.34,
      frontH: 0.14,
      rearX: 0.95,
      rearY: 0.98,
      rearZ: 3.19,
      rearW: 0.32,
      rearH: 0.2,
    });
    addBadgePlate(bodyGroup, 'FIRE 01', 0.54, 0.14, new THREE.Vector3(0, 0.72, -3.42), Math.PI, '#facc15', '#dc2626', '#111827');
    addBadgePlate(bodyGroup, 'FIRE 01', 0.54, 0.14, new THREE.Vector3(0, 0.68, 3.42), 0, '#facc15', '#dc2626', '#111827');
    addDecalPlate(rig, bodyGroup, 2.0, 0.54, new THREE.Vector3(1.23, 1.24, 1.3), Math.PI / 2);
  },
};

export default objectPlugin;
