import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { getBarkTexture } from '../../../engine/environmentParts.ts';

/** Builds a scalloped drooping evergreen bough skirt for authentic pine silhouettes */
function createPineBoughGeo(radius: number, height: number, radialSegs = 14, lobes = 7, seed = 0): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, radialSegs, 2, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.05) {
      const ang = Math.atan2(z, x);
      const lobe = 1 + Math.sin(ang * lobes + seed) * 0.16 + Math.cos(ang * (lobes + 2) - seed) * 0.06;
      // Droop lower tips gently downward for natural conifer weight
      const normY = (y + height / 2) / height;
      const droop = normY < 0.25 ? -0.14 * height * (lobe - 0.85) : 0;
      pos.setXYZ(i, x * lobe, y + droop, z * lobe);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

const objectPlugin: ObjectPlugin = {
  order: 20,
  id: 'pine_tree',
  name: 'Pohon Pinus',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#1f5e3b',
  defaultScale: 1,
  halfExtents: { x: 1.4, y: 3.8, z: 1.4 },
  mass: 800,
  maxSpeed: 0,
  tags: ['pohon', 'pinus', 'hutan'],
  description: 'Pohon pinus tinggi bertingkat dengan ranting menjuntai yang bergoyang lentur tertiup angin.',
  build3D({ obj, rig, bodyGroup }) {
    const baseColor = new THREE.Color(obj.color || '#1f5e3b');
    const leafMat = mat(obj.color || '#1f5e3b', 0.9, 0.0);
    const leafDarkMat = mat(baseColor.clone().multiplyScalar(0.75).getStyle(), 0.94, 0.0);
    const leafTipMat = mat(baseColor.clone().lerp(new THREE.Color('#6ee7b7'), 0.16).getStyle(), 0.86, 0.0);
    rig.paintMaterials.length = 0;
    rig.paintMaterials.push(leafMat);

    const barkMat = mat('#664028', 0.95, 0.0, { map: getBarkTexture() });

    // Ground roots & mossy pine needle ring
    const mound = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 1.05, 0.1, 10), mat('#4b4632', 0.96, 0)), false, true);
    mound.position.y = 0.05;
    bodyGroup.add(mound);

    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const root = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.72, 6), barkMat));
      root.position.set(Math.cos(a) * 0.34, 0.22, Math.sin(a) * 0.34);
      root.rotation.set(Math.sin(a) * 0.68, 0, -Math.cos(a) * 0.68);
      bodyGroup.add(root);
    }

    // Tapered central trunk
    const trunk = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.38, 6.2, 10), barkMat));
    trunk.position.y = 3.1;
    bodyGroup.add(trunk);

    // Small dead lower twig stubs for forest realism
    for (let i = 0; i < 3; i++) {
      const a = i * 2.15 + 0.8;
      const stub = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.55, 6), barkMat));
      stub.position.set(Math.cos(a) * 0.36, 1.15 + i * 0.28, Math.sin(a) * 0.36);
      stub.rotation.set(Math.sin(a) * 1.18, 0, -Math.cos(a) * 1.18);
      bodyGroup.add(stub);
    }

    // 4 articulated scalloped bough tiers with progressive wind-whip lag
    const tiers: Array<[number, number, number, number, THREE.Material, number]> = [
      [1.85, 1.85, 2.05, 8, leafDarkMat, 0.3],
      [3.05, 1.52, 1.9, 7, leafMat, 1.2],
      [4.28, 1.18, 1.72, 7, leafMat, 2.4],
      [5.42, 0.82, 1.65, 6, leafTipMat, 3.6],
    ];
    tiers.forEach(([yBase, rad, h, lobes, m, seed], idx) => {
      const pivot = new THREE.Group();
      pivot.name = `tree_tier_${idx}`;
      pivot.position.y = yBase;
      bodyGroup.add(pivot);

      const mainCone = shadow(new THREE.Mesh(createPineBoughGeo(rad, h, 14, lobes, seed), m));
      mainCone.position.y = h * 0.38;
      pivot.add(mainCone);

      if (idx < 3) {
        // Offset inner skirt rotated for fuller layered pine branch volume
        const subCone = shadow(
          new THREE.Mesh(createPineBoughGeo(rad * 0.9, h * 0.72, 12, lobes - 1, seed + 1.9), idx === 0 ? leafMat : leafDarkMat),
        );
        subCone.position.y = h * 0.14;
        subCone.rotation.y = Math.PI / lobes;
        pivot.add(subCone);
      }
    });

    // Subtle leader spire tip inside tier 3
    const tier3 = bodyGroup.getObjectByName('tree_tier_3');
    if (tier3) {
      const spire = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.85, 7), leafTipMat));
      spire.position.y = 1.65;
      tier3.add(spire);
    }
  },
};

export default objectPlugin;
