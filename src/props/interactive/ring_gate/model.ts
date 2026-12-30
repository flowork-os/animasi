import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { getCheckerTexture } from '../../../engine/environmentParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 35,
  id: 'ring_gate',
  name: 'Ring Udara',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#facc15',
  defaultScale: 1,
  halfExtents: { x: 3.8, y: 3.8, z: 0.6 },
  mass: 500,
  maxSpeed: 0,
  tags: ['ring', 'pesawat', 'gate', 'balap'],
  description: 'Gerbang cincin balap udara berbingkai aero dengan 12 lampu LED berkejaran dan cincin dalam berputar.',
  build3D({ bodyGroup, paintMat, darkSteel }) {
    const centerY = 3.94;
    const checkerMat = mat('#ffffff', 0.42, 0.1, { map: getCheckerTexture(2, 12) });

    // Primary aerodynamic outer torus frame
    const ring = shadow(new THREE.Mesh(new THREE.TorusGeometry(3.65, 0.34, 16, 40), paintMat), true, true);
    ring.position.y = centerY;
    bodyGroup.add(ring);

    // Sleek dark metallic collar fins at cardinal points
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const fin = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.86), darkSteel));
      fin.position.set(Math.cos(a) * 3.82, centerY + Math.sin(a) * 3.82, 0);
      fin.rotation.z = a;
      bodyGroup.add(fin);
    }

    // Subtle checkered racing chevron arc at bottom anchor collar
    const badge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.38, 0.52), checkerMat);
    badge.position.set(0, 0.34, 0);
    bodyGroup.add(badge);

    // Slow-spinning inner halo ring with directional ticks
    const spinner = new THREE.Group();
    spinner.name = 'ring_spinner';
    spinner.position.y = centerY;
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(3.22, 0.085, 10, 36),
      mat('#fef08a', 0.2, 0.15, { emissive: new THREE.Color('#facc15'), emissiveIntensity: 0.7 }),
    );
    spinner.add(innerRing);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const chevron = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.42, 0.14),
        mat('#f8fafc', 0.2, 0.2, { emissive: new THREE.Color('#facc15'), emissiveIntensity: 0.9 }),
      );
      chevron.position.set(Math.cos(a) * 3.12, Math.sin(a) * 3.12, 0);
      chevron.rotation.z = a + Math.PI / 2;
      spinner.add(chevron);
    }
    bodyGroup.add(spinner);

    // 12 chasing LED beacon pods around the ring perimeter
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 10, 8),
        mat('#fffbeb', 0.15, 0.1, { emissive: new THREE.Color('#fde047'), emissiveIntensity: 0.9 }),
      );
      led.name = `ring_led_${i}`;
      led.position.set(Math.cos(a) * 3.65, centerY + Math.sin(a) * 3.65, 0.34);
      bodyGroup.add(led);
      const ledBack = led.clone();
      ledBack.position.z = -0.34;
      ledBack.name = `ring_led_back_${i}`;
      bodyGroup.add(ledBack);
    }
  },
};

export default objectPlugin;
