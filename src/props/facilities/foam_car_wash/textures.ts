import * as THREE from 'three';

export function createWashSignTexture(): THREE.CanvasTexture {
  const w = 512;
  const h = 96;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0c4a6e');
  bg.addColorStop(0.5, '#0369a1');
  bg.addColorStop(1, '#0c4a6e');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 0, w, h * 0.44);

  ctx.fillStyle = '#f0f9ff';
  ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(56, 189, 248, 0.85)';
  ctx.shadowBlur = 12;
  ctx.fillText('CUCI MOBIL  •  CAR WASH', w / 2, h / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createWashFloorGrateTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#090d14';
  for (let y = 20; y < h - 16; y += 26) ctx.fillRect(18, y, w - 36, 10);

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  for (let x = 22; x < w - 18; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, 18);
    ctx.lineTo(x, h - 18);
    ctx.stroke();
  }

  const sheen = ctx.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.5);
  sheen.addColorStop(0.0, 'rgba(186, 230, 253, 0.42)');
  sheen.addColorStop(0.65, 'rgba(56, 189, 248, 0.22)');
  sheen.addColorStop(1.0, 'rgba(15, 23, 42, 0.0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = '#facc15';
  ctx.fillRect(8, 0, 10, h);
  ctx.fillRect(w - 18, 0, 10, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createFoamCurtainTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0.0, 'rgba(248, 252, 255, 0.92)');
  baseGrad.addColorStop(0.32, 'rgba(224, 242, 254, 0.72)');
  baseGrad.addColorStop(0.75, 'rgba(240, 249, 255, 0.45)');
  baseGrad.addColorStop(1.0, 'rgba(248, 252, 255, 0.12)');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  let s = 777;
  const rand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 42; i++) {
    const x = rand() * w;
    const width = 4 + rand() * 14;
    ctx.fillStyle = `rgba(255, 255, 255, ${0.35 + rand() * 0.45})`;
    ctx.fillRect(x, 0, width, h * (0.5 + rand() * 0.5));
  }
  for (let i = 0; i < 160; i++) {
    const bx = rand() * w;
    const by = rand() * h;
    const br = 3 + rand() * 11;
    const g = ctx.createRadialGradient(bx - br * 0.25, by - br * 0.25, 1, bx, by, br);
    g.addColorStop(0.0, 'rgba(255,255,255,0.92)');
    g.addColorStop(0.65, 'rgba(224,242,254,0.55)');
    g.addColorStop(1.0, 'rgba(224,242,254,0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createSprayFanTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);

  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0.0, 'rgba(255, 255, 255, 0.96)');
  vGrad.addColorStop(0.28, 'rgba(224, 247, 255, 0.78)');
  vGrad.addColorStop(0.72, 'rgba(186, 230, 253, 0.44)');
  vGrad.addColorStop(1.0, 'rgba(186, 230, 253, 0.0)');
  ctx.fillStyle = vGrad;
  ctx.beginPath();
  ctx.moveTo(w * 0.44, 0);
  ctx.lineTo(w * 0.56, 0);
  ctx.lineTo(w * 0.98, h);
  ctx.lineTo(w * 0.02, h);
  ctx.closePath();
  ctx.fill();

  let s = 919;
  const rand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 36; i++) {
    const spread = (rand() - 0.5) * 0.9;
    ctx.strokeStyle = `rgba(255, 255, 255, ${0.32 + rand() * 0.5})`;
    ctx.lineWidth = 1.5 + rand() * 2.5;
    ctx.beginPath();
    ctx.moveTo(w * 0.5 + spread * 12, rand() * 14);
    ctx.lineTo(w * 0.5 + spread * (w * 0.95), h * (0.65 + rand() * 0.35));
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createFloorSoapFoamTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  let s = 313;
  const rand = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 95; i++) {
    const x = 18 + rand() * (size - 36);
    const y = 18 + rand() * (size - 36);
    const r = 8 + rand() * 28;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0.0, 'rgba(248, 252, 255, 0.85)');
    g.addColorStop(0.6, 'rgba(224, 242, 254, 0.45)');
    g.addColorStop(1.0, 'rgba(224, 242, 254, 0.0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}
