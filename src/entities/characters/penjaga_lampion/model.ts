import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat } from '../../../objects/shared.ts';
import { buildLampionBodyAndRobe, type LampionMats } from './bodyAndRobe.ts';
import { buildLampionHeadAndArms } from './headAndLantern.ts';

const objectPlugin: ObjectPlugin = {
  order: 11,
  id: 'penjaga_lampion',
  name: 'Penjaga Lampion',
  category: 'karakter',
  interaction: 'character',
  defaultColor: '#1e3a5f',
  defaultScale: 1.04,
  halfExtents: { x: 0.62, y: 1.48, z: 0.62 },
  mass: 76,
  maxSpeed: 13.5,
  tags: ['penjaga', 'lampion', 'malam', 'karakter', 'festival', 'kimono', 'bamboo', 'lantern', 'hero'],
  description:
    'Penjelajah malam berjubah indigo & topi bambu anyam dengan lentera kertas bercahaya yang berayun alami dan gerak sendi penuh.',
  build3D({ rig, bodyGroup, paintMat }) {
    const mats: LampionMats = {
      paintMat,
      darkCloth: mat('#111827', 0.82, 0.04),
      warmCream: mat('#fef3c7', 0.72, 0.04),
      skinTone: mat('#f3c8a6', 0.58, 0.02),
      bambooMat: mat('#b45309', 0.64, 0.08),
      hatMat: mat('#d4a373', 0.84, 0.02),
      goldTrim: mat('#f59e0b', 0.28, 0.82, { emissive: new THREE.Color('#d97706'), emissiveIntensity: 0.22 }),
      crimsonSilk: mat('#be123c', 0.68, 0.06),
      lanternPaper: mat('#fde68a', 0.35, 0.02, { emissive: new THREE.Color('#ff9d2e'), emissiveIntensity: 2.35 }),
      lanternCore: mat('#fffbeb', 0.12, 0.0, { emissive: new THREE.Color('#fff7ed'), emissiveIntensity: 3.1 }),
      eyeGlow: mat('#fde047', 0.2, 0.1, { emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 1.5 }),
      bootLeather: mat('#292524', 0.52, 0.14),
    };
    const spine = buildLampionBodyAndRobe(rig, bodyGroup, mats);
    buildLampionHeadAndArms(rig, spine, mats);
  },
};

export default objectPlugin;
