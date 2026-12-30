import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, getLetterBlockTex, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 45,
  id: 'domino_block',
  name: 'Domino Balok',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#ef4444',
  defaultScale: 1,
  halfExtents: { x: 1.05, y: 1.85, z: 0.34 },
  mass: 85,
  maxSpeed: 0,
  tags: ['domino', 'balok', 'huruf', 'berantai', 'playground', 'fisika', 'anak'],
  description: 'Balok domino keramik glossy berbingkai putih membulat yang jatuh berantai (chain reaction) saat ditabrak!',
  build3D({ obj, bodyGroup }) {
    const ch = (obj.decalText || obj.name || 'D').toUpperCase().match(/[A-Z0-9]/)?.[0] ?? 'D';
    const color = obj.color || '#ef4444';
    const faceTex = getLetterBlockTex(ch, color);
    const ceramicMat = mat('#f8fafc', 0.24, 0.08);
    const faceMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      roughness: 0.26,
      metalness: 0.06,
    });

    // Beveled rounded domino ceramic casing
    const shape = new THREE.Shape();
    const hw = 0.94;
    const hh = 1.76;
    const r = 0.18;
    shape.moveTo(-hw + r, -hh);
    shape.lineTo(hw - r, -hh);
    shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
    shape.lineTo(hw, hh - r);
    shape.quadraticCurveTo(hw, hh, hw - r, hh);
    shape.lineTo(-hw + r, hh);
    shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
    shape.lineTo(-hw, -hh + r);
    shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.44,
      bevelEnabled: true,
      bevelThickness: 0.07,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    geo.translate(0, 0, -0.22);
    const shell = shadow(new THREE.Mesh(geo, ceramicMat), true, true);
    shell.position.y = 1.85;
    bodyGroup.add(shell);

    // Front & back colorful inset letter face plates + subtle gold divider bar
    for (const sz of [-0.295, 0.295]) {
      const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 1.76), faceMat);
      panel.position.set(0, 1.85, sz);
      if (sz < 0) panel.rotation.y = Math.PI;
      bodyGroup.add(panel);
    }
    const brassPip = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.62, 10), mat('#fbbf24', 0.22, 0.85));
    brassPip.rotation.x = Math.PI / 2;
    brassPip.position.set(0, 0.56, 0);
    bodyGroup.add(brassPip);
  },
};

export default objectPlugin;
