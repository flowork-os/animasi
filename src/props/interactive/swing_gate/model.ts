import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { getCheckerTexture } from '../../../engine/environmentParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 42,
  id: 'swing_gate',
  name: 'Pintu Ayun',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#ec4899',
  defaultScale: 1,
  halfExtents: { x: 4.1, y: 2.6, z: 1.2 },
  mass: 800,
  maxSpeed: 0,
  tags: ['pintu', 'ayun', 'gerbang', 'playground', 'fisika', 'anak'],
  description: 'Gerbang ganda berengsel pegas kuningan, papan header kotak-kotak, dan pintu berporthole membal.',
  build3D({ bodyGroup, trimMat, darkSteel }) {
    const brassMat = mat('#fbbf24', 0.24, 0.82);
    const footMat = mat('#64748b', 0.9, 0.05);
    const checkerMat = mat('#ffffff', 0.4, 0.1, { map: getCheckerTexture(2, 14) });

    // Concrete footings & thick steel gate posts
    for (const [sx, hex] of [[-3.9, '#3b82f6'], [3.9, '#a855f7']] as const) {
      const foot = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.54, 0.62, 0.28, 12), footMat));
      foot.position.set(sx, 0.14, 0);
      bodyGroup.add(foot);
      const post = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.4, 4.4, 14), mat(hex, 0.32, 0.16)));
      post.position.set(sx, 2.25, 0);
      bodyGroup.add(post);
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), trimMat);
      finial.position.set(sx, 4.86, 0);
      bodyGroup.add(finial);
    }

    // Overhead playful arch beam + checkered racing header banner
    const topBar = shadow(new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.56, 0.62), mat('#facc15', 0.28, 0.16)));
    topBar.position.set(0, 4.5, 0);
    bodyGroup.add(topBar);
    for (const sz of [-0.32, 0.32]) {
      const banner = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.4, 0.04), checkerMat);
      banner.position.set(0, 4.5, sz);
      bodyGroup.add(banner);
    }

    // Helper for hinged slatted spring door leaf (keeps exact pivot names!)
    const makeDoor = (name: string, pivotX: number, dir: 1 | -1, hex: string) => {
      const pivot = new THREE.Group();
      pivot.name = name;
      pivot.position.set(pivotX, 0, 0);

      // Spring-loaded brass barrel hinges on outer post edge
      for (const hy of [0.8, 2.2]) {
        const hinge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 10), brassMat);
        hinge.position.set(0, hy, 0);
        pivot.add(hinge);
      }

      const leaf = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.45, 2.65, 0.24), mat(hex, 0.3, 0.12)), true, true);
      leaf.position.set(dir * 1.78, 1.5, 0);
      pivot.add(leaf);

      // Framed steel rim border around door leaf
      const topRim = new THREE.Mesh(new THREE.BoxGeometry(3.48, 0.14, 0.28), darkSteel);
      topRim.position.set(dir * 1.78, 2.8, 0);
      pivot.add(topRim);
      const botRim = topRim.clone();
      botRim.position.y = 0.22;
      pivot.add(botRim);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.12, 0.42, 0.3), mat('#ffffff', 0.28, 0.06));
      stripe.position.set(dir * 1.78, 1.5, 0);
      pivot.add(stripe);

      // Glossy soft rubber contact bumper dome at center meeting edge
      const bumper = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), mat('#facc15', 0.22, 0.18));
      bumper.position.set(dir * 3.32, 1.5, 0);
      pivot.add(bumper);

      // Decorative translucent porthole window
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.07, 8, 18), brassMat);
      ring.position.set(dir * 1.78, 2.15, 0.13);
      pivot.add(ring);
      const ringBack = ring.clone();
      ringBack.position.z = -0.13;
      pivot.add(ringBack);

      bodyGroup.add(pivot);
    };

    makeDoor('swing_door_left', -3.65, 1, '#ec4899');
    makeDoor('swing_door_right', 3.65, -1, '#06b6d4');
  },
};

export default objectPlugin;
