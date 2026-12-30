import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import {
  addBadgePlate,
  addProLightCluster,
  addProWheelPair,
} from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 12,
  id: 'farm_trailer',
  name: 'Trailer Bak',
  category: 'tractor',
  interaction: 'trailer',
  defaultColor: '#9a3412',
  defaultScale: 1,
  halfExtents: { x: 1.15, y: 0.95, z: 2.4 },
  mass: 1800,
  maxSpeed: 16,
  tags: ['trailer', 'bak', 'gandeng', 'ladang'],
  description:
    'Gerobak bak terbuka baja berusuk dengan drawbar A-frame, jack parkir, spatbor lengkung, lampu belakang lengkap, dan muatan bal jerami bulat bertumpuk.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel }) {
    const blackTrim = mat('#111827', 0.56, 0.28);
    const chromeMat = mat('#cbd5e1', 0.18, 0.9);
    const hayMat = mat('#d99b1c', 0.96, 0.0);
    const hayAltMat = mat('#eab308', 0.94, 0.0);
    const twineMat = mat('#78350f', 0.92, 0.0);

    // Main steel ladder frame & cross-members
    const floor = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.18, 4.16), darkSteel));
    floor.position.set(0, 0.72, 0.22);
    bodyGroup.add(floor);
    for (const sx of [-0.62, 0.62]) {
      const rail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 4.05), blackTrim));
      rail.position.set(sx, 0.56, 0.2);
      bodyGroup.add(rail);
    }

    // A-frame drawbar tongue + hitch ring + parking jack stand
    for (const sx of [-1, 1]) {
      const bar = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 1.38), darkSteel));
      bar.position.set(sx * 0.34, 0.58, -2.18);
      bar.rotation.y = sx * 0.38;
      bodyGroup.add(bar);
    }
    const hitchBar = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.12, 0.42), blackTrim));
    hitchBar.position.set(0, 0.58, -2.74);
    bodyGroup.add(hitchBar);
    const hitchRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.032, 8, 14), chromeMat);
    hitchRing.position.set(0, 0.58, -2.98);
    hitchRing.rotation.x = Math.PI / 2;
    bodyGroup.add(hitchRing);

    // Screw parking jack stand on drawbar
    const jackPost = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.52, 8), blackTrim));
    jackPost.position.set(-0.22, 0.48, -2.1);
    bodyGroup.add(jackPost);
    const jackFoot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.18), darkSteel);
    jackFoot.position.set(-0.22, 0.23, -2.1);
    bodyGroup.add(jackFoot);

    // Ribbed steel drop-side cargo walls + top capping rails
    for (const sx of [-1, 1]) {
      const side = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 4.12), paintMat));
      side.position.set(sx * 1.01, 1.18, 0.22);
      bodyGroup.add(side);

      // Top tubular rail rim
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 4.18), blackTrim);
      topRail.position.set(sx * 1.01, 1.59, 0.22);
      bodyGroup.add(topRail);

      // External vertical steel stiffener ribs
      for (let rz = -1.65; rz <= 2.1; rz += 0.94) {
        const rib = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.82, 0.11), darkSteel));
        rib.position.set(sx * 1.08, 1.18, rz);
        bodyGroup.add(rib);
      }

      // Curved wheel arch mudguard fender
      const fenderGeo = new THREE.TorusGeometry(0.52, 0.06, 6, 14, Math.PI * 0.95);
      fenderGeo.rotateY(Math.PI / 2);
      const fender = shadow(new THREE.Mesh(fenderGeo, blackTrim));
      fender.position.set(sx * 1.12, 0.44, 0.35);
      fender.scale.set(2.9, 1, 1);
      fender.rotation.x = 0.02;
      bodyGroup.add(fender);
    }

    // Taller angled front headboard & reinforced hinged rear tailgate
    const frontWall = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.96, 0.12), paintMat));
    frontWall.position.set(0, 1.27, -1.82);
    bodyGroup.add(frontWall);
    const frontCap = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.08, 0.15), blackTrim);
    frontCap.position.set(0, 1.76, -1.82);
    bodyGroup.add(frontCap);

    const rearWall = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.78, 0.12), paintMat));
    rearWall.position.set(0, 1.18, 2.26);
    bodyGroup.add(rearWall);
    for (const sx of [-0.72, 0.72]) {
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.36, 0.06), chromeMat);
      latch.position.set(sx, 1.16, 2.34);
      bodyGroup.add(latch);
    }

    // Stacked rounded golden hay bales (instead of a flat yellow block!)
    const baleGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.92, 16);
    baleGeo.rotateZ(Math.PI / 2);
    const twineGeo = new THREE.TorusGeometry(0.465, 0.018, 6, 16);
    twineGeo.rotateY(Math.PI / 2);

    const baleCoords: Array<[number, number, number, boolean]> = [
      [-0.48, 1.26, -0.95, true],
      [0.48, 1.26, -0.95, false],
      [-0.48, 1.26, 0.08, false],
      [0.48, 1.26, 0.08, true],
      [-0.48, 1.26, 1.12, true],
      [0.48, 1.26, 1.12, false],
      [0.0, 1.76, -0.44, false],
      [0.0, 1.76, 0.62, true],
    ];
    for (const [bx, by, bz, alt] of baleCoords) {
      const bale = shadow(new THREE.Mesh(baleGeo, alt ? hayAltMat : hayMat));
      bale.position.set(bx, by, bz);
      bodyGroup.add(bale);
      for (const tx of [-0.24, 0.24]) {
        const twine = new THREE.Mesh(twineGeo, twineMat);
        twine.position.set(bx + tx, by, bz);
        bodyGroup.add(twine);
      }
    }

    // Rear bumper bar + FARM 02 plate
    const rearBumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.14, 0.16), blackTrim));
    rearBumper.position.set(0, 0.56, 2.28);
    bodyGroup.add(rearBumper);

    addBadgePlate(
      bodyGroup,
      'FARM 02',
      0.62,
      0.16,
      new THREE.Vector3(0, 0.96, 2.34),
      0,
      '#fef9c3',
      '#111827',
      '#9a3412',
    );

    // Rugged agricultural trailer tires
    addProWheelPair(rig, root, {
      xOffset: 1.12,
      yCenter: 0.44,
      zPos: 0.35,
      radius: 0.44,
      width: 0.32,
      steerable: false,
      spokeCount: 6,
      spokeStyle: 'beadlock',
      rimColor: '#e2e8f0',
      caliperColor: '#374151',
      knobby: true,
      centerLockColor: '#9a3412',
    });

    // Wire trailer rear tail/brake/turn lights into rig (no bright front headlamps needed except marker lamps)
    addProLightCluster(rig, bodyGroup, {
      frontX: 0.96,
      frontY: 0.92,
      frontZ: -1.89,
      frontW: 0.14,
      frontH: 0.08,
      rearX: 0.86,
      rearY: 0.56,
      rearZ: 2.36,
      rearW: 0.24,
      rearH: 0.11,
    });
  },
};

export default objectPlugin;
