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
  order: 2,
  id: 'cargo_truck',
  name: 'Truk Kargo',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#2563eb',
  defaultScale: 1,
  halfExtents: { x: 1.3, y: 1.85, z: 3.8 },
  mass: 7200,
  maxSpeed: 24,
  soundClass: 'truck',
  tags: ['truk', 'box', 'logistik', 'kargo'],
  description: 'Truk logistik box tertutup dengan fairing aerodinamis, panel bergelombang, dan pengunci pintu belakang.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, chassisMat, trimMat }) {
    const boxWhiteMat = mat('#f1f5f9', 0.42, 0.14);
    const aluMat = mat('#cbd5e1', 0.28, 0.78);
    const rubberMat = mat('#111419', 0.88, 0.06);
    const darkGlass = mat('#0d1624', 0.08, 0.36, { transparent: true, opacity: 0.9 });
    const meshMat = new THREE.MeshStandardMaterial({
      map: getHoneycombTexture(),
      roughness: 0.55,
      metalness: 0.45,
    });

    // Ladder chassis + side underrun protection guards + fuel tank
    for (const sx of [-0.54, 0.54]) {
      const rail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 7.1), chassisMat));
      rail.position.set(sx, 0.68, 0.05);
      bodyGroup.add(rail);
    }
    const fuelTank = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.15, 14), aluMat));
    fuelTank.rotation.x = Math.PI / 2;
    fuelTank.position.set(-0.94, 0.68, -0.58);
    bodyGroup.add(fuelTank);
    for (const s of [-1, 1]) {
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 1.65), aluMat);
      guard.position.set(s * 1.12, 0.62, -0.55);
      bodyGroup.add(guard);
    }

    // Beveled cab-over front cab (+shapeX -> -worldZ front)
    const cabProfile: ReadonlyArray<readonly [number, number]> = [
      [1.46, 0.86],
      [3.42, 0.86],
      [3.48, 1.56],
      [3.32, 2.48],
      [3.0, 2.66],
      [1.48, 2.66],
      [1.42, 2.4],
    ];
    const cab = shadow(new THREE.Mesh(buildProfileExtrude(cabProfile, 2.3, 0.08, 0.06, 3), paintMat));
    bodyGroup.add(cab);

    // Sculpted aerodynamic roof wind deflector fairing leading into cargo box
    const fairingProfile: ReadonlyArray<readonly [number, number]> = [
      [1.42, 2.66],
      [2.82, 2.66],
      [1.56, 3.36],
      [1.42, 3.36],
    ];
    const fairing = shadow(new THREE.Mesh(buildProfileExtrude(fairingProfile, 2.26, 0.07, 0.05, 3), paintMat));
    bodyGroup.add(fairing);

    // Panoramic windshield & wipers
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.82, 0.07), darkGlass);
    wind.position.set(0, 2.08, -3.48);
    wind.rotation.x = 0.17;
    bodyGroup.add(wind);
    addWipers(bodyGroup, 1.72, -3.56, 1.75, 0.17, rubberMat);

    for (const s of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.72, 1.2), darkGlass);
      sw.position.set(s * 1.15, 2.06, -2.5);
      bodyGroup.add(sw);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.18), rubberMat);
      handle.position.set(s * 1.17, 1.48, -2.0);
      bodyGroup.add(handle);
      addFlareArch(bodyGroup, s * 1.13, 0.52, -2.5, 0.56, 0.1, 0.24, rubberMat);
      // Rear tandem fenders + mudflaps
      const mud = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 2.55), rubberMat));
      mud.position.set(s * 1.14, 1.06, 1.75);
      bodyGroup.add(mud);
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.42, 0.04), rubberMat);
      flap.position.set(s * 1.14, 0.62, 3.06);
      bodyGroup.add(flap);
    }

    // Front grille + heavy bumper
    addGrilleBars(bodyGroup, 1.5, 0.54, 1.24, -3.54, 4, rubberMat, aluMat, meshMat);
    const bumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.32, 0.28), darkSteel));
    bumper.position.set(0, 0.72, -3.55);
    bodyGroup.add(bumper);

    // Insulated corrugated aluminum cargo box
    const box = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.48, 2.52, 4.92), boxWhiteMat));
    box.position.set(0, 2.14, 1.08);
    bodyGroup.add(box);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.51, 0.3, 4.94), paintMat);
    stripe.position.set(0, 1.74, 1.08);
    bodyGroup.add(stripe);

    // Vertical exterior box ribs & extruded aluminum corner frame
    for (const s of [-1, 1]) {
      for (const rz of [-1.25, -0.32, 0.61, 1.54, 2.47, 3.4]) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.035, 2.42, 0.08), aluMat);
        rib.position.set(s * 1.25, 2.14, rz);
        bodyGroup.add(rib);
      }
      const railTop = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 4.96), aluMat);
      railTop.position.set(s * 1.24, 3.38, 1.08);
      bodyGroup.add(railTop);
      const railBot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 4.96), aluMat);
      railBot.position.set(s * 1.24, 0.9, 1.08);
      bodyGroup.add(railBot);
    }

    // Rear double barn doors with stainless lock bars & hinges
    const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.46, 0.04), darkSteel);
    doorSeam.position.set(0, 2.14, 3.56);
    bodyGroup.add(doorSeam);
    for (const lx of [-0.36, 0.36]) {
      const lockRod = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.28, 8), aluMat);
      lockRod.position.set(lx, 2.14, 3.58);
      bodyGroup.add(lockRod);
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.06), darkSteel);
      latch.position.set(lx + (lx < 0 ? 0.06 : -0.06), 1.48, 3.6);
      bodyGroup.add(latch);
    }
    const rearStep = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.16, 0.24), trimMat));
    rearStep.position.set(0, 0.68, 3.58);
    bodyGroup.add(rearStep);

    // Amber roof marker LEDs
    for (const mx of [-0.95, -0.35, 0.35, 0.95]) {
      const marker = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.06, 0.06),
        mat('#f59e0b', 0.2, 0.1, { emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0.9 }),
      );
      marker.position.set(mx, 3.36, -1.4);
      bodyGroup.add(marker);
    }

    addWingMirror(bodyGroup, 1.19, 2.02, -2.96, rubberMat, darkSteel, 1.32);
    addExhaustTip(bodyGroup, -0.82, 0.56, 2.85, 0.06, 0.25, darkSteel);

    // Heavy logistics wheels
    addProWheelPair(rig, root, {
      xOffset: 1.13,
      yCenter: 0.5,
      zPos: -2.5,
      radius: 0.5,
      width: 0.34,
      steerable: true,
      spokeCount: 8,
      spokeStyle: 'twin_spoke',
      rimColor: '#94a3b8',
      caliperColor: '#334155',
      centerLockColor: '#1e293b',
    });
    for (const rz of [1.1, 2.4]) {
      addProWheelPair(rig, root, {
        xOffset: 1.12,
        yCenter: 0.5,
        zPos: rz,
        radius: 0.5,
        width: 0.4,
        steerable: false,
        spokeCount: 8,
        spokeStyle: 'twin_spoke',
        rimColor: '#64748b',
        caliperColor: '#334155',
        centerLockColor: '#1e293b',
      });
    }

    addProLightCluster(rig, bodyGroup, {
      frontX: 0.92,
      frontY: 1.06,
      frontZ: -3.56,
      frontW: 0.34,
      frontH: 0.14,
      rearX: 0.94,
      rearY: 0.72,
      rearZ: 3.62,
      rearW: 0.34,
      rearH: 0.12,
    });
    addBadgePlate(bodyGroup, 'CARGO 8', 0.54, 0.14, new THREE.Vector3(0, 0.72, -3.72), Math.PI, '#f8fafc', '#0f172a', '#2563eb');
    addBadgePlate(bodyGroup, 'CARGO 8', 0.54, 0.14, new THREE.Vector3(0, 0.72, 3.72), 0, '#f8fafc', '#0f172a', '#2563eb');
    addDecalPlate(rig, bodyGroup, 3.4, 0.85, new THREE.Vector3(1.29, 2.38, 1.08), Math.PI / 2);
  },
};

export default objectPlugin;
