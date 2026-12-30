import * as THREE from 'three';

const texCache = new Map<string, THREE.CanvasTexture>();

export function makeSeededRand(seedInit: number): () => number {
  let seed = seedInit;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export function getCachedEnvTexture(key: string): THREE.CanvasTexture | undefined {
  return texCache.get(key);
}

export function finalizeTexture(
  key: string,
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  texCache.set(key, tex);
  return tex;
}

export function getBarkTexture(): THREE.CanvasTexture {
  const key = 'bark';
  const cached = getCachedEnvTexture(key);
  if (cached) return cached;
  const w = 128, h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const rand = makeSeededRand(701);
  ctx.fillStyle = '#5c3c24';
  ctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) {
    const x = rand() * w, lw = 2 + rand() * 5;
    ctx.fillStyle = rand() > 0.45 ? `rgba(38,22,12,${0.32 + rand() * 0.35})` : `rgba(128,90,56,${0.22 + rand() * 0.25})`;
    ctx.fillRect(x, 0, lw, h);
    if (rand() > 0.5) {
      ctx.fillStyle = 'rgba(28,16,8,0.45)';
      ctx.fillRect(x + 1, rand() * h, 1.5, 18 + rand() * 48);
    }
  }
  return finalizeTexture(key, c, 2, 2);
}

export function getRoofShingleTexture(baseHex = '#7c2d12', lineHex = '#431407'): THREE.CanvasTexture {
  const key = `shingle:${baseHex}:${lineHex}`;
  const cached = getCachedEnvTexture(key);
  if (cached) return cached;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const rand = makeSeededRand(919);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, s, s);
  const rows = 8, rowH = s / rows, tileW = 32;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH, offset = r % 2 === 0 ? 0 : tileW / 2;
    for (let x = -tileW; x < s + tileW; x += tileW) {
      ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${rand() * 0.08})` : `rgba(0,0,0,${rand() * 0.14})`;
      ctx.fillRect(x + offset + 1, y + 1, tileW - 2, rowH - 2);
      ctx.strokeStyle = lineHex;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + offset, y, tileW, rowH);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, y + rowH - 3, s, 3);
  }
  return finalizeTexture(key, c, 3, 2);
}

export function getWoodPlankTexture(baseHex = '#b91c1c', seamHex = '#450a0a', vertical = false): THREE.CanvasTexture {
  const key = `wood:${baseHex}:${seamHex}:${vertical ? 'v' : 'h'}`;
  const cached = getCachedEnvTexture(key);
  if (cached) return cached;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const rand = makeSeededRand(1231);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, s, s);
  const count = 8, step = s / count;
  for (let i = 0; i < count; i++) {
    const pos = i * step, alpha = 0.04 + rand() * 0.09;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    if (vertical) {
      ctx.fillRect(pos, 0, step, s);
      ctx.fillStyle = seamHex;
      ctx.fillRect(pos, 0, 2, s);
      for (let g = 0; g < 6; g++) {
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.fillRect(pos + 3 + rand() * (step - 5), 0, 1, s);
      }
    } else {
      ctx.fillRect(0, pos, s, step);
      ctx.fillStyle = seamHex;
      ctx.fillRect(0, pos, s, 2);
      for (let g = 0; g < 6; g++) {
        ctx.fillStyle = 'rgba(0,0,0,0.06)';
        ctx.fillRect(0, pos + 3 + rand() * (step - 5), s, 1);
      }
    }
  }
  return finalizeTexture(key, c, 2, 2);
}

export function getHazardChevronTexture(colorA = '#facc15', colorB = '#111827', repeatX = 2): THREE.CanvasTexture {
  const key = `hazard:${colorA}:${colorB}:${repeatX}`;
  const cached = getCachedEnvTexture(key);
  if (cached) return cached;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = colorA;
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = colorB;
  const stripeW = 24;
  for (let i = -s; i < s * 2; i += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(i, s);
    ctx.lineTo(i + stripeW, s);
    ctx.lineTo(i + stripeW + s * 0.75, 0);
    ctx.lineTo(i + s * 0.75, 0);
    ctx.closePath();
    ctx.fill();
  }
  return finalizeTexture(key, c, repeatX, 1);
}

export function getConcreteTexture(baseHex = '#cbd5e1', repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const key = `concrete:${baseHex}:${repeatX}:${repeatY}`;
  const cached = getCachedEnvTexture(key);
  if (cached) return cached;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const rand = makeSeededRand(5501);
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${rand() * 0.1})` : `rgba(30,41,59,${rand() * 0.12})`;
    const sz = 2 + rand() * 5;
    ctx.fillRect(rand() * s, rand() * s, sz, sz);
  }
  ctx.fillStyle = 'rgba(30,41,59,0.14)';
  ctx.fillRect(0, s / 2, s, 2);
  ctx.fillRect(s / 2, 0, 2, s);
  return finalizeTexture(key, c, repeatX, repeatY);
}
