import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat } from '../../../objects/shared.ts';
import { buildSatriaLegsAndTorso, type SatriaMats } from './armorAndBody.ts';
import { buildSatriaJetpackHeadAndArms } from './gearAndHead.ts';

const objectPlugin: ObjectPlugin = {
  order: 10,
  id: 'satria_bintang',
  name: 'Satria Bintang',
  category: 'karakter',
  interaction: 'character',
  defaultColor: '#4f46e5',
  defaultScale: 1.08,
  halfExtents: { x: 0.56, y: 1.38, z: 0.56 },
  mass: 95,
  maxSpeed: 16,
  tags: ['satria', 'bintang', 'utama', 'hero', 'pemeran utama', 'karakter', 'kapten', 'nova', 'perisai', 'blaster', 'sayap'],
  description:
    'Pemeran utama Satria Bintang berarmor sculpted putih-indigo & emas, helm berbevel V-crest, jubah berkibar berlapis, Perisai Bintang holo, jetpack kembar, dan Blaster Bintang Nova (E).',
  build3D({ rig, bodyGroup, paintMat }) {
    const mats: SatriaMats = {
      paintMat,
      pearlArmor: mat('#f8fafc', 0.22, 0.26),
      navyJoint: mat('#1e1b4b', 0.44, 0.52),
      skinTone: mat('#f6c9a8', 0.54, 0.02),
      hairDark: mat('#0f172a', 0.62, 0.1),
      goldTrim: mat('#fbbf24', 0.18, 0.88, { emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0.42 }),
      starGlow: mat('#67e8f9', 0.08, 0.15, { emissive: new THREE.Color('#22d3ee'), emissiveIntensity: 2.1 }),
      shieldGlass: mat('#38bdf8', 0.1, 0.22, { emissive: new THREE.Color('#06b6d4'), emissiveIntensity: 1.25, transparent: true, opacity: 0.58 }),
      capeMat: mat('#e11d48', 0.48, 0.08, { emissive: new THREE.Color('#9f1239'), emissiveIntensity: 0.16 }),
    };
    buildSatriaLegsAndTorso(rig, bodyGroup, mats);
    buildSatriaJetpackHeadAndArms(rig, bodyGroup, mats);
  },
};

export default objectPlugin;
