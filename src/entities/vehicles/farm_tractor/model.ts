import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import {
  addBadgePlate,
  addExhaustTip,
  addGrilleBars,
  addProLightCluster,
  addProWheelPair,
  addWingMirror,
  addWipers,
  buildProfileExtrude,
  getHoneycombTexture,
} from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 10,
  id: 'farm_tractor',
  name: 'Traktor Pertanian',
  category: 'tractor',
  interaction: 'vehicle',
  defaultColor: '#15803d',
  defaultScale: 1,
  halfExtents: { x: 1.15, y: 1.35, z: 2.15 },
  mass: 3600,
  maxSpeed: 15,
  soundClass: 'tractor',
  tags: ['traktor', 'tani', 'ladang', 'pertanian'],
  description:
    'Traktor pertanian detail tinggi dengan kap aerodinamis berbevel, kabin kaca panoramik, lampu kerja atap, knalpot vertikal, pemberat depan, dan ban agrikultur lug besar.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, chassisMat, glassMat }) {
    const blackTrim = mat('#111827', 0.56, 0.25);
    const chromeMat = mat('#cbd5e1', 0.16, 0.92);
    const rubberMat = mat('#18181b', 0.92, 0.04);
    const honeyMat = new THREE.MeshStandardMaterial({
      map: getHoneycombTexture(),
      roughness: 0.5,
      metalness: 0.55,
    });
    const amberBeaconMat = mat('#f59e0b', 0.18, 0.08, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.9,
    });
    const workLightMat = mat('#fef9c3', 0.15, 0.1, {
      emissive: new THREE.Color('#fef08a'),
      emissiveIntensity: 0.55,
    });

    // Heavy cast-iron chassis & front axle beam
    const mainFrame = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 3.25), chassisMat));
    mainFrame.position.set(0, 0.62, -0.18);
    bodyGroup.add(mainFrame);

    const frontAxle = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.14, 0.2), darkSteel));
    frontAxle.position.set(0, 0.44, -1.35);
    bodyGroup.add(frontAxle);

    // Front cast suitcase counterweights stack
    const weightBase = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.26), darkSteel));
    weightBase.position.set(0, 0.64, -2.02);
    bodyGroup.add(weightBase);
    for (let i = -3; i <= 3; i++) {
      const plate = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.32), blackTrim));
      plate.position.set(i * 0.115, 0.72, -2.08);
      bodyGroup.add(plate);
    }

    // Sculpted sloping beveled engine hood (+shapeX -> -worldZ front)
    const hoodGeo = buildProfileExtrude(
      [
        [0.02, 0.78],
        [1.92, 0.78],
        [1.98, 1.18],
        [1.82, 1.48],
        [0.98, 1.62],
        [0.02, 1.66],
      ],
      1.04,
      0.06,
      0.05,
      3,
    );
    const hood = shadow(new THREE.Mesh(hoodGeo, paintMat));
    bodyGroup.add(hood);

    // Accent racing stripe along hood sides
    for (const side of [-1, 1]) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 1.55), mat('#facc15', 0.32, 0.18));
      stripe.position.set(side * 0.575, 1.24, -0.96);
      stripe.rotation.x = 0.08;
      bodyGroup.add(stripe);

      // Side engine cooling louver grille
      const vent = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.34), honeyMat);
      vent.position.set(side * 0.578, 1.02, -1.16);
      vent.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
      bodyGroup.add(vent);
    }

    // Front radiator grille with horizontal slats
    addGrilleBars(bodyGroup, 0.76, 0.56, 1.14, -2.025, 5, blackTrim, chromeMat, honeyMat);

    // Fuel tank & entry boarding steps on both sides
    for (const side of [-1, 1]) {
      const tank = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.78), blackTrim));
      tank.position.set(side * 0.64, 0.72, -0.18);
      bodyGroup.add(tank);

      for (let st = 0; st < 2; st++) {
        const step = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.38), chromeMat));
        step.position.set(side * 0.86, 0.54 + st * 0.28, 0.05);
        bodyGroup.add(step);
      }
    }

    // Tall panoramic glass cab with structural steel pillars
    const cabBase = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.52, 1.38), blackTrim));
    cabBase.position.set(0, 1.28, 0.62);
    bodyGroup.add(cabBase);

    const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.96, 1.26), glassMat);
    cabGlass.position.set(0, 2.02, 0.62);
    bodyGroup.add(cabGlass);

    // 4-post corner pillars & mid-door frames
    const pillarGeo = new THREE.BoxGeometry(0.085, 1.08, 0.085);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const p = shadow(new THREE.Mesh(pillarGeo, blackTrim));
        p.position.set(sx * 0.68, 2.02, 0.62 + sz * 0.62);
        p.rotation.z = sx * -0.05;
        bodyGroup.add(p);
      }
      // Door handle
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.16), chromeMat);
      handle.position.set(sx * 0.72, 1.66, 0.54);
      bodyGroup.add(handle);
    }

    // Interior operator seat & steering wheel (visible through panoramic glass)
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.44), mat('#27272a', 0.8, 0.08));
    seat.position.set(0, 1.72, 0.78);
    bodyGroup.add(seat);
    const wheelCol = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 8), blackTrim);
    wheelCol.position.set(0, 1.78, 0.22);
    wheelCol.rotation.x = 0.52;
    bodyGroup.add(wheelCol);
    const steerRim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 6, 14), rubberMat);
    steerRim.position.set(0, 1.94, 0.32);
    steerRim.rotation.x = 1.08;
    bodyGroup.add(steerRim);

    // Molded cab roof overhang + amber rotating beacon + roof worklights
    const roof = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.16, 1.54), paintMat));
    roof.position.set(0, 2.58, 0.62);
    bodyGroup.add(roof);
    const roofCap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.08, 1.32), blackTrim);
    roofCap.position.set(0, 2.67, 0.62);
    bodyGroup.add(roofCap);

    // Amber beacon dome
    const beaconBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.06, 10), blackTrim);
    beaconBase.position.set(-0.46, 2.72, 0.96);
    bodyGroup.add(beaconBase);
    const beaconDome = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.13, 12), amberBeaconMat);
    beaconDome.position.set(-0.46, 2.81, 0.96);
    bodyGroup.add(beaconDome);

    // Roof LED worklights (front & rear)
    for (const sx of [-0.52, -0.22, 0.22, 0.52]) {
      const fLamp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.06), workLightMat);
      fLamp.position.set(sx, 2.57, -0.17);
      bodyGroup.add(fLamp);
    }
    for (const sx of [-0.46, 0.46]) {
      const rLamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.06), workLightMat);
      rLamp.position.set(sx, 2.57, 1.4);
      bodyGroup.add(rLamp);
    }

    // Windshield wiper & wide tow mirrors
    addWipers(bodyGroup, 1.66, -0.02, 0.95, 0.08, blackTrim);
    addWingMirror(bodyGroup, 0.72, 2.15, 0.16, blackTrim, darkSteel, 1.25);

    // Vertical diesel exhaust stack with heat shield & rain flap
    const exhaustPipe = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.25, 12), darkSteel));
    exhaustPipe.position.set(0.62, 1.98, -0.35);
    bodyGroup.add(exhaustPipe);
    const heatShield = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.55, 12), chromeMat);
    heatShield.position.set(0.62, 1.65, -0.35);
    bodyGroup.add(heatShield);
    const flapTip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.22, 10), blackTrim);
    flapTip.position.set(0.64, 2.66, -0.35);
    flapTip.rotation.z = -0.38;
    bodyGroup.add(flapTip);

    // Curved sculpted rear mudguard fenders hugging the huge rear tires
    for (const side of [-1, 1]) {
      const fenderGeo = new THREE.TorusGeometry(0.92, 0.09, 8, 18, Math.PI * 0.92);
      fenderGeo.rotateY(Math.PI / 2);
      const fender = shadow(new THREE.Mesh(fenderGeo, paintMat));
      fender.position.set(side * 1.0, 0.78, 0.78);
      fender.scale.set(2.9, 1, 1);
      fender.rotation.x = 0.08;
      bodyGroup.add(fender);

      // Front small mudguard flaps
      const fGuardGeo = new THREE.TorusGeometry(0.52, 0.045, 6, 12, Math.PI * 0.62);
      fGuardGeo.rotateY(Math.PI / 2);
      const fGuard = shadow(new THREE.Mesh(fGuardGeo, blackTrim));
      fGuard.position.set(side * 0.92, 0.44, -1.35);
      fGuard.scale.set(3.4, 1, 1);
      fGuard.rotation.x = -0.2;
      bodyGroup.add(fGuard);
    }

    // Rear 3-point hydraulic hitch assembly + PTO shaft + drawbar
    const hitchBlock = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.52, 0.45), chassisMat));
    hitchBlock.position.set(0, 0.74, 1.48);
    bodyGroup.add(hitchBlock);
    for (const side of [-1, 1]) {
      const lowerArm = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.72), darkSteel));
      lowerArm.position.set(side * 0.34, 0.52, 1.72);
      lowerArm.rotation.y = side * -0.14;
      bodyGroup.add(lowerArm);
    }
    const topLink = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.58, 8), chromeMat);
    topLink.position.set(0, 0.92, 1.72);
    topLink.rotation.x = Math.PI / 2 + 0.2;
    bodyGroup.add(topLink);
    const drawbar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, 0.62), darkSteel);
    drawbar.position.set(0, 0.42, 1.78);
    bodyGroup.add(drawbar);

    // Exhaust tip rear breather dummy suppressed (vertical stack above); add license plate
    addExhaustTip(bodyGroup, 0.62, 2.74, -0.35, 0.05, 0.08, blackTrim, -Math.PI / 2);
    addBadgePlate(
      bodyGroup,
      'AGRI 01',
      0.56,
      0.16,
      new THREE.Vector3(0, 1.88, 1.32),
      0,
      '#facc15',
      '#111827',
      '#15803d',
    );

    // Deep-lugged agricultural wheels (smaller steerable front, massive rear drive wheels)
    addProWheelPair(rig, root, {
      xOffset: 0.92,
      yCenter: 0.44,
      zPos: -1.35,
      radius: 0.44,
      width: 0.28,
      steerable: true,
      spokeCount: 6,
      spokeStyle: 'beadlock',
      rimColor: '#facc15',
      caliperColor: '#374151',
      knobby: true,
      centerLockColor: '#15803d',
    });
    addProWheelPair(rig, root, {
      xOffset: 1.0,
      yCenter: 0.78,
      zPos: 0.78,
      radius: 0.78,
      width: 0.48,
      steerable: false,
      spokeCount: 8,
      spokeStyle: 'beadlock',
      rimColor: '#facc15',
      caliperColor: '#374151',
      knobby: true,
      centerLockColor: '#15803d',
    });

    // Pro headlights & rear tail/turn/reverse clusters
    addProLightCluster(rig, bodyGroup, {
      frontX: 0.36,
      frontY: 1.24,
      frontZ: -2.03,
      frontW: 0.22,
      frontH: 0.14,
      rearX: 0.88,
      rearY: 1.56,
      rearZ: 1.28,
      rearW: 0.24,
      rearH: 0.14,
    });
  },
};

export default objectPlugin;
