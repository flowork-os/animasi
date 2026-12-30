import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { getWoodPlankTexture } from '../../../engine/environmentParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 41,
  id: 'wobble_bridge',
  name: 'Jembatan Goyang',
  category: 'dekorasi',
  interaction: 'surface',
  defaultColor: '#f59e0b',
  defaultScale: 1,
  halfExtents: { x: 3.2, y: 0.75, z: 6.2 },
  mass: 2400,
  maxSpeed: 0,
  tags: ['jembatan', 'goyang', 'playground', 'fisika', 'kayu', 'anak'],
  description: 'Jembatan papan kayu warna-warni bertekstur serat, tali gantung, & bendera pesta yang bergoyang saat dilewati.',
  build3D({ bodyGroup, paintMat, darkSteel }) {
    const deckGroup = new THREE.Group();
    deckGroup.name = 'wobble_deck';

    const plankColors = ['#f59e0b', '#fbbf24', '#f97316', '#facc15', '#ea580c'];
    const woodGrainTex = getWoodPlankTexture('#ffffff', '#d4d4d4', false);
    const plankCount = 12;
    const totalLen = 12.2;
    const plankGap = totalLen / plankCount;
    for (let i = 0; i < plankCount; i++) {
      const z = -totalLen / 2 + (i + 0.5) * plankGap;
      const arch = Math.sin((i / (plankCount - 1)) * Math.PI) * 0.42;
      const plank = shadow(
        new THREE.Mesh(
          new THREE.BoxGeometry(6.1, 0.24, plankGap * 0.85),
          mat(plankColors[i % plankColors.length], 0.62, 0.04, { map: woodGrainTex }),
        ),
        true,
        true,
      );
      plank.position.set(0, 0.32 + arch, z);
      deckGroup.add(plank);

      // Galvanized carriage bolt heads securing each plank to side beams
      for (const sx of [-2.78, 2.78]) {
        const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 6), darkSteel);
        bolt.position.set(sx, 0.45 + arch, z);
        deckGroup.add(bolt);
      }
    }

    // Side suspension beams
    for (const sx of [-2.95, 2.95]) {
      const rail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, totalLen), paintMat));
      rail.position.set(sx, 0.32, 0);
      deckGroup.add(rail);
    }

    // Braided suspension ropes, vertical cords & festive triangular bunting pennants
    const ropeMat = mat('#fde68a', 0.85, 0.02);
    const flagColors = ['#ef4444', '#38bdf8', '#22c55e', '#facc15', '#ec4899'];
    for (const sx of [-2.95, 2.95]) {
      const curvePts: THREE.Vector3[] = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        const z = -totalLen / 2 + t * totalLen;
        const sag = 1.98 - Math.sin(t * Math.PI) * 0.56;
        curvePts.push(new THREE.Vector3(sx, sag, z));
      }
      const ropeCurve = new THREE.CatmullRomCurve3(curvePts);
      const ropeMesh = new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 20, 0.075, 8, false), ropeMat);
      deckGroup.add(ropeMesh);

      for (let k = 1; k <= 7; k++) {
        const t = k / 8;
        const z = -totalLen / 2 + t * totalLen;
        const topY = 1.98 - Math.sin(t * Math.PI) * 0.56;
        const h = topY - 0.38;
        const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, h, 6), ropeMat);
        cord.position.set(sx, 0.38 + h / 2, z);
        deckGroup.add(cord);

        // Metal thimble clamp at rope junction
        const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), darkSteel);
        clamp.position.set(sx, topY, z);
        deckGroup.add(clamp);

        // Playful pennant flag hanging from rope
        const flag = new THREE.Mesh(
          new THREE.ConeGeometry(0.19, 0.42, 3),
          mat(flagColors[k % flagColors.length], 0.5, 0.04),
        );
        flag.rotation.x = Math.PI;
        flag.position.set(sx, topY - 0.24, z + 0.38);
        deckGroup.add(flag);
      }
    }

    bodyGroup.add(deckGroup);

    // Fixed anchor posts with heavy concrete footings & metallic finials
    const postMat = mat('#ef4444', 0.38, 0.14);
    const capMat = mat('#facc15', 0.22, 0.25);
    for (const sx of [-3.05, 3.05]) {
      for (const sz of [-6.0, 6.0]) {
        const foot = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.26, 10), mat('#64748b', 0.9, 0.04)));
        foot.position.set(sx, 0.13, sz);
        bodyGroup.add(foot);

        const post = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.35, 12), postMat));
        post.position.set(sx, 1.25, sz);
        bodyGroup.add(post);

        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), capMat);
        cap.position.set(sx, 2.48, sz);
        bodyGroup.add(cap);
      }
    }
  },
};

export default objectPlugin;
