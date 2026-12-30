import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { getConcreteTexture } from '../../../engine/environmentParts.ts';

/** Generates an angular stratified rock with flattened bedded underside */
function makeBoulderGeo(radius: number, detail: number, seed: number, flatBottom = true): THREE.BufferGeometry {
  const geo = new THREE.DodecahedronGeometry(radius, detail);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);
    const strata = Math.sin(y * 5.2 + seed) * 0.08;
    const facet = Math.cos(x * 2.4 + z * 2.9 + seed * 1.4) * 0.12;
    const s = 1 + strata + facet;
    x *= s;
    z *= s;
    y *= 0.85 + Math.sin(x * 1.7 - z * 1.3 + seed) * 0.08;
    if (flatBottom && y < -radius * 0.42) {
      y = -radius * 0.42 + (y + radius * 0.42) * 0.18;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

const objectPlugin: ObjectPlugin = {
  order: 21,
  id: 'rock_cluster',
  name: 'Batu Alam',
  category: 'dekorasi',
  interaction: 'static',
  defaultColor: '#6b7280',
  defaultScale: 1,
  halfExtents: { x: 1.5, y: 0.9, z: 1.3 },
  mass: 2400,
  maxSpeed: 0,
  tags: ['batu', 'alam', 'solid'],
  description: 'Gugusan batu granit berlapis alami dengan lumut dan kerikil dasar.',
  build3D({ obj, rig, bodyGroup }) {
    const baseHex = obj.color || '#6b7280';
    const baseCol = new THREE.Color(baseHex);
    const rockTex = getConcreteTexture('#ffffff', 2, 2);
    const rockMat = mat(baseHex, 0.94, 0.03, { map: rockTex });
    const rockDarkMat = mat(baseCol.clone().multiplyScalar(0.72).getStyle(), 0.96, 0.04, { map: rockTex });
    const rockLightMat = mat(baseCol.clone().lerp(new THREE.Color('#cbd5e1'), 0.25).getStyle(), 0.9, 0.02, { map: rockTex });
    const mossMat = mat('#4d7c3f', 0.96, 0.0);

    rig.paintMaterials.length = 0;
    rig.paintMaterials.push(rockMat);

    // Main stratified central boulder
    const r1 = shadow(new THREE.Mesh(makeBoulderGeo(1.18, 1, 0.7), rockMat));
    r1.position.set(-0.08, 0.54, 0.0);
    r1.scale.set(1.22, 0.88, 0.98);
    r1.rotation.y = 0.45;
    bodyGroup.add(r1);

    // Angled flanking dark slate boulder
    const r2 = shadow(new THREE.Mesh(makeBoulderGeo(0.78, 1, 2.3), rockDarkMat));
    r2.position.set(0.92, 0.36, 0.38);
    r2.scale.set(1.05, 0.82, 0.95);
    r2.rotation.set(0.08, 1.15, -0.14);
    bodyGroup.add(r2);

    // Lighter quartzite accent slab leaning into center
    const r3 = shadow(new THREE.Mesh(makeBoulderGeo(0.66, 1, 4.1), rockLightMat));
    r3.position.set(-0.88, 0.32, -0.45);
    r3.scale.set(1.08, 0.76, 0.9);
    r3.rotation.set(-0.1, -0.8, 0.16);
    bodyGroup.add(r3);

    // Small foreground wedge stone
    const r4 = shadow(new THREE.Mesh(makeBoulderGeo(0.42, 0, 5.8), rockDarkMat));
    r4.position.set(0.28, 0.18, 0.88);
    r4.scale.set(1.25, 0.58, 0.88);
    bodyGroup.add(r4);

    // Scattered natural pebbles
    const pebbles: Array<[number, number, number, number]> = [
      [1.26, 0.09, -0.22, 0.19],
      [-1.18, 0.08, 0.58, 0.16],
      [-0.25, 0.07, -0.96, 0.15],
      [0.62, 0.06, -0.78, 0.12],
    ];
    pebbles.forEach(([px, py, pz, s], i) => {
      const p = shadow(new THREE.Mesh(new THREE.DodecahedronGeometry(s, 0), i % 2 === 0 ? rockLightMat : rockMat), false, true);
      p.position.set(px, py, pz);
      p.scale.set(1.3, 0.55, 1.0);
      p.rotation.y = i * 1.4;
      bodyGroup.add(p);
    });

    // Subtle moss cushions nestled along upper rock shelf & seam
    const mossPads: Array<[number, number, number, number, number, number]> = [
      [-0.28, 1.04, -0.14, 0.42, 0.09, 0.34],
      [0.72, 0.64, 0.25, 0.28, 0.07, 0.24],
      [-0.78, 0.56, -0.35, 0.24, 0.06, 0.2],
    ];
    for (const [mx, my, mz, sx, sy, sz] of mossPads) {
      const moss = shadow(new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), mossMat), false, true);
      moss.position.set(mx, my, mz);
      moss.scale.set(sx, sy, sz);
      bodyGroup.add(moss);
    }
  },
};

export default objectPlugin;
