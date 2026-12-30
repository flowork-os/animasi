import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { buildCenteredExtrude, getHazardChevronTexture } from '../../../engine/environmentParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 24,
  id: 'ramp',
  name: 'Tanjakan / Ramp',
  category: 'dekorasi',
  interaction: 'surface',
  defaultColor: '#d97706',
  defaultScale: 1,
  halfExtents: { x: 2.5, y: 1.15, z: 4.5 },
  mass: 4000,
  maxSpeed: 0,
  tags: ['ramp', 'tanjakan', 'lompat', 'permukaan'],
  description: 'Tanjakan stunt rangka baja berat lengkap dengan papan dek anti-selip, strip bahaya, dan reflektor samping.',
  build3D({ bodyGroup, paintMat, darkSteel }) {
    // Matches src/sim/physics.ts: local +Z = ground entry (0), local -Z = high lip (2.3)
    const hz = 4.5;
    const topH = 2.3;
    const deckThick = 0.22;
    const hazardMat = mat('#ffffff', 0.55, 0.08, { map: getHazardChevronTexture('#facc15', '#111827', 3) });
    const gripMat = mat('#27303d', 0.94, 0.06);
    const steelMat = mat('#475569', 0.42, 0.68);
    const reflectorMat = mat('#f59e0b', 0.2, 0.15, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.7,
    });

    // Main sloped steel deck plate (thick truss wedge with hollow-truss silhouette underneath)
    const deckShape: Array<[number, number]> = [
      [-hz, 0.0],
      [-hz, 0.08],
      [hz, topH],
      [hz, topH - deckThick],
      [-hz + 0.85, 0.0],
    ];
    const deckGeo = buildCenteredExtrude(deckShape, 4.92, 0.02, 0.015, 1);
    deckGeo.rotateY(Math.PI / 2); // +x_shape -> -z_world (high lip), -x_shape -> +z_world (entry)
    const deck = shadow(new THREE.Mesh(deckGeo, paintMat), true, true);
    bodyGroup.add(deck);

    // Anti-slip textured tread roadway on sloped surface
    const slopeLen = Math.hypot(hz * 2, topH);
    const slopeAng = Math.atan2(topH, hz * 2);
    const tread = shadow(new THREE.Mesh(new THREE.BoxGeometry(4.36, 0.04, slopeLen - 0.12), gripMat), false, true);
    tread.position.set(0, topH / 2 + 0.022, 0);
    tread.rotation.x = slopeAng;
    bodyGroup.add(tread);

    // Painted launch arrows along the ramp deck pointing toward -Z (launch lip)
    const arrowMat = mat('#facc15', 0.5, 0.05);
    for (const az of [2.2, 0.0, -2.2]) {
      const ay = ((hz - az) / (hz * 2)) * topH + 0.046;
      for (const side of [-1, 1]) {
        const wing = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.016, 0.18), arrowMat);
        wing.position.set(side * 0.34, ay, az);
        wing.rotation.x = slopeAng;
        wing.rotation.z = side * -0.45;
        wing.rotation.y = side * 0.45;
        bodyGroup.add(wing);
      }
    }

    // Rear structural steel I-beam legs & X-brace trusses
    for (const sx of [-2.22, 0, 2.22]) {
      // Tall rear vertical column
      const colRear = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.2, topH - deckThick, 0.2), steelMat));
      colRear.position.set(sx, (topH - deckThick) / 2, -hz + 0.18);
      bodyGroup.add(colRear);
      // Footing pad
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.36), darkSteel);
      foot.position.set(sx, 0.04, -hz + 0.18);
      bodyGroup.add(foot);
      // Mid support column
      const midZ = -1.35;
      const midH = ((hz - midZ) / (hz * 2)) * topH - deckThick;
      const colMid = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, midH, 0.16), steelMat));
      colMid.position.set(sx, midH / 2, midZ);
      bodyGroup.add(colMid);
      // Horizontal bottom runner connecting side frame
      if (sx !== 0) {
        const runner = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, hz * 2 - 0.5), steelMat);
        runner.position.set(sx, 0.06, -0.15);
        bodyGroup.add(runner);
      }
    }

    // Rear cross X-bracing between columns
    for (const cx of [-1.11, 1.11]) {
      const braceLen = Math.hypot(2.22, topH - 0.45);
      const braceAng = Math.atan2(topH - 0.45, 2.22);
      const b1 = new THREE.Mesh(new THREE.BoxGeometry(braceLen, 0.09, 0.09), darkSteel);
      b1.position.set(cx, 1.0, -hz + 0.18);
      b1.rotation.z = braceAng;
      bodyGroup.add(b1);
      const b2 = b1.clone();
      b2.rotation.z = -braceAng;
      bodyGroup.add(b2);
    }

    // Side safety curbs, hazard stripes, and amber marker reflectors
    for (const sx of [-2.38, 2.38]) {
      const curb = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, slopeLen), hazardMat));
      curb.position.set(sx, topH / 2 + 0.07, 0);
      curb.rotation.x = slopeAng;
      bodyGroup.add(curb);

      for (const rz of [3.2, 0.8, -1.6, -3.8]) {
        const ry = ((hz - rz) / (hz * 2)) * topH + 0.16;
        const ref = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.22), reflectorMat);
        ref.position.set(sx, ry, rz);
        bodyGroup.add(ref);
      }
    }

    // High-contrast top launch lip hazard fascia
    const lip = new THREE.Mesh(new THREE.BoxGeometry(5.02, 0.2, 0.26), hazardMat);
    lip.position.set(0, topH - 0.06, -hz + 0.13);
    bodyGroup.add(lip);
  },
};

export default objectPlugin;
