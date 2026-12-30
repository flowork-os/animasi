import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow, getRoadTex } from '../../../objects/shared.ts';
import { getConcreteTexture } from '../../../engine/environmentParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 25,
  id: 'road_strip',
  name: 'Jalan Aspal',
  category: 'dekorasi',
  interaction: 'surface',
  defaultColor: '#374151',
  defaultScale: 1,
  halfExtents: { x: 3.6, y: 0.08, z: 6 },
  mass: 10000,
  maxSpeed: 0,
  tags: ['jalan', 'aspal', 'permukaan'],
  description: 'Segmen jalan aspal perkotaan dengan trotoar beton, selokan drainase, dan mata kucing reflektif.',
  build3D({ bodyGroup, darkSteel }) {
    const roadMat = mat('#ffffff', 0.94, 0.0, {
      map: getRoadTex(),
      envMapIntensity: 0.2,
    });
    const sideMat = mat('#475569', 0.94, 0.02, { envMapIntensity: 0.15 });
    const curbMat = mat('#cbd5e1', 0.88, 0.04, { map: getConcreteTexture('#cbd5e1', 1, 3) });
    const catWhite = mat('#f8fafc', 0.25, 0.2, {
      emissive: new THREE.Color('#e2e8f0'),
      emissiveIntensity: 0.35,
    });
    const catAmber = mat('#fbbf24', 0.25, 0.2, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.55,
    });

    // Main asphalt roadbed (top matches physics surface height ~0.16)
    const slab = shadow(
      new THREE.Mesh(new THREE.BoxGeometry(6.48, 0.16, 12.0), [
        sideMat,
        sideMat,
        roadMat,
        sideMat,
        sideMat,
        sideMat,
      ]),
      false,
      true,
    );
    slab.position.y = 0.08;
    bodyGroup.add(slab);

    // Raised concrete curbs with expansion joint lines & storm drain grates
    for (const sx of [-3.42, 3.42]) {
      const curb = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.26, 12.0), curbMat), true, true);
      curb.position.set(sx, 0.13, 0);
      bodyGroup.add(curb);

      // Subtle dark curb expansion joints every 3m
      for (const jz of [-3.0, 0.0, 3.0]) {
        const joint = new THREE.Mesh(new THREE.BoxGeometry(0.37, 0.27, 0.04), sideMat);
        joint.position.set(sx, 0.13, jz);
        bodyGroup.add(joint);
      }

      // Storm drain grate recessed alongside curb
      const grate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.72), darkSteel);
      grate.position.set(sx > 0 ? 3.04 : -3.04, 0.162, 1.5);
      bodyGroup.add(grate);
      for (let slot = -0.26; slot <= 0.26; slot += 0.13) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.026, 0.03), mat('#0f172a', 0.7, 0.5));
        bar.position.set(sx > 0 ? 3.04 : -3.04, 0.163, 1.5 + slot);
        bodyGroup.add(bar);
      }
    }

    // Reflective cat's-eye road studs along shoulder lines & dashed centerline
    for (const sz of [-4.5, -1.5, 1.5, 4.5]) {
      const centerStud = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.028, 0.11), catAmber);
      centerStud.position.set(0, 0.168, sz);
      bodyGroup.add(centerStud);

      for (const sx of [-2.68, 2.68]) {
        const sideStud = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.026, 0.09), catWhite);
        sideStud.position.set(sx, 0.166, sz);
        bodyGroup.add(sideStud);
      }
    }
  },
};

export default objectPlugin;
