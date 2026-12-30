import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { addDecalPlate, mat, shadow } from '../../../objects/shared.ts';
import { addBadgePlate } from '../../../engine/realisticCarParts.ts';

function createBoatHullGeometry(
  length: number,
  halfBeam: number,
  height: number,
  bowTaper = 0.44,
): THREE.ExtrudeGeometry {
  const halfL = length / 2;
  const bowStart = halfL * (1 - bowTaper);
  const shape = new THREE.Shape();
  shape.moveTo(-halfBeam * 0.88, -halfL);
  shape.lineTo(halfBeam * 0.88, -halfL);
  shape.lineTo(halfBeam, -halfL + 0.85);
  shape.lineTo(halfBeam, bowStart);
  shape.quadraticCurveTo(halfBeam * 0.88, halfL * 0.72, 0, halfL);
  shape.quadraticCurveTo(-halfBeam * 0.88, halfL * 0.72, -halfBeam, bowStart);
  shape.lineTo(-halfBeam, -halfL + 0.85);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  geo.rotateX(-Math.PI / 2);
  return geo;
}

const objectPlugin: ObjectPlugin = {
  order: 50,
  id: 'kapal_laut',
  name: 'Kapal Laut',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#f8fafc',
  defaultScale: 1,
  halfExtents: { x: 1.55, y: 1.45, z: 3.9 },
  mass: 8500,
  maxSpeed: 28,
  soundClass: 'truck',
  tags: ['kapal', 'laut', 'perahu', 'ship', 'boat', 'cruise'],
  description: 'Kapal patroli modern berdek jati, pagar haluan stainless, anjungan kaca miring, radar berputar, sekoci, dan meriam haluan.',
  build3D({ rig, bodyGroup, paintMat, darkSteel }) {
    const steelMat = mat('#cbd5e1', 0.18, 0.9);
    const navyMat = mat('#0c4a6e', 0.34, 0.25);
    const teakMat = mat('#92623a', 0.76, 0.04);
    const bronzeMat = mat('#d97706', 0.26, 0.85);
    const redHullMat = mat('#991b1b', 0.44, 0.12);
    const darkGlass = mat('#0a1524', 0.06, 0.42, { transparent: true, opacity: 0.9 });

    // Antifouling crimson waterline keel
    const keel = shadow(new THREE.Mesh(createBoatHullGeometry(7.35, 1.38, 0.42, 0.44), redHullMat));
    keel.position.set(0, 0.04, 0);
    bodyGroup.add(keel);

    // Flared freeboard main hull
    const hull = shadow(new THREE.Mesh(createBoatHullGeometry(7.72, 1.54, 0.78, 0.44), paintMat));
    hull.position.set(0, 0.44, 0);
    bodyGroup.add(hull);

    // Deep navy sheer stripe + rubber rub-rail fender
    const stripe = new THREE.Mesh(createBoatHullGeometry(7.76, 1.57, 0.15, 0.44), navyMat);
    stripe.position.set(0, 1.08, 0);
    bodyGroup.add(stripe);
    const rubRail = new THREE.Mesh(createBoatHullGeometry(7.8, 1.6, 0.06, 0.44), mat('#111827', 0.85, 0.1));
    rubRail.position.set(0, 1.21, 0);
    bodyGroup.add(rubRail);

    // Teak main deck + stern swim platform
    const deck = shadow(new THREE.Mesh(createBoatHullGeometry(7.05, 1.34, 0.08, 0.42), teakMat), false, true);
    deck.position.set(0, 1.24, 0.08);
    bodyGroup.add(deck);
    const swimPlatform = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.1, 0.65), teakMat));
    swimPlatform.position.set(0, 0.56, 4.02);
    bodyGroup.add(swimPlatform);

    // Lower deckhouse superstructure with beveled chamfer feel
    const lowerCabin = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.72, 3.0), paintMat));
    lowerCabin.position.set(0, 1.66, 0.74);
    bodyGroup.add(lowerCabin);
    const lowerTrim = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.09, 3.1), navyMat);
    lowerTrim.position.set(0, 2.02, 0.74);
    bodyGroup.add(lowerTrim);

    // Upper pilothouse bridge with angled panoramic armored glass
    const bridge = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.68, 1.82), paintMat));
    bridge.position.set(0, 2.38, 0.3);
    bodyGroup.add(bridge);

    const winFront = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.38, 0.07), darkGlass);
    winFront.position.set(0, 2.46, -0.62);
    winFront.rotation.x = -0.18;
    bodyGroup.add(winFront);
    for (const mx of [-0.55, 0, 0.55]) {
      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.4, 0.085), darkSteel);
      mul.position.set(mx, 2.46, -0.625);
      mul.rotation.x = -0.18;
      bodyGroup.add(mul);
    }

    for (const s of [-1, 1]) {
      // Side bridge windows & wing walkways
      const winSide = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 1.4), darkGlass);
      winSide.position.set(s * 0.92, 2.46, 0.34);
      bodyGroup.add(winSide);
      const wingDeck = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 1.05), steelMat);
      wingDeck.position.set(s * 1.04, 2.08, 0.25);
      bodyGroup.add(wingDeck);

      // Cabin framed portholes
      for (const pz of [-0.08, 0.68, 1.44]) {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.025, 6, 12), steelMat);
        ring.rotation.y = Math.PI / 2;
        ring.position.set(s * 1.1, 1.72, pz);
        bodyGroup.add(ring);
        const port = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 12), darkGlass);
        port.rotation.z = Math.PI / 2;
        port.position.set(s * 1.09, 1.72, pz);
        bodyGroup.add(port);
      }

      // Continuous stainless bow railing posts + curved handrail
      const railPts: THREE.Vector3[] = [];
      for (const [rz, rx] of [
        [2.4, 1.38],
        [0.4, 1.44],
        [-1.3, 1.32],
        [-2.2, 1.02],
        [-3.0, 0.56],
        [-3.55, 0.06],
      ] as const) {
        const p = new THREE.Vector3(s * rx, 1.7, rz);
        railPts.push(p);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.44, 6), steelMat);
        post.position.set(s * rx, 1.48, rz);
        bodyGroup.add(post);
      }
      const railGeo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPts), 14, 0.025, 6, false);
      bodyGroup.add(new THREE.Mesh(railGeo, steelMat));

      // Anchor pocket on bow sides
      const anchor = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.16), darkSteel);
      anchor.position.set(s * 0.94, 0.96, -2.76);
      anchor.rotation.y = s * -0.4;
      bodyGroup.add(anchor);

      // Twin sculpted exhaust funnels with red maritime band & hollow bore
      const stack = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.78, 0.5), mat('#1e293b', 0.45, 0.6)));
      stack.position.set(s * 0.58, 2.24, 2.15);
      stack.rotation.x = 0.08;
      bodyGroup.add(stack);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.52), mat('#dc2626', 0.3, 0.2));
      band.position.set(s * 0.58, 2.48, 2.17);
      band.rotation.x = 0.08;
      bodyGroup.add(band);

      // Orange rescue life-ring buoys mounted on cabin flanks
      const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.068, 8, 14), mat('#f97316', 0.45, 0.05));
      buoy.rotation.y = Math.PI / 2;
      buoy.position.set(s * 1.13, 1.72, 1.9);
      bodyGroup.add(buoy);
    }

    // Bridge brow cap + SATCOM dome + mast + rotating radar bar (rig.propellers[0])
    const roof = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.12, 2.02), mat('#0f172a', 0.38, 0.34)));
    roof.position.set(0, 2.76, 0.28);
    bodyGroup.add(roof);
    const satDome = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), mat('#f8fafc', 0.24, 0.12)));
    satDome.position.set(-0.55, 2.98, 0.58);
    bodyGroup.add(satDome);

    const mast = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.1, 1.18, 8), steelMat));
    mast.position.set(0, 3.34, 0.34);
    bodyGroup.add(mast);

    const radarPivot = new THREE.Group();
    radarPivot.position.set(0, 3.74, 0.34);
    radarPivot.add(new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.11, 0.16), mat('#f8fafc', 0.22, 0.5)));
    radarPivot.add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.22), darkSteel));
    bodyGroup.add(radarPivot);
    rig.propellers.push(radarPivot);

    // Port red, starboard green, masthead white nav lights + bow floodlight
    const navRed = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 8, 8),
      mat('#ef4444', 0.2, 0.1, { emissive: new THREE.Color('#ef4444'), emissiveIntensity: 1.5 }),
    );
    navRed.position.set(-1.02, 2.78, -0.54);
    bodyGroup.add(navRed);
    const navGreen = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 8, 8),
      mat('#22c55e', 0.2, 0.1, { emissive: new THREE.Color('#22c55e'), emissiveIntensity: 1.5 }),
    );
    navGreen.position.set(1.02, 2.78, -0.54);
    bodyGroup.add(navGreen);
    const mastLight = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      mat('#fefce8', 0.2, 0.1, { emissive: new THREE.Color('#fef08a'), emissiveIntensity: 1.8 }),
    );
    mastLight.position.set(0, 3.96, 0.34);
    bodyGroup.add(mastLight);
    rig.headlightMeshes.push(mastLight);

    const bowLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.16, 0.1),
      mat('#fffbe6', 0.18, 0.1, { emissive: new THREE.Color('#fff4cc'), emissiveIntensity: 0.7 }),
    );
    bowLight.position.set(0, 2.84, -0.68);
    bodyGroup.add(bowLight);
    rig.headlightMeshes.push(bowLight);

    // Modern stealth-angled twin-barrel naval bow turret
    const turretBase = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.56, 0.32, 12), darkSteel));
    turretBase.position.set(0, 1.44, -2.02);
    bodyGroup.add(turretBase);
    const turretDome = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.36, 0.88), mat('#334155', 0.36, 0.72)));
    turretDome.position.set(0, 1.74, -2.0);
    bodyGroup.add(turretDome);
    const optics = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.22), darkGlass);
    optics.position.set(0, 1.98, -2.06);
    bodyGroup.add(optics);
    for (const bx of [-0.14, 0.14]) {
      const sleeve = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.55, 8), darkSteel));
      sleeve.rotation.x = Math.PI / 2 - 0.12;
      sleeve.position.set(bx, 1.79, -2.55);
      bodyGroup.add(sleeve);
      const barrel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 1.55, 10), mat('#1e293b', 0.25, 0.85)));
      barrel.rotation.x = Math.PI / 2 - 0.12;
      barrel.position.set(bx, 1.86, -3.05);
      bodyGroup.add(barrel);
    }

    // Twin bronze 3-blade stern propellers (rig.propellers[1..2]) + rudders
    for (const px of [-0.54, 0.54]) {
      const rudder = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.36, 0.32), redHullMat));
      rudder.position.set(px, 0.24, 3.92);
      bodyGroup.add(rudder);

      const propPivot = new THREE.Group();
      propPivot.position.set(px, 0.22, 3.74);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.18, 8), bronzeMat);
      hub.rotation.x = Math.PI / 2;
      propPivot.add(hub);
      for (let b = 0; b < 3; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.32, 0.03), bronzeMat);
        const a = (b / 3) * Math.PI * 2;
        blade.position.set(Math.cos(a) * 0.17, Math.sin(a) * 0.17, 0);
        blade.rotation.z = a + Math.PI / 2;
        propPivot.add(blade);
      }
      bodyGroup.add(propPivot);
      rig.propellers.push(propPivot);
    }

    addBadgePlate(bodyGroup, 'NAVY 07', 0.9, 0.22, new THREE.Vector3(1.56, 0.84, -0.55), Math.PI / 2, '#0c4a6e', '#f8fafc', '#dc2626');
    addBadgePlate(bodyGroup, 'NAVY 07', 0.9, 0.22, new THREE.Vector3(-1.56, 0.84, -0.55), -Math.PI / 2, '#0c4a6e', '#f8fafc', '#dc2626');
    addDecalPlate(rig, bodyGroup, 1.9, 0.45, new THREE.Vector3(1.58, 0.82, 0.65), Math.PI / 2);
  },
};

export default objectPlugin;
