import * as THREE from 'three';

function makeSeededRand(seedInit: number): () => number {
  let s = seedInit;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Feathered charcoal explosion scorch soot decal (zero hard circle edges) */
export function createScorchTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = makeSeededRand(404);

  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size * 0.48);
  g.addColorStop(0.0, 'rgba(12,12,14,0.92)');
  g.addColorStop(0.45, 'rgba(20,20,24,0.68)');
  g.addColorStop(0.75, 'rgba(28,26,24,0.28)');
  g.addColorStop(1.0, 'rgba(28,26,24,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  ctx.save();
  ctx.translate(size / 2, size / 2);
  for (let i = 0; i < 18; i++) {
    const a = rand() * Math.PI * 2;
    const len = size * (0.28 + rand() * 0.22);
    ctx.rotate(a);
    const rg = ctx.createLinearGradient(0, 0, len, 0);
    rg.addColorStop(0, 'rgba(15,15,18,0.55)');
    rg.addColorStop(1, 'rgba(15,15,18,0.0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(len, 0);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(-a);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Realistic feathered double-ribbed rubber tire skidmark texture */
export function createSkidTexture(): THREE.CanvasTexture {
  const w = 64;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0.0, 'rgba(18,20,24,0.0)');
  vGrad.addColorStop(0.18, 'rgba(18,20,24,0.62)');
  vGrad.addColorStop(0.82, 'rgba(18,20,24,0.62)');
  vGrad.addColorStop(1.0, 'rgba(18,20,24,0.0)');

  ctx.fillStyle = vGrad;
  ctx.fillRect(10, 0, 14, h);
  ctx.fillRect(40, 0, 14, h);
  ctx.fillRect(27, 8, 10, h - 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Slender diagonal rain streak texture on a square canvas for crisp PointsMaterial storm rain */
export function createRainStreakTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(0.18);

  const g = ctx.createLinearGradient(0, -size * 0.48, 0, size * 0.48);
  g.addColorStop(0.0, 'rgba(205,230,255,0.0)');
  g.addColorStop(0.3, 'rgba(210,235,255,0.48)');
  g.addColorStop(0.86, 'rgba(240,249,255,0.92)');
  g.addColorStop(1.0, 'rgba(240,249,255,0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-1.8, -size * 0.46, 3.6, size * 0.92, 1.8);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft feathered radial blast shockwave ring texture (replaces hard flat RingGeometry) */
export function createShockwaveTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.16, size / 2, size / 2, size * 0.5);
  g.addColorStop(0.0, 'rgba(255,220,160,0.0)');
  g.addColorStop(0.42, 'rgba(255,175,90,0.18)');
  g.addColorStop(0.68, 'rgba(255,225,180,0.78)');
  g.addColorStop(0.82, 'rgba(255,120,40,0.38)');
  g.addColorStop(1.0, 'rgba(255,80,20,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
