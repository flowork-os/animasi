import * as THREE from 'three';

function hash2(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Rich procedural asphalt road texture with mineral grain, subtle tire wear
 * bands, and crisp shoulder lines so vehicle speed reads unmistakably on frame.
 */
export function createAsphaltRoadTexture(isDark: boolean, repeatZ: number): THREE.CanvasTexture {
  const w = 256;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isDark ? '#1c212b' : '#3a414c';
  ctx.fillRect(0, 0, w, h);

  // Subtle darker tire wear tracks
  ctx.fillStyle = isDark ? 'rgba(0,0,0,0.28)' : 'rgba(20,24,32,0.22)';
  ctx.fillRect(46, 0, 34, h);
  ctx.fillRect(176, 0, 34, h);

  // Deterministic mineral speckle aggregate
  for (let i = 0; i < 1600; i++) {
    const px = Math.floor(hash2(i * 3.1) * w);
    const py = Math.floor(hash2(i * 7.3) * h);
    const bright = hash2(i * 11.7) > 0.5;
    ctx.fillStyle = bright
      ? (isDark ? 'rgba(180,195,215,0.12)' : 'rgba(225,232,242,0.18)')
      : 'rgba(10,12,18,0.24)';
    ctx.fillRect(px, py, 2, 2);
  }

  // Crisp left & right shoulder edge lines
  ctx.fillStyle = isDark ? 'rgba(226,232,240,0.62)' : 'rgba(248,250,252,0.78)';
  ctx.fillRect(10, 0, 5, h);
  ctx.fillRect(w - 15, 0, 5, h);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, repeatZ);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Concrete paving slab texture with visible horizontal/vertical joints and
 * alternating tile tonal variation so footsteps never look like sliding on glass.
 */
export function createSidewalkTileTexture(isDark: boolean, repeatX: number, repeatZ: number): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s; c.height = s;
  const ctx = c.getContext('2d')!;
  const cells = 2;
  const step = s / cells;
  for (let gy = 0; gy < cells; gy++) {
    for (let gx = 0; gx < cells; gx++) {
      const alt = (gx + gy) % 2 === 0;
      ctx.fillStyle = isDark
        ? (alt ? '#3d4656' : '#333b49')
        : (alt ? '#838b96' : '#737b86');
      ctx.fillRect(gx * step, gy * step, step, step);
    }
  }
  for (let i = 0; i < 600; i++) {
    const px = Math.floor(hash2(i * 4.7) * s);
    const py = Math.floor(hash2(i * 9.1) * s);
    ctx.fillStyle = hash2(i * 2.3) > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(px, py, 2, 2);
  }
  // Strong recessed slab joints
  ctx.strokeStyle = isDark ? 'rgba(15,18,26,0.72)' : 'rgba(40,46,56,0.58)';
  ctx.lineWidth = 6;
  for (let k = 0; k <= cells; k++) {
    const p = k * step;
    ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(s, p); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, s); ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatZ);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Alternating stone curb block texture scrolling along the road edge. */
export function createCurbBlockTexture(isDark: boolean, repeatZ: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isDark ? '#6c7687' : '#b8c0cc';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = isDark ? '#272e3a' : '#4a5260';
  ctx.fillRect(0, 64, 64, 64);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.fillRect(0, 62, 64, 4);
  ctx.fillRect(0, 124, 64, 4);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, repeatZ);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
