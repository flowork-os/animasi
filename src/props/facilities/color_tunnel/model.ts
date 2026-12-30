import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { parsePaintTunnelSpec } from '../../../sim/colorTunnel.ts';
import { buildPaintWashBooth } from './paintBooth.ts';
export { updatePaintBoothColor } from './texturesAndRollers.ts';

const objectPlugin: ObjectPlugin = {
  order: 37,
  id: 'color_tunnel',
  name: 'Terowongan Warna',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#ec4899',
  defaultScale: 1,
  halfExtents: { x: 4.4, y: 4.2, z: 3.8 },
  mass: 1800,
  maxSpeed: 0,
  tags: ['terowongan', 'warna', 'carwash', 'pelangi', 'edukasi', 'anak'],
  description: 'Booth pencucian & pengecatan warna otomatis dengan rol sikat berputar, tirai cat, semprotan aktif, tangki cat di atas, dan papan nama warna dinamis.',
  build3D({ obj, bodyGroup, trimMat, darkSteel }) {
    const paintSpec = parsePaintTunnelSpec(obj.decalText);
    const archCount = 3;
    const spacing = paintSpec ? 3.5 : 2.15;

    if (paintSpec) {
      buildPaintWashBooth(bodyGroup, paintSpec, archCount, spacing, trimMat, darkSteel);
      return;
    }

    const rainbowBands = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];
    for (let k = 0; k < archCount; k++) {
      const zOff = (k - (archCount - 1) / 2) * spacing;
      const archG = new THREE.Group();
      archG.position.z = zOff;

      const frame = shadow(new THREE.Mesh(new THREE.TorusGeometry(4.92, 0.16, 10, 32, Math.PI), darkSteel));
      frame.position.y = 1.25;
      archG.add(frame);

      rainbowBands.forEach((hex, idx) => {
        const rad = 4.65 - idx * 0.28;
        const tube = new THREE.Mesh(
          new THREE.TorusGeometry(rad, 0.19, 12, 32, Math.PI),
          mat(hex, 0.22, 0.12, { emissive: new THREE.Color(hex), emissiveIntensity: 0.28 }),
        );
        tube.position.y = 1.25;
        archG.add(tube);
      });

      for (const sx of [-4.55, 4.55]) {
        const plinth = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.28, 14), darkSteel));
        plinth.position.set(sx, 0.14, 0);
        archG.add(plinth);
        const col = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.72, 16), trimMat));
        col.position.set(sx, 1.0, 0);
        archG.add(col);
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 14, 12),
          mat('#ffffff', 0.15, 0.06, { emissive: new THREE.Color('#e0f2fe'), emissiveIntensity: 0.4 }),
        );
        cap.position.set(sx, 1.94, 0);
        archG.add(cap);
      }
      bodyGroup.add(archG);
    }

    for (let i = 0; i < 6; i++) {
      const rx = -2.75 + i * 1.1;
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 1.45, 0.08),
        mat(rainbowBands[i], 0.55, 0.04, { transparent: true, opacity: 0.78 }),
      );
      ribbon.position.set(rx, 4.1, 0);
      bodyGroup.add(ribbon);
    }

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.08, spacing * archCount + 1.5),
      mat('#f8fafc', 0.18, 0.18, { transparent: true, opacity: 0.52 }),
    );
    pad.position.y = 0.04;
    bodyGroup.add(pad);

    for (const sx of [-3.65, 3.65]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.22, spacing * archCount + 1.2),
        mat('#facc15', 0.35, 0.15),
      );
      rail.position.set(sx, 0.11, 0);
      bodyGroup.add(rail);
    }
  },
};

export default objectPlugin;
