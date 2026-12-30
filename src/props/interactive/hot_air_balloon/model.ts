import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { getBalloonGoreTexture } from '../../../engine/environmentParts.ts';

/** Builds an authentic teardrop hot air balloon envelope via LatheGeometry */
function createBalloonEnvelopeGeo(): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.72, 2.75), // bottom throat mouth
    new THREE.Vector2(1.02, 3.15),
    new THREE.Vector2(1.62, 3.9),
    new THREE.Vector2(2.38, 4.95),
    new THREE.Vector2(2.92, 6.05), // widest equator bulge
    new THREE.Vector2(2.85, 7.05),
    new THREE.Vector2(2.38, 7.95),
    new THREE.Vector2(1.52, 8.62),
    new THREE.Vector2(0.55, 8.95),
    new THREE.Vector2(0.0, 9.02),  // rounded crown cap
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  geo.computeVertexNormals();
  return geo;
}

const objectPlugin: ObjectPlugin = {
  order: 34,
  id: 'hot_air_balloon',
  name: 'Balon Udara',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#f43f5e',
  defaultScale: 1,
  halfExtents: { x: 2.5, y: 5, z: 2.5 },
  mass: 300,
  maxSpeed: 0,
  tags: ['balon', 'wahana', 'langit'],
  description: 'Balon udara berbentuk tetesan air bergaris gore dengan keranjang anyaman, karung pasir, dan api burner menyala.',
  build3D({ obj, rig, bodyGroup, darkSteel }) {
    const goreTex = getBalloonGoreTexture(obj.color || '#f43f5e', '#fef3c7');
    const envMat = mat('#ffffff', 0.62, 0.04, { map: goreTex });
    rig.paintMaterials.length = 0;
    rig.paintMaterials.push(envMat);

    // Sculpted teardrop envelope
    const envelope = shadow(new THREE.Mesh(createBalloonEnvelopeGeo(), envMat), true, true);
    bodyGroup.add(envelope);

    // Reinforced Nomex lower skirt ring
    const skirt = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.09, 8, 24), mat('#334155', 0.72, 0.25));
    skirt.rotation.x = Math.PI / 2;
    skirt.position.y = 2.76;
    bodyGroup.add(skirt);

    // Overhead propane burner frame + twin fuel coils + animated flame
    const burnerFrame = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.34, 12, 1, true), darkSteel);
    burnerFrame.position.y = 2.25;
    bodyGroup.add(burnerFrame);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.72, 10),
      mat('#fef08a', 0.1, 0, {
        emissive: new THREE.Color('#f97316'),
        emissiveIntensity: 1.6,
        transparent: true,
        opacity: 0.9,
      }),
    );
    flame.name = 'balloon_flame';
    flame.position.y = 2.68;
    bodyGroup.add(flame);

    // Woven wicker gondola basket with padded leather top rim
    const basketMat = mat('#9a5d2e', 0.9, 0.02);
    const leatherMat = mat('#451a03', 0.65, 0.06);
    const basket = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.05, 1.42), basketMat), true, true);
    basket.position.y = 0.56;
    bodyGroup.add(basket);
    const basketRim = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.16, 1.52), leatherMat);
    basketRim.position.y = 1.08;
    bodyGroup.add(basketRim);

    // Tiny ballast sandbags hanging off corners
    const bagMat = mat('#d6b98c', 0.9, 0.0);
    for (const sx of [-0.76, 0.76]) {
      const bag = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), bagMat);
      bag.scale.set(0.85, 1.25, 0.85);
      bag.position.set(sx, 0.78, 0);
      bodyGroup.add(bag);
    }

    // 4 angled steel suspension cables from basket corners up to envelope throat ring
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const start = new THREE.Vector3(sx * 0.68, 1.12, sz * 0.68);
        const end = new THREE.Vector3(sx * 0.54, 2.75, sz * 0.54);
        const diff = end.clone().sub(start);
        const len = diff.length();
        const mid = start.clone().add(end).multiplyScalar(0.5);
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, len, 6), darkSteel);
        rope.position.copy(mid);
        rope.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
        bodyGroup.add(rope);
      }
    }
  },
};

export default objectPlugin;
