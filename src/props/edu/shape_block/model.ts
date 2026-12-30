import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { normalizeShapeKind } from '../../../sim/pluggable.ts';

const objectPlugin: ObjectPlugin = {
  order: 32,
  id: 'shape_block',
  name: 'Bentuk Edukasi 3D',
  category: 'dekorasi',
  interaction: 'destructible',
  defaultColor: '#22c55e',
  defaultScale: 1,
  halfExtents: { x: 1.15, y: 1.15, z: 1.15 },
  mass: 50,
  maxSpeed: 0,
  tags: ['bentuk', 'shape', 'segitiga', 'bintang', 'edukasi', 'anak'],
  description: '10 bentuk 3D satin-gloss beraksen lis putih halus (Triangle, Star, Heart, Pyramid, Cone, Cylinder, Diamond, Donut, Cube, Sphere) bersuara bahasa Inggris.',
  build3D({ obj, bodyGroup }) {
    const kind = normalizeShapeKind(obj.decalText ?? obj.name);
    const shapeMat = mat(obj.color || '#22c55e', 0.24, 0.14);
    const rimMat = mat('#f8fafc', 0.26, 0.18);
    const goldAccent = mat('#fde68a', 0.22, 0.68);

    if (kind === 'triangle') {
      const tri = new THREE.Shape();
      tri.moveTo(0, 1.35);
      tri.lineTo(-1.25, -0.82);
      tri.lineTo(1.25, -0.82);
      tri.closePath();
      const geo = new THREE.ExtrudeGeometry(tri, {
        depth: 0.92,
        bevelEnabled: true,
        bevelThickness: 0.14,
        bevelSize: 0.12,
        bevelSegments: 3,
      });
      geo.center();
      const mesh = shadow(new THREE.Mesh(geo, shapeMat));
      mesh.position.y = 1.14;
      bodyGroup.add(mesh);
      const inner = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 3), rimMat);
      inner.position.set(0, 1.0, 0.59);
      inner.rotation.z = Math.PI / 6;
      bodyGroup.add(inner);
    } else if (kind === 'pyramid') {
      const mesh = shadow(new THREE.Mesh(new THREE.ConeGeometry(1.38, 2.25, 4), shapeMat));
      mesh.position.y = 1.125;
      mesh.rotation.y = Math.PI / 4;
      bodyGroup.add(mesh);
      const base = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.12, 2.04), rimMat);
      base.position.y = 0.06;
      bodyGroup.add(base);
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.44, 4), goldAccent);
      cap.position.y = 2.08;
      cap.rotation.y = Math.PI / 4;
      bodyGroup.add(cap);
    } else if (kind === 'cube') {
      const mesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.86, 1.86, 1.86), shapeMat));
      mesh.position.y = 0.98;
      bodyGroup.add(mesh);
      for (const sx of [-0.93, 0.93]) {
        for (const sz of [-0.93, 0.93]) {
          const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.86, 8), rimMat);
          edge.position.set(sx, 0.98, sz);
          bodyGroup.add(edge);
        }
      }
      for (const sy of [0.08, 1.88]) {
        const ring = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.11, 1.94), rimMat);
        ring.position.y = sy;
        bodyGroup.add(ring);
      }
    } else if (kind === 'sphere') {
      bodyGroup.position.y = 1.05;
      const mesh = shadow(new THREE.Mesh(new THREE.SphereGeometry(1.05, 28, 22), shapeMat));
      bodyGroup.add(mesh);
      const band1 = new THREE.Mesh(new THREE.TorusGeometry(1.045, 0.055, 10, 32), rimMat);
      bodyGroup.add(band1);
      const band2 = new THREE.Mesh(new THREE.TorusGeometry(1.045, 0.045, 10, 32), goldAccent);
      band2.rotation.x = Math.PI / 2;
      bodyGroup.add(band2);
    } else if (kind === 'cylinder') {
      const mesh = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 2.12, 28), shapeMat));
      mesh.position.y = 1.08;
      bodyGroup.add(mesh);
      for (const ry of [0.08, 2.12]) {
        const cap = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.068, 10, 28), rimMat);
        cap.rotation.x = Math.PI / 2;
        cap.position.y = ry;
        bodyGroup.add(cap);
      }
    } else if (kind === 'cone') {
      const mesh = shadow(new THREE.Mesh(new THREE.ConeGeometry(1.12, 2.32, 28), shapeMat));
      mesh.position.y = 1.18;
      bodyGroup.add(mesh);
      const baseRing = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.072, 10, 28), rimMat);
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.y = 0.08;
      bodyGroup.add(baseRing);
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), goldAccent);
      tip.position.y = 2.34;
      bodyGroup.add(tip);
    } else if (kind === 'diamond') {
      const gemMat = mat(obj.color || '#38bdf8', 0.14, 0.35, {
        emissive: new THREE.Color(obj.color || '#38bdf8'),
        emissiveIntensity: 0.18,
      });
      const mesh = shadow(new THREE.Mesh(new THREE.OctahedronGeometry(1.26, 0), gemMat));
      mesh.scale.set(1, 1.18, 1);
      mesh.position.y = 1.5;
      bodyGroup.add(mesh);
      const girdle = new THREE.Mesh(new THREE.TorusGeometry(1.24, 0.045, 8, 4), rimMat);
      girdle.rotation.x = Math.PI / 2;
      girdle.position.y = 1.5;
      bodyGroup.add(girdle);
    } else if (kind === 'star') {
      const star = new THREE.Shape();
      const outerR = 1.32;
      const innerR = 0.56;
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? outerR : innerR;
        const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
        const sx = Math.cos(a) * r;
        const sy = Math.sin(a) * r;
        if (i === 0) star.moveTo(sx, sy);
        else star.lineTo(sx, sy);
      }
      star.closePath();
      const geo = new THREE.ExtrudeGeometry(star, {
        depth: 0.62,
        bevelEnabled: true,
        bevelThickness: 0.12,
        bevelSize: 0.1,
        bevelSegments: 3,
      });
      geo.center();
      const mesh = shadow(new THREE.Mesh(geo, shapeMat));
      mesh.position.y = 1.36;
      bodyGroup.add(mesh);
      const centerGem = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), goldAccent);
      centerGem.scale.set(1, 1, 0.65);
      centerGem.position.set(0, 1.36, 0.42);
      bodyGroup.add(centerGem);
    } else if (kind === 'donut') {
      const mesh = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.4, 20, 34), shapeMat));
      mesh.position.y = 1.3;
      bodyGroup.add(mesh);
      // Glossy icing ring & cheerful sprinkles
      const icing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.34, 14, 30, Math.PI * 2), rimMat);
      icing.position.set(0, 1.3, 0.12);
      bodyGroup.add(icing);
    } else {
      // heart
      const heart = new THREE.Shape();
      heart.moveTo(0, -1.0);
      heart.bezierCurveTo(0.15, -0.82, 1.25, -0.1, 1.25, 0.52);
      heart.bezierCurveTo(1.25, 1.12, 0.45, 1.32, 0, 0.72);
      heart.bezierCurveTo(-0.45, 1.32, -1.25, 1.12, -1.25, 0.52);
      heart.bezierCurveTo(-1.25, -0.1, -0.15, -0.82, 0, -1.0);
      const geo = new THREE.ExtrudeGeometry(heart, {
        depth: 0.66,
        bevelEnabled: true,
        bevelThickness: 0.14,
        bevelSize: 0.1,
        bevelSegments: 3,
      });
      geo.center();
      const mesh = shadow(new THREE.Mesh(geo, shapeMat));
      mesh.position.y = 1.28;
      bodyGroup.add(mesh);
    }
  },
};

export default objectPlugin;
