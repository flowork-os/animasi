import * as THREE from 'three';
import { finalizeTexture, getCachedEnvTexture, makeSeededRand } from './surfacesAndWood.ts';

export function getDetailedCrateTexture(): THREE.CanvasTexture {
  const key = 'crate_hd';
  const cached = getCachedEnvTexture(key);
  if (cached) return cached;
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const rand = makeSeededRand(8813);

  ctx.fillStyle = '#c08749';
  ctx.fillRect(0, 0, s, s);
  const planks = 6, ph = s / planks;
  for (let i = 0; i < planks; i++) {
    const y = i * ph;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,235,205,0.12)' : 'rgba(90,50,15,0.14)';
    ctx.fillRect(0, y, s, ph);
    ctx.fillStyle = '#6f4219';
    ctx.fillRect(0, y, s, 3);
    for (let g = 0; g < 10; g++) {
      ctx.fillStyle = 'rgba(72,40,12,0.12)';
      ctx.fillRect(0, y + 4 + rand() * (ph - 8), s, 1.5);
    }
  }
  const fw = 22;
  ctx.fillStyle = '#9e6830';
  ctx.fillRect(0, 0, s, fw);
  ctx.fillRect(0, s - fw, s, fw);
  ctx.fillRect(0, 0, fw, s);
  ctx.fillRect(s - fw, 0, fw, s);
  ctx.strokeStyle = '#5c3614';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, s - 4, s - 4);
  ctx.strokeRect(fw, fw, s - fw * 2, s - fw * 2);
  ctx.save();
  ctx.strokeStyle = '#a87238';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(fw + 4, s - fw - 4);
  ctx.lineTo(s - fw - 4, fw + 4);
  ctx.stroke();
  ctx.strokeStyle = '#5c3614';
  ctx.lineWidth = 2;
  ctx.strokeRect(fw, fw, s - fw * 2, s - fw * 2);
  ctx.restore();
  ctx.fillStyle = '#262b33';
  for (const [nx, ny] of [[11, 11], [s - 11, 11], [11, s - 11], [s - 11, s - 11], [11, s / 2], [s - 11, s / 2], [s / 2, 11], [s / 2, s - 11]]) {
    ctx.beginPath();
    ctx.arc(nx, ny, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(42,24,10,0.45)';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('▲▲ UP', fw + 14, s - fw - 12);
  return finalizeTexture(key, c, 1, 1);
}

export function getCorrugatedMetalTexture(baseHex = '#94a3b8'): THREE.CanvasTexture {
  const key = `corrugated:${baseHex}`;
  const cached = getCachedEnvTexture(key);
  if (cached) return cached;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, s, s);
  for (let y = 0; y < s; y += 8) {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, y, s, 3);
    ctx.fillStyle = 'rgba(15,23,42,0.2)';
    ctx.fillRect(0, y + 4, s, 2);
  }
  return finalizeTexture(key, c, 2, 3);
}

export function getWarmWindowTexture(): THREE.CanvasTexture {
  const key = 'warm_window';
  const cached = getCachedEnvTexture(key);
  if (cached) return cached;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, s);
  grad.addColorStop(0, '#fef3c7');
  grad.addColorStop(0.55, '#fde68a');
  grad.addColorStop(1, '#d97706');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = 'rgba(120,53,15,0.22)';
  ctx.fillRect(0, 0, 22, s);
  ctx.fillRect(s - 22, 0, 22, s);
  ctx.fillStyle = 'rgba(30,41,59,0.72)';
  ctx.fillRect(s / 2 - 3, 0, 6, s);
  ctx.fillRect(0, s / 2 - 3, s, 6);
  return finalizeTexture(key, c, 1, 1);
}

export function buildCenteredExtrude(
  points: ReadonlyArray<readonly [number, number]>,
  depth: number,
  bevelThickness = 0.04,
  bevelSize = 0.03,
  bevelSegments = 2,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  points.forEach(([x, y], idx) => (idx === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevelThickness > 0 && bevelSize > 0, bevelThickness, bevelSize, bevelSegments });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

export function getBalloonGoreTexture(primaryHex = '#f43f5e', accentHex = '#fef3c7'): THREE.CanvasTexture {
  const key = `balloon_gore:${primaryHex}:${accentHex}`;
  const cached = getCachedEnvTexture(key);
  if (cached) return cached;
  const w = 256, h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const stripes = 12, sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? primaryHex : accentHex;
    ctx.fillRect(i * sw, 0, sw + 1, h);
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(i * sw, 0, 2, h);
  }
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, h * 0.44, w, h * 0.08);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, h * 0.43, w, 3);
  ctx.fillRect(0, h * 0.52, w, 3);
  return finalizeTexture(key, c, 1, 1);
}

export function getPlayBallTexture(baseHex = '#ec4899'): THREE.CanvasTexture {
  const key = `playball:${baseHex}`;
  const cached = getCachedEnvTexture(key);
  if (cached) return cached;
  const w = 256, h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const panels = 6, pw = w / panels;
  for (let i = 0; i < panels; i++) {
    ctx.fillStyle = i % 2 === 0 ? baseHex : '#f8fafc';
    ctx.fillRect(i * pw, 0, pw + 1, h);
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.fillRect(i * pw, 0, 2, h);
  }
  ctx.fillStyle = 'rgba(15,23,42,0.18)';
  ctx.fillRect(0, h / 2 - 2, w, 4);
  return finalizeTexture(key, c, 1, 1);
}

export function getCheckerTexture(rows = 2, cols = 12): THREE.CanvasTexture {
  const key = `checker:${rows}:${cols}`;
  const cached = getCachedEnvTexture(key);
  if (cached) return cached;
  const w = 256, h = 64;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const cw = w / cols, ch = h / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(col * cw, r * ch, cw + 0.5, ch + 0.5);
    }
  }
  return finalizeTexture(key, c, 1, 1);
}

export function getTowerScaleTexture(): THREE.CanvasTexture {
  const key = 'tower_scale';
  const cached = getCachedEnvTexture(key);
  if (cached) return cached;
  const w = 128, h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  for (let n = 1; n <= 20; n++) {
    const y = h - (n / 20) * (h - 24) - 10;
    const isMajor = n % 5 === 0;
    ctx.fillRect(0, y - 1.5, isMajor ? 48 : 26, isMajor ? 4 : 2.5);
    if (isMajor) ctx.fillText(String(n), 56, y);
  }
  return finalizeTexture(key, c, 1, 1);
}
