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
  order: 1,
  id: 'dump_truck',
  name: 'Truk Dump',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#e08b1a',
  defaultScale: 1,
  halfExtents: { x: 1.35, y: 1.45, z: 3.35 },
  mass: 6500,
  maxSpeed: 22,
  soundClass: 'truck',
  tags: ['truk', 'berat', 'dump', 'proyek'],
  description: 'Truk angkut material heavy-duty dengan bak baja berusuk, hidraulik, dan lampu kabin.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, chassisMat, trimMat }) {
    const chromeMat = mat('#d4dce5', 0.16, 0.92);
    const rubberMat = mat('#111419', 0.9, 0.05);
    const bedSteelMat = mat('#334155', 0.62, 0.45);
    const darkGlass = mat('#0d1624', 0.08, 0.35, { transparent: true, opacity: 0.88 });
    const meshMat = new THREE.MeshStandardMaterial({
      map: getHoneycombTexture(),
      roughness: 0.55,
      metalness: 0.5,
    });

    // Heavy ladder chassis rails + crossmembers
    for (const sx of [-0.54, 0.54]) {
      const rail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 6.22), chassisMat));
      rail.position.set(sx, 0.72, 0.05);
      bodyGroup.add(rail);
    }
    const fuelTankL = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.05, 16), chromeMat));
    fuelTankL.rotation.x = Math.PI / 2;
    fuelTankL.position.set(-0.96, 0.74, -0.35);
    bodyGroup.add(fuelTankL);
    const batteryBoxR = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.44, 0.78), darkSteel));
    batteryBoxR.position.set(0.95, 0.74, -0.25);
    bodyGroup.add(batteryBoxR);

    // Sculpted beveled cab profile (+shapeX -> -worldZ front)
    const cabProfile: ReadonlyArray<readonly [number, number]> = [
      [0.85, 0.92],
      [2.88, 0.92],
      [2.96, 1.56],
      [2.78, 2.38],
      [2.48, 2.58],
      [0.92, 2.58],
      [0.82, 2.38],
    ];
    const cabGeo = buildProfileExtrude(cabProfile, 2.36, 0.08, 0.06, 3);
    const cab = shadow(new THREE.Mesh(cabGeo, paintMat));
    bodyGroup.add(cab);

    // Dark recessed panoramic windshield (+bevel clearance)
    const wind = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.78, 0.07), darkGlass);
    wind.position.set(0, 2.02, -2.97);
    wind.rotation.x = 0.21;
    bodyGroup.add(wind);
    addWipers(bodyGroup, 1.66, -3.05, 1.75, 0.21, rubberMat);

    // Sun visor eyebrow above windshield
    const visor = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.14, 0.28), rubberMat));
    visor.position.set(0, 2.48, -2.94);
    visor.rotation.x = 0.24;
    bodyGroup.add(visor);

    // Side cab windows + door handle accents
    for (const s of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.68, 1.18), darkGlass);
      sw.position.set(s * 1.18, 2.0, -1.86);
      bodyGroup.add(sw);
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.7, 0.09), rubberMat);
      pillar.position.set(s * 1.185, 2.0, -1.8);
      bodyGroup.add(pillar);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.18), chromeMat);
      handle.position.set(s * 1.2, 1.46, -1.36);
      bodyGroup.add(handle);
      // Crew step tread
      const step = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.62), trimMat));
      step.position.set(s * 1.18, 0.66, -1.32);
      bodyGroup.add(step);
    }

    // Front radiator grille + steel bumper
    addGrilleBars(bodyGroup, 1.48, 0.56, 1.25, -3.03, 4, rubberMat, chromeMat, meshMat);
    const bumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.34, 0.34), darkSteel));
    bumper.position.set(0, 0.76, -3.05);
    bodyGroup.add(bumper);
    const skid = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 0.26), trimMat));
    skid.position.set(0, 0.56, -2.98);
    skid.rotation.x = 0.22;
    bodyGroup.add(skid);

    // Front wheel arch flares
    for (const s of [-1, 1]) {
      addFlareArch(bodyGroup, s * 1.16, 0.54, -2.1, 0.58, 0.11, 0.28, rubberMat);
    }

    // Wing mirrors on wide truck brackets
    addWingMirror(bodyGroup, 1.22, 1.98, -2.35, rubberMat, darkSteel, 1.35);

    // Twin vertical chrome exhaust stacks behind cab
    for (const s of [-0.98, 0.98]) {
      const stack = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.072, 1.78, 12), chromeMat));
      stack.position.set(s, 1.95, -0.78);
      bodyGroup.add(stack);
      const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.85, 10, 1, true), darkSteel);
      guard.position.set(s, 1.72, -0.78);
      bodyGroup.add(guard);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.24, 10), chromeMat);
      tip.position.set(s, 2.86, -0.7);
      tip.rotation.x = 0.45;
      bodyGroup.add(tip);
    }

    // Telescopic hydraulic dump cylinder behind cab
    const cylBase = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.85, 12), darkSteel));
    cylBase.position.set(0, 1.3, -0.58);
    cylBase.rotation.x = -0.14;
    bodyGroup.add(cylBase);
    const cylRod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.95, 12), chromeMat);
    cylRod.position.set(0, 1.92, -0.5);
    cylRod.rotation.x = -0.14;
    bodyGroup.add(cylRod);

    // Heavy ribbed steel dump bed with cab guard canopy
    const bedFloor = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.44, 0.22, 3.84), bedSteelMat));
    bedFloor.position.set(0, 1.0, 1.28);
    bodyGroup.add(bedFloor);

    const bedFront = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.36, 0.16), paintMat));
    bedFront.position.set(0, 1.76, -0.56);
    bedFront.rotation.x = -0.1;
    bodyGroup.add(bedFront);

    // Cab rock-guard brow over cab roof
    const cabGuard = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.88), paintMat));
    cabGuard.position.set(0, 2.52, -0.94);
    cabGuard.rotation.x = 0.12;
    bodyGroup.add(cabGuard);

    for (const s of [-1, 1]) {
      const wall = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.16, 3.86), paintMat));
      wall.position.set(s * 1.16, 1.66, 1.28);
      bodyGroup.add(wall);
      const topRail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 3.9), darkSteel));
      topRail.position.set(s * 1.16, 2.26, 1.28);
      bodyGroup.add(topRail);
      // Structural vertical side ribs
      for (const rz of [-0.08, 0.62, 1.32, 2.02, 2.72]) {
        const rib = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.08, 0.11), bedSteelMat));
        rib.position.set(s * 1.26, 1.65, rz);
        bodyGroup.add(rib);
      }
      // Rear tandem mudguard + rubber mudflap
      const mud = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 2.55), rubberMat));
      mud.position.set(s * 1.16, 1.12, 1.42);
      bodyGroup.add(mud);
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.04), rubberMat);
      flap.position.set(s * 1.16, 0.66, 2.74);
      bodyGroup.add(flap);
    }

    // Slanted ribbed tailgate
    const tail = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.44, 1.14, 0.15), bedSteelMat));
    tail.position.set(0, 1.65, 3.16);
    tail.rotation.x = 0.08;
    bodyGroup.add(tail);
    for (const ty of [1.34, 1.68, 2.02]) {
      const tr = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.08, 0.08), darkSteel);
      tr.position.set(0, ty, 3.24);
      bodyGroup.add(tr);
    }

    // Sculpted gravel / sand mound inside bed
    const moundGeo = new THREE.SphereGeometry(1.06, 16, 10);
    moundGeo.scale(1.02, 0.56, 1.68);
    const mound = shadow(new THREE.Mesh(moundGeo, mat('#b89763', 0.96, 0.0)));
    mound.position.set(0, 1.54, 1.32);
    bodyGroup.add(mound);

    // Roof amber beacon & air horns
    const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.08, 12), darkSteel);
    beaconBase.position.set(0, 2.66, -2.05);
    bodyGroup.add(beaconBase);
    const beacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.14, 0.18, 12),
      mat('#f59e0b', 0.18, 0.1, { emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0.95 }),
    );
    beacon.position.set(0, 2.76, -2.05);
    bodyGroup.add(beacon);
    for (const s of [-0.62, 0.62]) {
      const horn = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.03, 0.42, 10), chromeMat);
      horn.rotation.x = Math.PI / 2;
      horn.position.set(s, 2.68, -2.18);
      bodyGroup.add(horn);
    }

    // Heavy-duty multi-spoke wheels with brake rotors & calipers
    addProWheelPair(rig, root, {
      xOffset: 1.15,
      yCenter: 0.52,
      zPos: -2.1,
      radius: 0.52,
      width: 0.36,
      steerable: true,
      spokeCount: 8,
      spokeStyle: 'twin_spoke',
      rimColor: '#94a3b8',
      caliperColor: '#f59e0b',
      centerLockColor: '#1e293b',
    });
    for (const rz of [0.76, 2.06]) {
      addProWheelPair(rig, root, {
        xOffset: 1.13,
        yCenter: 0.52,
        zPos: rz,
        radius: 0.52,
        width: 0.44,
        steerable: false,
        spokeCount: 8,
        spokeStyle: 'twin_spoke',
        rimColor: '#64748b',
        caliperColor: '#f59e0b',
        centerLockColor: '#1e293b',
        knobby: true,
      });
    }

    // Exhaust tip under chassis rear
    addExhaustTip(bodyGroup, -0.78, 0.64, 2.95, 0.06, 0.25, darkSteel, 0);

    addProLightCluster(rig, bodyGroup, {
      frontX: 0.94,
      frontY: 1.08,
      frontZ: -3.05,
      frontW: 0.34,
      frontH: 0.14,
      rearX: 0.96,
      rearY: 0.88,
      rearZ: 3.16,
      rearW: 0.36,
      rearH: 0.13,
    });
    addBadgePlate(bodyGroup, 'HD 420', 0.56, 0.15, new THREE.Vector3(0, 0.76, -3.24), Math.PI, '#facc15', '#0f172a', '#111827');
    addBadgePlate(bodyGroup, 'HD 420', 0.56, 0.15, new THREE.Vector3(0, 0.86, 3.22), 0, '#facc15', '#0f172a', '#111827');
    addDecalPlate(rig, bodyGroup, 2.5, 0.62, new THREE.Vector3(1.31, 1.66, 1.28), Math.PI / 2);
  },
};

export default objectPlugin;
