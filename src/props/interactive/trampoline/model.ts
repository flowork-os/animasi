import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 43,
  id: 'trampoline',
  name: 'Trampolin Lompat',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#22c55e',
  defaultScale: 1,
  halfExtents: { x: 3.1, y: 0.9, z: 3.1 },
  mass: 650,
  maxSpeed: 0,
  tags: ['trampolin', 'lompat', 'boing', 'playground', 'fisika', 'anak'],
  description: 'Trampolin bulat membal dengan kaki baja lengkung U, 16 pegas logam radial, dan bantalan cincin empuk.',
  build3D({ bodyGroup }) {
    const legMat = mat('#334155', 0.42, 0.72);
    const springMat = mat('#cbd5e1', 0.25, 0.85);
    const rubberMat = mat('#0f172a', 0.92, 0.04);

    // 6 U-shaped curved tubular steel leg arches with rubber ground feet
    const legCount = 6;
    for (let i = 0; i < legCount; i++) {
      const a = (i / legCount) * Math.PI * 2;
      const g = new THREE.Group();
      g.rotation.y = a;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(2.68, 0.9, -0.58),
        new THREE.Vector3(2.74, 0.14, -0.5),
        new THREE.Vector3(2.74, 0.08, 0),
        new THREE.Vector3(2.74, 0.14, 0.5),
        new THREE.Vector3(2.68, 0.9, 0.58),
      ]);
      const arch = shadow(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.085, 8, false), legMat));
      g.add(arch);
      const footPad = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.08, 10), rubberMat);
      footPad.position.set(2.74, 0.04, 0);
      g.add(footPad);
      bodyGroup.add(g);
    }

    // Outer steel frame ring + segmented cushioned yellow spring guard pad
    const steelRing = new THREE.Mesh(new THREE.TorusGeometry(2.78, 0.12, 10, 36), legMat);
    steelRing.rotation.x = Math.PI / 2;
    steelRing.position.y = 0.86;
    bodyGroup.add(steelRing);

    const ring = shadow(
      new THREE.Mesh(
        new THREE.TorusGeometry(2.8, 0.3, 14, 36),
        mat('#facc15', 0.32, 0.1, { emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0.16 }),
      ),
      true,
      true,
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.94;
    bodyGroup.add(ring);

    // Elastic jumping mat (preserves exact name `trampoline_pad` for squash & stretch!)
    const padGroup = new THREE.Group();
    padGroup.name = 'trampoline_pad';
    padGroup.position.y = 0.9;

    const bounceMat = shadow(
      new THREE.Mesh(new THREE.CylinderGeometry(2.38, 2.38, 0.15, 32), mat('#1e293b', 0.72, 0.06)),
      true,
      true,
    );
    padGroup.add(bounceMat);

    // 16 visible radial metallic tension springs linking canvas mat to outer frame
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const spr = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 6), springMat);
      spr.position.set(Math.cos(a) * 2.52, 0.02, Math.sin(a) * 2.52);
      spr.rotation.z = Math.PI / 2;
      spr.rotation.y = -a;
      padGroup.add(spr);
    }

    // Bright bullseye rings
    const midRing = new THREE.Mesh(
      new THREE.CylinderGeometry(1.68, 1.68, 0.17, 28),
      mat('#22c55e', 0.32, 0.06, { emissive: new THREE.Color('#16a34a'), emissiveIntensity: 0.28 }),
    );
    padGroup.add(midRing);

    const centerDot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.84, 0.19, 24),
      mat('#ec4899', 0.28, 0.08, { emissive: new THREE.Color('#db2777'), emissiveIntensity: 0.35 }),
    );
    padGroup.add(centerDot);

    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.21, 18),
      mat('#fef08a', 0.22, 0.1, { emissive: new THREE.Color('#fde047'), emissiveIntensity: 0.42 }),
    );
    padGroup.add(core);

    bodyGroup.add(padGroup);
  },
};

export default objectPlugin;
