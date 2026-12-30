import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { buildBillboardFrame } from '../../../engine/neon/billboardFrame.ts';
import {
  createNeonHaloTexture,
  paintNeonDomainCanvas,
} from '../../../engine/neon/canvasPaint.ts';

const objectPlugin: ObjectPlugin = {
  order: 61,
  id: 'branding_sign',
  name: 'Plang Neon Branding',
  category: 'bangunan',
  interaction: 'static',
  defaultColor: '#00f0ff',
  defaultScale: 1,
  halfExtents: { x: 8.4, y: 5.2, z: 0.9 },
  mass: 0,
  maxSpeed: 0,
  tags: ['neon', 'plang', 'branding', 'papan', 'sign'],
  description: 'Plang neon branding dua sisi bercahaya dengan rangka baja, lampu sudut, dan halo emissive.',
  build3D({ obj, bodyGroup }) {
    const color = obj.color || '#00f0ff';
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 288;
    paintNeonDomainCanvas(canvas, obj.name || 'FLOWORK.OS', color, true);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const halo = createNeonHaloTexture();
    const frame = buildBillboardFrame(tex, halo, color);
    frame.group.name = `branding_sign_${obj.id}`;
    bodyGroup.add(frame.group);
  },
};

export default objectPlugin;
