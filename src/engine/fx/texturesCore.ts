import * as THREE from 'three';

function makeSeededRand(seedInit: number): () => number {
  let s = seedInit;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Organic billowing flame texture (additive blending, white-hot core -> amber -> crimson edge) */
export function createFlameTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = makeSeededRand(101);

  ctx.clearRect(0, 0, size, size);

  const baseGrad = ctx.createRadialGradient(size * 0.5, size * 0.62, 4, size * 0.5, size * 0.54, size * 0.46);
  baseGrad.addColorStop(0.0, 'rgba(255, 252, 230, 1.0)');
  baseGrad.addColorStop(0.24, 'rgba(255, 212, 74, 0.95)');
  baseGrad.addColorStop(0.52, 'rgba(255, 108, 20, 0.72)');
  baseGrad.addColorStop(0.78, 'rgba(185, 32, 10, 0.25)');
  baseGrad.addColorStop(1.0, 'rgba(40, 5, 0, 0.0)');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.56, size * 0.34, size * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 12; i++) {
    const lx = size * (0.32 + rand() * 0.36);
    const ly = size * (0.2 + rand() * 0.48);
    const rx = size * (0.07 + rand() * 0.14);
    const ry = size * (0.14 + rand() * 0.22);
    const g = ctx.createRadialGradient(lx, ly + ry * 0.18, 2, lx, ly, ry);
    g.addColorStop(0, i < 4 ? 'rgba(255,244,180,0.65)' : 'rgba(255,120,25,0.45)');
    g.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(lx, ly, rx, ry, (rand() - 0.5) * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft multi-lobe volumetric cloud puff for dark soot smoke, white steam, dust, and snow spray */
export function createSmokeTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = makeSeededRand(202);

  ctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 14; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = rand() * size * 0.22;
    const cx = size * 0.5 + Math.cos(angle) * dist;
    const cy = size * 0.5 + Math.sin(angle) * dist;
    const r = size * (0.18 + rand() * 0.22);
    const g = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    const shade = 215 + Math.floor(rand() * 40);
    g.addColorStop(0.0, `rgba(${shade},${shade},${shade},0.34)`);
    g.addColorStop(0.5, `rgba(${shade - 25},${shade - 25},${shade - 25},0.16)`);
    g.addColorStop(1.0, `rgba(${shade - 45},${shade - 45},${shade - 45},0.0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Bright aerated water foam texture scrolled along pressurized fire-hose jet geometry */
export function createWaterStreamTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = makeSeededRand(303);

  ctx.clearRect(0, 0, w, h);

  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0.0, 'rgba(200,235,255,0.0)');
  vGrad.addColorStop(0.22, 'rgba(220,245,255,0.62)');
  vGrad.addColorStop(0.5, 'rgba(255,255,255,0.92)');
  vGrad.addColorStop(0.78, 'rgba(210,240,255,0.62)');
  vGrad.addColorStop(1.0, 'rgba(200,235,255,0.0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 64; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 18 + rand() * 48;
    const thickness = 1.5 + rand() * 4.5;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.45})`;
    ctx.beginPath();
    ctx.ellipse(x, y, len * 0.5, thickness * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 1.5);
  tex.needsUpdate = true;
  return tex;
}

/** Hot glowing spark / ember streak texture */
export function createSparkTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size * 0.46);
  g.addColorStop(0.0, 'rgba(255,255,240,1.0)');
  g.addColorStop(0.28, 'rgba(255,210,95,0.9)');
  g.addColorStop(0.65, 'rgba(255,110,20,0.35)');
  g.addColorStop(1.0, 'rgba(255,60,0,0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(size / 2, size / 2, size * 0.46, size * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
