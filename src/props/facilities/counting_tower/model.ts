import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { getTowerScaleTexture } from '../../../engine/environmentParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 39,
  id: 'counting_tower',
  name: 'Menara Hitung',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#38bdf8',
  defaultScale: 1,
  halfExtents: { x: 2.2, y: 6.2, z: 2.2 },
  mass: 1600,
  maxSpeed: 0,
  tags: ['menara', 'hitung', 'angka', 'bola', 'edukasi', 'counting'],
  description: 'Menara akrilik bening berskala 1–20 dengan tiang krom berbaut & corong atas untuk menjatuhkan bola angka.',
  build3D({ bodyGroup, trimMat, darkSteel, obj }) {
    const color = obj.color || '#38bdf8';
    const ringMat = mat(color, 0.2, 0.22, {
      emissive: new THREE.Color(color),
      emissiveIntensity: 0.45,
    });
    const chromeMat = mat('#cbd5e1', 0.22, 0.85);

    // Stepped octagonal base plinth with anchor bolts
    const basePlinth = shadow(new THREE.Mesh(new THREE.CylinderGeometry(3.05, 3.3, 0.34, 8), darkSteel), true, true);
    basePlinth.position.y = 0.17;
    bodyGroup.add(basePlinth);
    const base = shadow(new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.95, 0.42, 28), trimMat), true, true);
    base.position.y = 0.52;
    bodyGroup.add(base);

    const baseRing = new THREE.Mesh(new THREE.TorusGeometry(2.68, 0.16, 10, 32), ringMat);
    baseRing.rotation.x = Math.PI / 2;
    baseRing.position.y = 0.74;
    bodyGroup.add(baseRing);

    // Transparent acrylic cylinder shell
    const glass = new THREE.Mesh(
      new THREE.CylinderGeometry(2.25, 2.25, 11.4, 28, 1, true),
      new THREE.MeshPhysicalMaterial({
        color: '#e0f2fe',
        transparent: true,
        opacity: 0.2,
        roughness: 0.06,
        metalness: 0.06,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    );
    glass.position.y = 6.4;
    bodyGroup.add(glass);

    // Crisp graduated 1-20 numeric scale strip on front & back of column
    const scaleMat = new THREE.MeshBasicMaterial({
      map: getTowerScaleTexture(),
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (const sz of [-2.28, 2.28]) {
      const ruler = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 10.9), scaleMat);
      ruler.position.set(0, 6.4, sz);
      if (sz < 0) ruler.rotation.y = Math.PI;
      bodyGroup.add(ruler);
    }

    // 4 brushed chrome structural tie-rods with flange clamps & bolt nuts
    for (let i = 0; i < 4; i++) {
      const ang = (i * Math.PI) / 2 + Math.PI / 4;
      const sx = Math.cos(ang) * 2.34;
      const sz = Math.sin(ang) * 2.34;
      const strut = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 11.6, 10), chromeMat));
      strut.position.set(sx, 6.45, sz);
      bodyGroup.add(strut);
      const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 8), darkSteel);
      flange.position.set(sx, 0.78, sz);
      bodyGroup.add(flange);
      const topCap = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), ringMat);
      topCap.position.set(sx, 12.25, sz);
      bodyGroup.add(topCap);
    }

    // Glowing measurement rings
    for (const h of [3.5, 6.5, 9.5, 12.1]) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.11, 10, 32), ringMat);
      r.rotation.x = Math.PI / 2;
      r.position.y = h;
      bodyGroup.add(r);
    }

    // Flared hopper funnel top with rolled lip rim
    const funnel = new THREE.Mesh(
      new THREE.CylinderGeometry(2.92, 2.25, 0.88, 28, 1, true),
      mat(color, 0.22, 0.18, { side: THREE.DoubleSide, transparent: true, opacity: 0.58 }),
    );
    funnel.position.y = 12.52;
    bodyGroup.add(funnel);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(2.92, 0.1, 10, 32), trimMat);
    lip.rotation.x = Math.PI / 2;
    lip.position.y = 12.95;
    bodyGroup.add(lip);
  },
};

export default objectPlugin;
