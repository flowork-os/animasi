import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

function addFrostingDrips(parent: THREE.Object3D, radius: number, topY: number, count: number, colorHex: string): void {
  const dripMat = mat(colorHex, 0.28, 0.02);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const len = 0.28 + (i % 3) * 0.16;
    const drip = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, len, 6, 8), dripMat);
    drip.position.set(Math.cos(a) * radius, topY - len * 0.5 - 0.04, Math.sin(a) * radius);
    parent.add(drip);
  }
}

const objectPlugin: ObjectPlugin = {
  order: 40,
  id: 'birthday_cake',
  name: 'Kue Ulang Tahun',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#f472b6',
  defaultScale: 1,
  halfExtents: { x: 2.8, y: 2.6, z: 2.8 },
  mass: 800,
  maxSpeed: 0,
  tags: ['kue', 'ulang tahun', 'pesta', 'birthday', 'cake'],
  description: 'Kue ulang tahun raksasa 3 tingkat dengan lelehan krim frosting, buah ceri, pita emas, dan 5 lilin berkedip.',
  build3D({ bodyGroup, obj }) {
    const color = obj.color || '#f472b6';
    const goldMat = mat('#fbbf24', 0.24, 0.78);
    const creamMat = mat('#fff7ed', 0.34, 0.02);
    const cherryMat = mat('#e11d48', 0.18, 0.08);

    // Ornate scalloped porcelain cake stand plate with gold rim
    const plate = shadow(new THREE.Mesh(new THREE.CylinderGeometry(3.45, 3.65, 0.28, 32), mat('#f8fafc', 0.2, 0.14)), true, true);
    plate.position.y = 0.14;
    bodyGroup.add(plate);
    const plateRim = new THREE.Mesh(new THREE.TorusGeometry(3.44, 0.06, 8, 32), goldMat);
    plateRim.rotation.x = Math.PI / 2;
    plateRim.position.y = 0.27;
    bodyGroup.add(plateRim);

    // Tier 1 (bottom) with scalloped icing drips + golden ribbon
    const t1 = shadow(new THREE.Mesh(new THREE.CylinderGeometry(2.85, 2.95, 1.55, 32), mat(color, 0.44, 0.04)), true, true);
    t1.position.y = 1.05;
    bodyGroup.add(t1);
    const f1 = new THREE.Mesh(new THREE.TorusGeometry(2.84, 0.22, 12, 32), creamMat);
    f1.rotation.x = Math.PI / 2;
    f1.position.y = 1.82;
    bodyGroup.add(f1);
    addFrostingDrips(bodyGroup, 2.86, 1.82, 16, '#fff7ed');
    const rib1 = new THREE.Mesh(new THREE.TorusGeometry(2.94, 0.07, 8, 32), goldMat);
    rib1.rotation.x = Math.PI / 2;
    rib1.position.y = 0.35;
    bodyGroup.add(rib1);

    // Tier 2 (middle)
    const t2 = shadow(new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.15, 1.35, 28), mat('#fef08a', 0.4, 0.04)), true, true);
    t2.position.y = 2.5;
    bodyGroup.add(t2);
    const f2 = new THREE.Mesh(new THREE.TorusGeometry(2.04, 0.18, 12, 28), mat('#ffffff', 0.3, 0.02));
    f2.rotation.x = Math.PI / 2;
    f2.position.y = 3.16;
    bodyGroup.add(f2);
    addFrostingDrips(bodyGroup, 2.06, 3.16, 12, '#ffffff');

    // Tier 3 (top)
    const t3 = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.36, 1.1, 24), mat('#7dd3fc', 0.38, 0.04)), true, true);
    t3.position.y = 3.72;
    bodyGroup.add(t3);
    const f3 = new THREE.Mesh(new THREE.TorusGeometry(1.29, 0.14, 12, 24), mat('#ffffff', 0.26, 0.02));
    f3.rotation.x = Math.PI / 2;
    f3.position.y = 4.26;
    bodyGroup.add(f3);

    // Piped cream rosettes & glossy cherries around tier 1 ledge
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rx = Math.cos(a) * 2.48;
      const rz = Math.sin(a) * 2.48;
      const rosette = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), creamMat);
      rosette.scale.set(1, 0.72, 1);
      rosette.position.set(rx, 1.98, rz);
      bodyGroup.add(rosette);
      const cherry = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), cherryMat);
      cherry.position.set(rx, 2.18, rz);
      bodyGroup.add(cherry);
    }

    // Sugar pearl sprinkles around tier 1 side
    const pearlColors = ['#facc15', '#38bdf8', '#22c55e', '#a855f7', '#fb7185'];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const p = new THREE.Mesh(
        new THREE.SphereGeometry(0.15, 10, 8),
        mat(pearlColors[i % pearlColors.length], 0.2, 0.12),
      );
      p.position.set(Math.cos(a) * 2.91, 0.98 + (i % 2) * 0.22, Math.sin(a) * 2.91);
      bodyGroup.add(p);
    }

    // 5 striped birthday candles with animated flickering flames (cake_flame_0..4)
    const candleColors = ['#ef4444', '#3b82f6', '#22c55e', '#a855f7', '#f59e0b'];
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      const cx = i === 0 ? 0 : Math.cos(ang) * 0.68;
      const cz = i === 0 ? 0 : Math.sin(ang) * 0.68;
      const holder = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.1, 10), goldMat);
      holder.position.set(cx, 4.3, cz);
      bodyGroup.add(holder);

      const candle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, 0.92, 12),
        mat(candleColors[i % candleColors.length], 0.32, 0.05),
      );
      candle.position.set(cx, 4.74, cz);
      bodyGroup.add(candle);

      // Flame pivot group at wick tip so flickering tilts smoothly
      const flamePivot = new THREE.Group();
      flamePivot.name = `cake_flame_${i}`;
      flamePivot.position.set(cx, 5.22, cz);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.11, 0.34, 10),
        mat('#fde047', 0.1, 0, {
          emissive: new THREE.Color('#f97316'),
          emissiveIntensity: 1.5,
        }),
      );
      flame.position.y = 0.16;
      flamePivot.add(flame);
      bodyGroup.add(flamePivot);
    }
  },
};

export default objectPlugin;
