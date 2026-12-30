import * as THREE from 'three';

let cachedCarbonTex: THREE.CanvasTexture | null = null;
let cachedHoneycombTex: THREE.CanvasTexture | null = null;
const plateTexCache = new Map<string, THREE.CanvasTexture>();

export function getCarbonTexture(): THREE.CanvasTexture {
  if (cachedCarbonTex) return cachedCarbonTex;
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#11161d';
    ctx.fillRect(0, 0, size, size);
    const step = 8;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const shift = ((x + y) / step) % 2 === 0;
        ctx.fillStyle = shift ? '#232c37' : '#151b23';
        ctx.fillRect(x, y, step - 1, step - 1);
        ctx.fillStyle = shift ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.22)';
        ctx.fillRect(x, y, step - 1, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedCarbonTex = tex;
  return tex;
}

export function getHoneycombTexture(): THREE.CanvasTexture {
  if (cachedHoneycombTex) return cachedHoneycombTex;
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#090c10';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#2c3440';
    ctx.lineWidth = 2;
    const r = 8;
    const h = Math.sqrt(3) * r;
    for (let row = -1; row < 6; row++) {
      for (let col = -1; col < 6; col++) {
        const cx = col * r * 1.5;
        const cy = row * h + (col % 2 === 0 ? 0 : h / 2);
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI / 3) * k;
          const px = cx + Math.cos(a) * (r - 1);
          const py = cy + Math.sin(a) * (r - 1);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedHoneycombTex = tex;
  return tex;
}

export function getLicensePlateTexture(
  text: string,
  bg = '#f8fafc',
  fg = '#0f172a',
  stripe = '#2563eb',
): THREE.CanvasTexture {
  const key = `${text}|${bg}|${fg}|${stripe}`;
  const cached = plateTexCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = stripe;
    ctx.fillRect(0, 0, 28, 64);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 60);
    ctx.fillStyle = fg;
    ctx.font = '800 32px "Inter", "Arial Black", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 142, 34);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  plateTexCache.set(key, tex);
  return tex;
}

/**
 * Extrudes a 2D side-view silhouette where X = forward (+Z_world = -X_shape) and Y = height.
 * Automatically centers along world X and applies smooth automotive edge bevels.
 */
export function buildProfileExtrude(
  points: ReadonlyArray<readonly [number, number]>,
  totalWidth: number,
  bevelThickness = 0.06,
  bevelSize = 0.05,
  bevelSegments = 3,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const innerDepth = Math.max(0.05, totalWidth - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: bevelThickness > 0 && bevelSize > 0,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments: 8,
  });
  geo.translate(0, 0, -innerDepth / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}
