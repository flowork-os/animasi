import type { ObjectPlugin } from '../../../objects/types.ts';
import { createAdBillboardRig } from '../../../engine/adBillboards3d.ts';
import type { AdBillboardItem } from '../../../sim/adBillboards.ts';

const objectPlugin: ObjectPlugin = {
  order: 60,
  id: 'ad_billboard',
  name: 'Billboard Iklan',
  category: 'bangunan',
  interaction: 'static',
  defaultColor: '#38bdf8',
  defaultScale: 1,
  halfExtents: { x: 5.2, y: 5.5, z: 1.1 },
  mass: 0,
  maxSpeed: 0,
  tags: ['billboard', 'iklan', 'reklame', 'sponsor', 'neon'],
  description: 'Papan reklame sponsor modular dua sisi dengan tiang baja, lampu sorot atas, dan layar emissive.',
  build3D({ obj, bodyGroup }) {
    const item: AdBillboardItem = {
      id: obj.id,
      kind: 'text',
      text: obj.name || 'SPONSOR',
      subtext: 'FLOWORK STUDIO',
      textColor: '#ffffff',
      bgColor: '#0f172a',
      style: 'billboard',
      frameColor: obj.color || '#38bdf8',
      scale: 1,
      copies: 1,
    };
    const adRig = createAdBillboardRig(item, true, false, 'side');
    bodyGroup.add(adRig.group);
  },
};

export default objectPlugin;
