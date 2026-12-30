import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import {
  addBadgePlate,
  addGrilleBars,
  addProLightCluster,
  addProWheelPair,
  addWingMirror,
  addWipers,
  buildProfileExtrude,
  getHoneycombTexture,
} from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 11,
  id: 'heavy_tractor',
  name: 'Traktor Berat',
  category: 'tractor',
  interaction: 'vehicle',
  defaultColor: '#ca8a04',
  defaultScale: 1,
  halfExtents: { x: 1.35, y: 1.5, z: 2.55 },
  mass: 5400,
  maxSpeed: 14,
  soundClass: 'tractor',
  tags: ['traktor', 'berat', 'dozer', 'industri'],
  description:
    'Traktor dozer industri kelas berat dengan blade baja lengkung hidraulik ganda, rangka pelindung atap ROPS, knalpot kembar, lampu sorot, dan ban lug ekstra besar.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, chassisMat, glassMat }) {
    const blackTrim = mat('#111827', 0.56, 0.28);
    const steelBladeMat = mat('#334155', 0.44, 0.78);
    const wearEdgeMat = mat('#94a3b8', 0.26, 0.88);
    const chromeMat = mat('#e2e8f0', 0.14, 0.94);
    const rubberMat = mat('#18181b', 0.92, 0.04);
    const honeyMat = new THREE.MeshStandardMaterial({
      map: getHoneycombTexture(),
      roughness: 0.48,
      metalness: 0.6,
    });
    const amberBeaconMat = mat('#f59e0b', 0.18, 0.08, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.95,
    });
    const workLightMat = mat('#fef9c3', 0.14, 0.1, {
      emissive: new THREE.Color('#fef08a'),
      emissiveIntensity: 0.6,
    });

    // Heavy reinforced box-section chassis frame
    const chassis = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.44, 3.48), chassisMat));
    chassis.position.set(0, 0.68, -0.14);
    bodyGroup.add(chassis);

    const frontAxle = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.18, 0.28), darkSteel));
    frontAxle.position.set(0, 0.48, -1.28);
    bodyGroup.add(frontAxle);

    // Wide beveled industrial engine hood (+shapeX -> -worldZ front)
    const hoodGeo = buildProfileExtrude(
      [
        [0.0, 0.82],
        [1.92, 0.82],
        [2.02, 1.32],
        [1.86, 1.66],
        [0.95, 1.74],
        [0.0, 1.76],
      ],
      1.38,
      0.06,
      0.05,
      3,
    );
    const hood = shadow(new THREE.Mesh(hoodGeo, paintMat));
    bodyGroup.add(hood);

    // Side armored cooling vents + hazard stripes
    for (const side of [-1, 1]) {
      const vent = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 0.42), honeyMat);
      vent.position.set(side * 0.746, 1.22, -1.1);
      vent.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      bodyGroup.add(vent);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 1.7), blackTrim);
      stripe.position.set(side * 0.744, 1.54, -1.0);
      bodyGroup.add(stripe);

      // Side step ladders & toolboxes
      const box = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.4, 0.82), blackTrim));
      box.position.set(side * 0.8, 0.78, -0.05);
      bodyGroup.add(box);
      for (let s = 0; s < 2; s++) {
        const rung = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.045, 0.44), chromeMat));
        rung.position.set(side * 1.0, 0.52 + s * 0.3, 0.14);
        bodyGroup.add(rung);
      }
    }

    // Heavy armored front radiator guard grille
    addGrilleBars(bodyGroup, 1.06, 0.66, 1.28, -2.075, 6, blackTrim, steelBladeMat, honeyMat);

    // Tall reinforced glass cab with ROPS rollover guard bars
    const cabTub = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.58, 1.52), blackTrim));
    cabTub.position.set(0, 1.34, 0.72);
    bodyGroup.add(cabTub);

    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.58, 1.04, 1.38), glassMat);
    cabGlass.position.set(0, 2.12, 0.72);
    bodyGroup.add(cabGlass);

    // Corner ROPS steel pillars
    const pillarGeo = new THREE.BoxGeometry(0.11, 1.22, 0.11);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const p = shadow(new THREE.Mesh(pillarGeo, blackTrim));
        p.position.set(sx * 0.79, 2.12, 0.72 + sz * 0.68);
        bodyGroup.add(p);
      }
    }

    // Interior seat & steering wheel
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.48, 0.48), mat('#27272a', 0.85, 0.08));
    seat.position.set(0, 1.82, 0.9);
    bodyGroup.add(seat);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.024, 6, 14), rubberMat);
    wheel.position.set(0, 2.04, 0.42);
    wheel.rotation.x = 1.05;
    bodyGroup.add(wheel);

    // Heavy cab roof + steel ROPS canopy guard + dual amber beacons
    const roof = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.18, 1.66), paintMat));
    roof.position.set(0, 2.7, 0.72);
    bodyGroup.add(roof);
    for (const sz of [-0.62, 0.62]) {
      const ropsBar = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.08, 0.08), blackTrim));
      ropsBar.position.set(0, 2.86, 0.72 + sz);
      bodyGroup.add(ropsBar);
    }
    for (const sx of [-0.58, 0.58]) {
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.082, 0.14, 12), amberBeaconMat);
      beacon.position.set(sx, 2.9, 0.98);
      bodyGroup.add(beacon);

      const frontWork = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.07), workLightMat);
      frontWork.position.set(sx, 2.68, -0.14);
      bodyGroup.add(frontWork);

      const rearWork = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.07), workLightMat);
      rearWork.position.set(sx, 2.68, 1.56);
      bodyGroup.add(rearWork);
    }

    addWipers(bodyGroup, 1.72, -0.01, 1.12, 0.06, blackTrim);
    addWingMirror(bodyGroup, 0.85, 2.26, 0.24, blackTrim, darkSteel, 1.35);

    // Twin heavy vertical exhaust stacks
    for (const side of [-1, 1]) {
      const stack = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 1.38, 12), darkSteel));
      stack.position.set(side * 0.72, 2.1, -0.22);
      bodyGroup.add(stack);
      const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.62, 12), chromeMat);
      shield.position.set(side * 0.72, 1.76, -0.22);
      bodyGroup.add(shield);
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.24, 10), blackTrim);
      tip.position.set(side * 0.76, 2.84, -0.22);
      tip.rotation.z = side * -0.4;
      bodyGroup.add(tip);
    }

    // Heavy wide curved rear mudguards
    for (const side of [-1, 1]) {
      const fenderGeo = new THREE.TorusGeometry(0.98, 0.1, 8, 18, Math.PI * 0.9);
      fenderGeo.rotateY(Math.PI / 2);
      const fender = shadow(new THREE.Mesh(fenderGeo, paintMat));
      fender.position.set(side * 1.15, 0.82, 0.85);
      fender.scale.set(2.9, 1, 1);
      fender.rotation.x = 0.08;
      bodyGroup.add(fender);
    }

    // Massive curved hydraulic steel dozer blade + push arms + chrome hydraulic cylinders
    const bladeCurve = new THREE.Group();
    bladeCurve.position.set(0, 0.62, -2.42);
    // Multi-segment curved moldboard
    const moldMid = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.48, 0.16), steelBladeMat));
    moldMid.position.set(0, 0.04, 0);
    bladeCurve.add(moldMid);
    const moldTop = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.74, 0.34, 0.15), steelBladeMat));
    moldTop.position.set(0, 0.4, 0.08);
    moldTop.rotation.x = 0.42;
    bladeCurve.add(moldTop);
    const moldBot = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.76, 0.18, 0.12), wearEdgeMat));
    moldBot.position.set(0, -0.26, -0.05);
    moldBot.rotation.x = -0.35;
    bladeCurve.add(moldBot);
    // Side cheek wing plates
    for (const sx of [-1, 1]) {
      const wing = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 0.48), paintMat));
      wing.position.set(sx * 1.37, 0.08, -0.14);
      bladeCurve.add(wing);
    }
    // High visibility hazard strip across blade top edge
    const bladeStripe = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.09, 0.17), paintMat);
    bladeStripe.position.set(0, 0.56, 0.16);
    bladeCurve.add(bladeStripe);
    bodyGroup.add(bladeCurve);

    // Push arms & twin hydraulic lift cylinders (chrome rods!)
    for (const sx of [-1, 1]) {
      const arm = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.18, 1.36), darkSteel));
      arm.position.set(sx * 0.76, 0.48, -1.82);
      bodyGroup.add(arm);

      const barrel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.72, 10), blackTrim));
      barrel.position.set(sx * 0.58, 0.96, -1.86);
      barrel.rotation.x = 0.92;
      bodyGroup.add(barrel);

      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.62, 10), chromeMat);
      rod.position.set(sx * 0.58, 0.76, -2.14);
      rod.rotation.x = 0.92;
      bodyGroup.add(rod);
    }

    // Rear heavy counterweight bumper + pintle tow hook
    const rearBumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.52, 0.44), darkSteel));
    rearBumper.position.set(0, 0.74, 1.72);
    bodyGroup.add(rearBumper);
    const towHook = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.038, 6, 12), chromeMat);
    towHook.position.set(0, 0.54, 1.98);
    towHook.rotation.x = Math.PI / 2;
    bodyGroup.add(towHook);

    addBadgePlate(
      bodyGroup,
      'DOZER 9',
      0.66,
      0.18,
      new THREE.Vector3(0, 1.94, 1.44),
      0,
      '#facc15',
      '#111827',
      '#0f172a',
    );

    // Extra-heavy deep-lug industrial wheels
    addProWheelPair(rig, root, {
      xOffset: 1.06,
      yCenter: 0.48,
      zPos: -1.28,
      radius: 0.48,
      width: 0.34,
      steerable: true,
      spokeCount: 6,
      spokeStyle: 'beadlock',
      rimColor: '#ca8a04',
      caliperColor: '#1e293b',
      knobby: true,
      centerLockColor: '#0f172a',
    });
    addProWheelPair(rig, root, {
      xOffset: 1.15,
      yCenter: 0.82,
      zPos: 0.85,
      radius: 0.82,
      width: 0.54,
      steerable: false,
      spokeCount: 8,
      spokeStyle: 'beadlock',
      rimColor: '#ca8a04',
      caliperColor: '#1e293b',
      knobby: true,
      centerLockColor: '#0f172a',
    });

    addProLightCluster(rig, bodyGroup, {
      frontX: 0.48,
      frontY: 1.38,
      frontZ: -2.08,
      frontW: 0.26,
      frontH: 0.14,
      rearX: 0.96,
      rearY: 1.62,
      rearZ: 1.48,
      rearW: 0.28,
      rearH: 0.15,
    });
  },
};

export default objectPlugin;
