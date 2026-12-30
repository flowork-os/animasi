import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow, addDecalPlate } from '../../../objects/shared.ts';
import {
  addBadgePlate,
  addFlareArch,
  addGrilleBars,
  addProLightCluster,
  addProWheelPair,
  addWingMirror,
  buildProfileExtrude,
  getHoneycombTexture,
} from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 13,
  id: 'monster_truck',
  name: 'Truk Monster',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#dc2626',
  defaultScale: 1,
  halfExtents: { x: 1.56, y: 1.62, z: 2.52 },
  mass: 5200,
  maxSpeed: 34,
  soundClass: 'truck',
  tags: ['monster', 'truk', 'roda', 'besar', 'tempur'],
  description: 'Truk monster widebody beroda raksasa dengan shock coilover, supercharger blower, roll cage, dan Hentak Monster (E).',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel }) {
    const chromeMat = mat('#d4dce5', 0.16, 0.92);
    const rubberMat = mat('#111419', 0.9, 0.05);
    const darkGlass = mat('#0a1220', 0.06, 0.4, { transparent: true, opacity: 0.9 });
    const shockGoldMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#f59e0b',
      emissiveIntensity: 0.35,
      roughness: 0.25,
      metalness: 0.55,
    });
    const floodMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#fde047',
      emissiveIntensity: 1.3,
      roughness: 0.16,
    });
    const meshMat = new THREE.MeshStandardMaterial({
      map: getHoneycombTexture(),
      roughness: 0.55,
      metalness: 0.45,
    });

    // Tubular high-clearance chassis cradle + front/rear solid axles with differential pumpkins
    for (const sx of [-0.62, 0.62]) {
      const rail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 4.15), darkSteel));
      rail.position.set(sx, 1.06, 0);
      bodyGroup.add(rail);
    }
    for (const az of [-1.46, 1.46]) {
      const axle = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 2.25, 12), darkSteel));
      axle.rotation.z = Math.PI / 2;
      axle.position.set(0, 0.74, az);
      root.add(axle);
      const diff = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), darkSteel));
      diff.position.set(0.16, 0.74, az);
      root.add(diff);
      // 4-link trailing arms
      for (const s of [-0.54, 0.54]) {
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.28, 8), chromeMat);
        arm.rotation.x = Math.PI / 2 + (az < 0 ? -0.22 : 0.22);
        arm.position.set(s, 0.88, az * 0.62);
        bodyGroup.add(arm);
      }
    }

    // Coilover bypass shocks with visible spring rings
    ([-0.92, 0.92] as const).forEach((sx) => {
      ([-1.46, 1.46] as const).forEach((sz) => {
        const damper = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.86, 10), chromeMat));
        damper.position.set(sx, 1.12, sz);
        damper.rotation.z = sx > 0 ? 0.18 : -0.18;
        bodyGroup.add(damper);
        for (let i = 0; i < 4; i++) {
          const coil = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 6, 12), shockGoldMat);
          coil.rotation.x = Math.PI / 2;
          coil.position.set(sx + (sx > 0 ? -0.02 + i * 0.015 : 0.02 - i * 0.015), 0.92 + i * 0.11, sz);
          bodyGroup.add(coil);
        }
      });
    });

    // Giant deep-tread knobby monster wheels with beadlocks (mounted on root so chassis bounces over them!)
    addProWheelPair(rig, root, {
      xOffset: 1.22,
      yCenter: 0.74,
      zPos: -1.46,
      radius: 0.74,
      width: 0.6,
      steerable: true,
      spokeCount: 6,
      spokeStyle: 'beadlock',
      rimColor: '#334155',
      caliperColor: '#facc15',
      knobby: true,
      centerLockColor: '#dc2626',
    });
    addProWheelPair(rig, root, {
      xOffset: 1.22,
      yCenter: 0.74,
      zPos: 1.46,
      radius: 0.74,
      width: 0.6,
      steerable: false,
      spokeCount: 6,
      spokeStyle: 'beadlock',
      rimColor: '#334155',
      caliperColor: '#facc15',
      knobby: true,
      centerLockColor: '#dc2626',
    });

    // Beveled lifted trophy-pickup body (+shapeX -> -worldZ front)
    const hullProfile: ReadonlyArray<readonly [number, number]> = [
      [-2.18, 1.44],
      [-2.18, 2.04],
      [-0.78, 2.04],
      [0.92, 2.04],
      [2.16, 1.9],
      [2.2, 1.44],
    ];
    const hull = shadow(new THREE.Mesh(buildProfileExtrude(hullProfile, 2.04, 0.1, 0.06, 3), paintMat));
    bodyGroup.add(hull);

    // Side lightning stripe accent
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.14, 4.38), shockGoldMat);
    stripe.position.set(0, 1.62, 0);
    bodyGroup.add(stripe);

    // Sculpted pickup cab rising cleanly above beltline
    const cabProfile: ReadonlyArray<readonly [number, number]> = [
      [-0.86, 1.96],
      [-0.68, 2.66],
      [0.58, 2.66],
      [1.06, 1.96],
    ];
    const cab = shadow(new THREE.Mesh(buildProfileExtrude(cabProfile, 1.88, 0.09, 0.05, 3), paintMat));
    bodyGroup.add(cab);

    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.56, 0.06), darkGlass);
    wind.position.set(0, 2.34, -0.84);
    wind.rotation.x = 0.6;
    bodyGroup.add(wind);

    for (const s of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.5, 1.24), darkGlass);
      sw.position.set(s * 0.945, 2.32, 0.08);
      bodyGroup.add(sw);
      // Widebody fender flares
      addFlareArch(bodyGroup, s * 1.06, 1.32, -1.46, 0.62, 0.09, 0.24, rubberMat);
      addFlareArch(bodyGroup, s * 1.06, 1.32, 1.46, 0.62, 0.09, 0.24, rubberMat);
    }

    // Supercharged V8 chrome blower scoop + red intake butterflies
    const blower = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.28, 0.82), chromeMat));
    blower.position.set(0, 2.08, -1.36);
    bodyGroup.add(blower);
    const hat = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.16, 0.54), chromeMat));
    hat.position.set(0, 2.26, -1.42);
    bodyGroup.add(hat);
    for (const bx of [-0.2, 0, 0.2]) {
      const butterfly = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.07, 0.06, 10),
        mat('#dc2626', 0.25, 0.4),
      );
      butterfly.rotation.x = Math.PI / 2;
      butterfly.position.set(bx, 2.26, -1.7);
      bodyGroup.add(butterfly);
    }

    // Tubular front ramming bullbar + grille
    addGrilleBars(bodyGroup, 1.26, 0.34, 1.64, -2.28, 3, rubberMat, chromeMat, meshMat);
    const bull = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, 0.18), chromeMat));
    bull.position.set(0, 1.38, -2.38);
    bodyGroup.add(bull);
    const bullTop = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.08, 0.08), chromeMat));
    bullTop.position.set(0, 1.84, -2.42);
    bodyGroup.add(bullTop);
    for (const s of [-0.58, 0.58]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.48, 0.08), chromeMat);
      leg.position.set(s, 1.61, -2.4);
      bodyGroup.add(leg);
    }

    // Rear bed roll cage + twin zoomie exhaust stacks
    for (const cx of [-0.76, 0.76]) {
      const mainHoop = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.85, 8), chromeMat));
      mainHoop.position.set(cx, 2.38, 0.94);
      bodyGroup.add(mainHoop);
      const brace = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.4, 8), chromeMat));
      brace.rotation.x = 0.85;
      brace.position.set(cx, 2.34, 1.54);
      bodyGroup.add(brace);
      const stack = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.12, 10), chromeMat));
      stack.position.set(cx * 1.12, 2.34, 1.05);
      stack.rotation.z = cx > 0 ? -0.14 : 0.14;
      bodyGroup.add(stack);
    }
    const crossBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.56, 8), chromeMat);
    crossBar.rotation.z = Math.PI / 2;
    crossBar.position.set(0, 2.74, 0.94);
    bodyGroup.add(crossBar);

    // Roof KC rally floodlight bar
    const roofBar = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 0.14), rubberMat));
    roofBar.position.set(0, 2.76, -0.42);
    bodyGroup.add(roofBar);
    ([-0.52, -0.17, 0.17, 0.52] as const).forEach((lx) => {
      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.12, 12), rubberMat);
      pod.rotation.x = Math.PI / 2;
      pod.position.set(lx, 2.86, -0.46);
      bodyGroup.add(pod);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.09, 12), floodMat);
      lens.position.set(lx, 2.86, -0.525);
      lens.rotation.y = Math.PI;
      bodyGroup.add(lens);
      rig.headlightMeshes.push(lens);
    });

    addWingMirror(bodyGroup, 0.98, 2.1, -0.66, rubberMat, darkSteel, 1.0);

    addProLightCluster(rig, bodyGroup, {
      frontX: 0.84,
      frontY: 1.66,
      frontZ: -2.28,
      frontW: 0.28,
      frontH: 0.12,
      rearX: 0.86,
      rearY: 1.66,
      rearZ: 2.26,
      rearW: 0.28,
      rearH: 0.18,
    });
    addBadgePlate(bodyGroup, 'BEAST 01', 0.48, 0.13, new THREE.Vector3(0, 1.38, -2.49), Math.PI, '#facc15', '#111827', '#dc2626');
    addBadgePlate(bodyGroup, 'BEAST 01', 0.48, 0.13, new THREE.Vector3(0, 1.48, 2.28), 0, '#facc15', '#111827', '#dc2626');
    addDecalPlate(rig, bodyGroup, 1.55, 0.42, new THREE.Vector3(1.07, 1.68, 0.0), Math.PI / 2);
  },
};

export default objectPlugin;
