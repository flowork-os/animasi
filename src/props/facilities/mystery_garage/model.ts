import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import {
  createMarqueeTexture,
  createStopPadTexture,
} from '../../../engine/guessSound/textures.ts';

const objectPlugin: ObjectPlugin = {
  order: 62,
  id: 'mystery_garage',
  name: 'Garasi Misteri Tebak Suara',
  category: 'bangunan',
  interaction: 'decor',
  defaultColor: '#f59e0b',
  defaultScale: 1,
  halfExtents: { x: 4.8, y: 3.8, z: 4.4 },
  mass: 0,
  maxSpeed: 0,
  tags: ['garasi', 'misteri', 'tebak_suara', 'edukasi', 'panggung'],
  description: 'Garasi misteri berlampu neon dengan papan marquee tanda tanya dan bantalan STOP untuk kuis tebak suara.',
  build3D({ obj, bodyGroup, paintMat }) {
    const accent = obj.color || '#f59e0b';
    const wallMat = mat('#1e293b', 0.68, 0.22);
    const trimMat = mat(accent, 0.28, 0.35, {
      emissive: new THREE.Color(accent),
      emissiveIntensity: 0.45,
    });

    const floor = shadow(new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.16, 7.6), wallMat), false, true);
    floor.position.set(0, 0.08, 0);
    bodyGroup.add(floor);

    for (const s of [-1, 1]) {
      const sideWall = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 7.2), paintMat));
      sideWall.position.set(s * 4.08, 2.6, 0);
      bodyGroup.add(sideWall);
    }
    const backWall = shadow(new THREE.Mesh(new THREE.BoxGeometry(8.6, 5.2, 0.45), wallMat));
    backWall.position.set(0, 2.6, -3.4);
    bodyGroup.add(backWall);

    const roof = shadow(new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.55, 8.2), paintMat));
    roof.position.set(0, 5.45, 0.2);
    bodyGroup.add(roof);

    const marqueeTex = createMarqueeTexture('mystery', accent, 1, undefined, 'id');
    const marqueeMat = new THREE.MeshStandardMaterial({
      map: marqueeTex,
      emissiveMap: marqueeTex,
      emissive: new THREE.Color('#ffffff'),
      emissiveIntensity: 0.35,
      roughness: 0.35,
    });
    const marquee = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 2.2), marqueeMat);
    marquee.position.set(0, 6.75, 4.05);
    bodyGroup.add(marquee);

    const fascia = new THREE.Mesh(new THREE.BoxGeometry(8.6, 2.5, 0.3), trimMat);
    fascia.position.set(0, 6.75, 3.85);
    bodyGroup.add(fascia);

    const stopTex = createStopPadTexture();
    const stopPad = new THREE.Mesh(
      new THREE.PlaneGeometry(5.2, 5.2),
      new THREE.MeshStandardMaterial({ map: stopTex, roughness: 0.72 }),
    );
    stopPad.rotation.x = -Math.PI / 2;
    stopPad.position.set(0, 0.17, 5.2);
    bodyGroup.add(stopPad);
  },
};

export default objectPlugin;
