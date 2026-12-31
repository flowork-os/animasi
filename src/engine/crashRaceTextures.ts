import * as THREE from 'three';
import { createSceneObjectFromCatalog } from '../sim/catalog.ts';
import { buildSceneObjectRig, type ModelRig } from './models.ts';

export function makeHighResAsphaltTexture(lengthM: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const cx = c.getContext('2d');
  if (cx) {
    cx.fillStyle = '#1f2530';
    cx.fillRect(0, 0, 512, 512);
    cx.fillStyle = 'rgba(10, 14, 22, 0.35)';
    for (let lane = 0; lane < 3; lane++) {
      const lx = 54 + lane * 155;
      cx.fillRect(lx, 0, 32, 512);
      cx.fillRect(lx + 58, 0, 32, 512);
    }
    for (let i = 0; i < 2400; i++) {
      const v = 26 + ((i * 37) % 34);
      cx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
      cx.fillRect((i * 97) % 512, (i * 193) % 512, 2, 2);
    }
    cx.fillStyle = '#facc15';
    cx.fillRect(14, 0, 10, 512);
    cx.fillRect(488, 0, 10, 512);
    cx.fillStyle = 'rgba(248, 250, 252, 0.82)';
    for (let lane = 1; lane < 3; lane++) {
      const dx = Math.round(24 + (lane * 464) / 3);
      for (let y = 0; y < 512; y += 96) cx.fillRect(dx - 4, y + 10, 8, 52);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, Math.max(12, Math.round(lengthM / 18)));
  return tex;
}

export function makeCurbTexture(lengthM: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const cx = c.getContext('2d');
  if (cx) {
    cx.fillStyle = '#dc2626';
    cx.fillRect(0, 0, 64, 64);
    cx.fillStyle = '#f8fafc';
    cx.fillRect(0, 64, 64, 64);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, Math.max(20, Math.round(lengthM / 4.5)));
  return tex;
}

export function makeCheckerTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const cx = c.getContext('2d');
  if (cx) {
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 16; x++) {
        cx.fillStyle = (x + y) % 2 === 0 ? '#ffffff' : '#0f172a';
        cx.fillRect(x * 16, y * 16, 16, 16);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Exact 1:1 quadratic wedge matching `sampleCrashTrackElevation`. */
export function buildRampWedgeGeo(width: number, height: number, length: number): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  const segs = 12;
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    shape.lineTo(t * length, t * t * height);
  }
  shape.lineTo(length, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
  geo.translate(0, 0, -width * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export function spawnPluginPropMesh(
  propId: string,
  pos: { x: number; y: number; z: number },
  variantId?: string,
  colorHex?: string,
): ModelRig | null {
  try {
    const obj = createSceneObjectFromCatalog(propId, pos, {
      visible: true,
      ...(variantId ? { variantId, label: variantId, decalText: variantId } : {}),
      ...(colorHex ? { color: colorHex } : {}),
    });
    const rig = buildSceneObjectRig(obj);
    rig.root.scale.setScalar(obj.scale || 1);
    return rig;
  } catch {
    return null;
  }
}
