import * as THREE from 'three';

function makeSeededRand(seedInit: number): () => number {
  let s = seedInit;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createMagmaCoreTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = makeSeededRand(707);

  const baseGrad = ctx.createRadialGradient(size * 0.5, size * 0.5, 10, size * 0.5, size * 0.5, size * 0.65);
  baseGrad.addColorStop(0.0, '#fff9c4');
  baseGrad.addColorStop(0.35, '#ff9800');
  baseGrad.addColorStop(0.7, '#e63900');
  baseGrad.addColorStop(1.0, '#7c1100');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 42; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = 10 + rand() * 32;
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
    if (i < 16) {
      g.addColorStop(0, 'rgba(255, 252, 205, 0.92)');
      g.addColorStop(0.5, 'rgba(255, 165, 20, 0.55)');
      g.addColorStop(1, 'rgba(255, 70, 0, 0)');
    } else {
      g.addColorStop(0, 'rgba(255, 110, 10, 0.65)');
      g.addColorStop(1, 'rgba(120, 15, 0, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(42, 8, 4, 0.65)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 24; i++) {
    ctx.lineWidth = 2 + rand() * 5.5;
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (rand() - 0.5) * 48;
      y += (rand() - 0.5) * 48;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createFlameShellTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = makeSeededRand(909);

  for (let i = 0; i < 52; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 8 + rand() * 20;
    const ry = 22 + rand() * 48;
    const g = ctx.createRadialGradient(x, y, 2, x, y, ry);
    if (i < 16) {
      g.addColorStop(0.0, 'rgba(255, 250, 210, 0.85)');
      g.addColorStop(0.35, 'rgba(255, 190, 40, 0.6)');
      g.addColorStop(1.0, 'rgba(255, 60, 0, 0.0)');
    } else {
      g.addColorStop(0.0, 'rgba(255, 130, 18, 0.72)');
      g.addColorStop(0.45, 'rgba(225, 42, 6, 0.45)');
      g.addColorStop(1.0, 'rgba(120, 8, 0, 0.0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (rand() - 0.5) * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function buildOrganicFireballGeometry(radius: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      Math.sin(v.x * 5.2 + v.y * 3.7) * 0.1 +
      Math.cos(v.y * 6.1 - v.z * 4.3) * 0.08 +
      Math.sin(v.z * 4.9 + v.x * 5.5) * 0.06;
    v.multiplyScalar(1 + n);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildFlameTailGeometry(radius: number, length: number): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, length, 10, 4, true);
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -length * 0.48);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, -z / Math.max(0.01, length)));
    const flare = Math.sin(t * Math.PI) * (0.18 + 0.12 * Math.sin(Math.atan2(y, x) * 4));
    pos.setXY(i, x * (1 + flare), y * (1 + flare));
  }
  geo.computeVertexNormals();
  return geo;
}

export function buildCrescentGeometry(): THREE.BufferGeometry {
  const segs = 28;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const span = Math.PI * 1.24;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const angle = -span * 0.5 + u * span;
    const taper = Math.pow(Math.sin(u * Math.PI), 0.72);
    const outerR = 1.08;
    const innerR = outerR - 0.62 * taper;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    positions.push(c * innerR, s * innerR, 0);
    positions.push(c * outerR, s * outerR, 0);
    uvs.push(u, 0, u, 1);
    if (i < segs) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
