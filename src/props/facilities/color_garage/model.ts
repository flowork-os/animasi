import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { getConcreteTexture, getWoodPlankTexture } from '../../../engine/environmentParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 38,
  id: 'color_garage',
  name: 'Garasi Warna',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#ef4444',
  defaultScale: 1,
  halfExtents: { x: 4.5, y: 3.6, z: 4.2 },
  mass: 2400,
  maxSpeed: 0,
  tags: ['garasi', 'warna', 'sortir', 'edukasi', 'anak', 'garage'],
  description: 'Garasi sortir warna bergaya bengkel modern lengkap dengan bollard kuning, jendela samping, dan lampu neon marqee.',
  build3D({ bodyGroup, paintMat, trimMat, darkSteel, obj }) {
    const color = obj.color || '#ef4444';
    paintMat.map = getWoodPlankTexture('#ffffff', '#e2e8f0', false);
    paintMat.needsUpdate = true;

    const glowMat = mat(color, 0.22, 0.1, {
      emissive: new THREE.Color(color),
      emissiveIntensity: 0.36,
    });
    const concreteMat = mat('#cbd5e1', 0.88, 0.04, { map: getConcreteTexture('#cbd5e1', 2, 1) });
    const glassMat = mat('#bae6fd', 0.12, 0.35, { transparent: true, opacity: 0.55 });

    // Left & right thick garage walls (pass-through wide center opening: 7.4m clear)
    for (const sx of [-4.15, 4.15]) {
      // Concrete plinth curb base
      const plinth = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.42, 7.8), concreteMat), true, true);
      plinth.position.set(sx, 0.21, 0);
      bodyGroup.add(plinth);

      const wall = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.9, 4.75, 7.6), paintMat), true, true);
      wall.position.set(sx, 2.76, 0);
      bodyGroup.add(wall);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.46, 7.7), trimMat);
      stripe.position.set(sx, 1.32, 0);
      bodyGroup.add(stripe);

      // Recessed framed side showroom window
      const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.98, 1.38, 2.65), darkSteel);
      winFrame.position.set(sx, 3.15, 0);
      bodyGroup.add(winFrame);
      const winGlass = new THREE.Mesh(new THREE.BoxGeometry(1.02, 1.18, 2.42), glassMat);
      winGlass.position.set(sx, 3.15, 0);
      bodyGroup.add(winGlass);

      // Corner columns, glowing orb beacons & safety-yellow entry bollards
      for (const sz of [-3.75, 3.75]) {
        const pillar = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 5.2, 14), trimMat));
        pillar.position.set(sx * 0.96, 2.6, sz);
        bodyGroup.add(pillar);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), glowMat);
        beacon.position.set(sx * 0.96, 5.45, sz);
        bodyGroup.add(beacon);

        const bollard = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.95, 10), mat('#facc15', 0.32, 0.12)));
        bollard.position.set(sx * 0.84, 0.48, sz * 1.1);
        bodyGroup.add(bollard);
        const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.14, 10), darkSteel);
        bCap.position.set(sx * 0.84, 0.92, sz * 1.1);
        bodyGroup.add(bCap);
      }
    }

    // Layered architectural fascia roof canopy with dark drip edge
    const roofBase = shadow(new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.65, 8.4), paintMat), true, true);
    roofBase.position.set(0, 5.35, 0);
    bodyGroup.add(roofBase);

    const roofRim = new THREE.Mesh(new THREE.BoxGeometry(9.96, 0.16, 8.56), darkSteel);
    roofRim.position.set(0, 5.68, 0);
    bodyGroup.add(roofRim);

    const roofTop = shadow(new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.64, 7.2), trimMat));
    roofTop.position.set(0, 6.02, 0);
    bodyGroup.add(roofTop);

    // Front & back glowing marquee header strips
    for (const sz of [-4.22, 4.22]) {
      const sign = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.78, 0.24), glowMat);
      sign.position.set(0, 5.35, sz);
      bodyGroup.add(sign);
      const bulb = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.24, 0.28),
        mat('#ffffff', 0.18, 0.05, {
          emissive: new THREE.Color('#fef9c3'),
          emissiveIntensity: 0.78,
        }),
      );
      bulb.position.set(0, 5.35, sz);
      bodyGroup.add(bulb);
    }

    // Glossy colored floor pad with crisp lane guide bars
    const floorPad = new THREE.Mesh(
      new THREE.BoxGeometry(7.5, 0.09, 7.8),
      mat(color, 0.24, 0.08, {
        transparent: true,
        opacity: 0.58,
        emissive: new THREE.Color(color),
        emissiveIntensity: 0.18,
      }),
    );
    floorPad.position.y = 0.045;
    bodyGroup.add(floorPad);

    for (const sz of [-3.3, 0, 3.3]) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.11, 0.28), trimMat);
      bar.position.set(0, 0.06, sz);
      bodyGroup.add(bar);
    }
  },
};

export default objectPlugin;
