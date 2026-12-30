import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { getDetailedCrateTexture, getHazardChevronTexture } from '../../../engine/environmentParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 30,
  id: 'crate',
  name: 'Peti Kayu',
  category: 'dekorasi',
  interaction: 'destructible',
  defaultColor: '#b47b3d',
  defaultScale: 1,
  halfExtents: { x: 0.65, y: 0.65, z: 0.65 },
  mass: 40,
  maxSpeed: 0,
  tags: ['peti', 'kayu', 'hancur'],
  description: 'Peti kayu pengapalan berbingkai besi & paku (atau drum peledak berusuk dengan lampu peringatan berkedip).',
  build3D({ obj, bodyGroup }) {
    if (obj.isExplosiveBarrel) {
      const barrelMat = mat(obj.color || '#dc2626', 0.34, 0.48, {
        emissive: new THREE.Color('#7f1d1d'),
        emissiveIntensity: 0.22,
      });
      // Main stamped steel 55-gallon drum cylinder
      const drum = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 1.54, 24), barrelMat), true, true);
      drum.position.y = 0.77;
      bodyGroup.add(drum);

      // Triple rolled stiffening ribs & flared chime rims
      const rimMat = mat('#111827', 0.42, 0.75);
      for (const ry of [0.06, 0.46, 1.08, 1.48]) {
        const rib = new THREE.Mesh(new THREE.TorusGeometry(0.605, 0.032, 8, 24), ry === 0.06 || ry === 1.48 ? rimMat : barrelMat);
        rib.rotation.x = Math.PI / 2;
        rib.position.y = ry;
        bodyGroup.add(rib);
      }

      // Recessed top drum lid rim
      const topLid = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.03, 20), mat('#991b1b', 0.4, 0.55));
      topLid.position.y = 1.535;
      bodyGroup.add(topLid);

      // Center high-contrast diagonal hazard chevron band
      const hazardMat = mat('#ffffff', 0.42, 0.12, {
        map: getHazardChevronTexture('#facc15', '#111827', 4),
        emissive: new THREE.Color('#78350f'),
        emissiveIntensity: 0.18,
      });
      const midBand = new THREE.Mesh(new THREE.CylinderGeometry(0.612, 0.612, 0.26, 24), hazardMat);
      midBand.position.y = 0.77;
      bodyGroup.add(midBand);

      // Steel bung plug cap + pulsing crimson hazard strobe cap
      const steelBung = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.07, 10), mat('#94a3b8', 0.28, 0.8));
      steelBung.position.set(-0.24, 1.57, -0.14);
      bodyGroup.add(steelBung);

      const warnCap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.16, 0.12, 12),
        mat('#fb7185', 0.18, 0.1, {
          emissive: new THREE.Color('#ef4444'),
          emissiveIntensity: 1.8,
        }),
      );
      warnCap.name = 'barrel_warn_cap';
      warnCap.position.set(0.22, 1.6, 0);
      bodyGroup.add(warnCap);
      return;
    }

    // Standard shipping crate with recessed plank core, raised timber battens & forged iron corner brackets
    const crateMat = mat(obj.color || '#c08749', 0.82, 0.03, { map: getDetailedCrateTexture() });
    const frameMat = mat('#8a5624', 0.86, 0.02);
    const ironMat = mat('#1e293b', 0.45, 0.75);

    const core = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.22, 1.22, 1.22), crateMat), true, true);
    core.position.y = 0.65;
    bodyGroup.add(core);

    // Raised outer corner timber rails for authentic 3D relief
    for (const sx of [-0.59, 0.59]) {
      for (const sz of [-0.59, 0.59]) {
        const post = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.3, 0.12), frameMat));
        post.position.set(sx, 0.65, sz);
        bodyGroup.add(post);

        // Forged steel corner gusset caps at top & bottom corners
        for (const sy of [0.06, 1.24]) {
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.11, 0.145), ironMat);
          cap.position.set(sx, sy, sz);
          bodyGroup.add(cap);
        }
      }
    }

    // Top & bottom horizontal rim beams along X and Z
    for (const sy of [0.06, 1.24]) {
      for (const s of [-0.59, 0.59]) {
        const beamX = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.11, 0.11), frameMat);
        beamX.position.set(0, sy, s);
        bodyGroup.add(beamX);
        const beamZ = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.11, 1.3), frameMat);
        beamZ.position.set(s, sy, 0);
        bodyGroup.add(beamZ);
      }
    }
  },
};

export default objectPlugin;
