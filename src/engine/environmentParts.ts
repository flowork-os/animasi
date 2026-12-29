import * as THREE from 'three';

const texCache = new Map<string, THREE.CanvasTexture>();

function makeSeededRand(seedInit: number): () => number {
  let seed = seedInit;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

function finalizeTexture(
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

/** Vertical furrowed tree bark texture */
export function getBarkTexture(): THREE.CanvasTexture {
  const key = 'bark';
  const cached = texCache.get(key);
  if (cached) return cached;
  const w = 128;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const rand = makeSeededRand(701);

  ctx.fillStyle = '#5c3c24';
  ctx.fillRect(0, 0, w, h);

  for (let i = 0; i < 60; i++) {
    const x = rand() * w;
    const lw = 2 + rand() * 5;
    const dark = rand() > 0.45;
    ctx.fillStyle = dark ? `rgba(38,22,12,${0.32 + rand() * 0.35})` : `rgba(128,90,56,${0.22 + rand() * 0.25})`;
    ctx.fillRect(x, 0, lw, h);
    // Subtle vertical furrow break
    if (rand() > 0.5) {
      ctx.fillStyle = 'rgba(28,16,8,0.45)';
      ctx.fillRect(x + 1, rand() * h, 1.5, 18 + rand() * 48);
    }
  }
  return finalizeTexture(key, c, 2, 2);
}

/** Staggered terracotta or slate roof shingle texture */
export function getRoofShingleTexture(baseHex = '#7c2d12', lineHex = '#431407'): THREE.CanvasTexture {
  const key = `shingle:${baseHex}:${lineHex}`;
  const cached = texCache.get(key);
  if (cached) return cached;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const rand = makeSeededRand(919);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, s, s);

  const rows = 8;
  const rowH = s / rows;
  const tileW = 32;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const offset = r % 2 === 0 ? 0 : tileW / 2;
    for (let x = -tileW; x < s + tileW; x += tileW) {
      const shade = rand() > 0.5 ? `rgba(255,255,255,${rand() * 0.08})` : `rgba(0,0,0,${rand() * 0.14})`;
      ctx.fillStyle = shade;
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

/** Horizontal or vertical wooden plank siding texture */
export function getWoodPlankTexture(
  baseHex = '#b91c1c',
  seamHex = '#450a0a',
  vertical = false,
): THREE.CanvasTexture {
  const key = `wood:${baseHex}:${seamHex}:${vertical ? 'v' : 'h'}`;
  const cached = texCache.get(key);
  if (cached) return cached;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const rand = makeSeededRand(1231);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, s, s);

  const count = 8;
  const step = s / count;
  for (let i = 0; i < count; i++) {
    const pos = i * step;
    const alpha = 0.04 + rand() * 0.09;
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

/** High-contrast diagonal hazard chevron stripe texture */
export function getHazardChevronTexture(
  colorA = '#facc15',
  colorB = '#111827',
  repeatX = 2,
): THREE.CanvasTexture {
  const key = `hazard:${colorA}:${colorB}:${repeatX}`;
  const cached = texCache.get(key);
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

/** Mottled architectural poured concrete with faint formwork seams */
export function getConcreteTexture(baseHex = '#cbd5e1', repeatX = 1, repeatY = 1): THREE.CanvasTexture {
  const key = `concrete:${baseHex}:${repeatX}:${repeatY}`;
  const cached = texCache.get(key);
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
    const shade = rand() > 0.5 ? `rgba(255,255,255,${rand() * 0.1})` : `rgba(30,41,59,${rand() * 0.12})`;
    ctx.fillStyle = shade;
    const sz = 2 + rand() * 5;
    ctx.fillRect(rand() * s, rand() * s, sz, sz);
  }
  ctx.fillStyle = 'rgba(30,41,59,0.14)';
  ctx.fillRect(0, s / 2, s, 2);
  ctx.fillRect(s / 2, 0, 2, s);
  return finalizeTexture(key, c, repeatX, repeatY);
}

/** Detailed wooden shipping crate face texture with plank grain, cross braces, nails & stencil */
export function getDetailedCrateTexture(): THREE.CanvasTexture {
  const key = 'crate_hd';
  const cached = texCache.get(key);
  if (cached) return cached;
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const rand = makeSeededRand(8813);

  ctx.fillStyle = '#c08749';
  ctx.fillRect(0, 0, s, s);

  // Horizontal planks with wood grain variation
  const planks = 6;
  const ph = s / planks;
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

  // Outer perimeter framing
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

  // Diagonal brace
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

  // Iron nail heads around corners
  ctx.fillStyle = '#262b33';
  const nailPts = [
    [11, 11], [s - 11, 11], [11, s - 11], [s - 11, s - 11],
    [11, s / 2], [s - 11, s / 2], [s / 2, 11], [s / 2, s - 11],
  ];
  for (const [nx, ny] of nailPts) {
    ctx.beginPath();
    ctx.arc(nx, ny, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle dark stencil stamp
  ctx.fillStyle = 'rgba(42,24,10,0.45)';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('▲▲ UP', fw + 14, s - fw - 12);

  return finalizeTexture(key, c, 1, 1);
}

/** Corrugated galvanized metal silo texture */
export function getCorrugatedMetalTexture(baseHex = '#94a3b8'): THREE.CanvasTexture {
  const key = `corrugated:${baseHex}`;
  const cached = texCache.get(key);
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

/** Multi-pane architectural warm interior window texture */
export function getWarmWindowTexture(): THREE.CanvasTexture {
  const key = 'warm_window';
  const cached = texCache.get(key);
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

  // Subtle curtain silhouettes
  ctx.fillStyle = 'rgba(120,53,15,0.22)';
  ctx.fillRect(0, 0, 22, s);
  ctx.fillRect(s - 22, 0, 22, s);

  // Crisp subtle mullion bars
  ctx.fillStyle = 'rgba(30,41,59,0.72)';
  ctx.fillRect(s / 2 - 3, 0, 6, s);
  ctx.fillRect(0, s / 2 - 3, s, 6);
  return finalizeTexture(key, c, 1, 1);
}

/** Extrudes a centered 2D polygon along X with smooth bevels */
export function buildCenteredExtrude(
  points: ReadonlyArray<readonly [number, number]>,
  depth: number,
  bevelThickness = 0.04,
  bevelSize = 0.03,
  bevelSegments = 2,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  points.forEach(([x, y], idx) => {
    if (idx === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  });
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevelThickness > 0 && bevelSize > 0,
    bevelThickness,
    bevelSize,
    bevelSegments,
  });
  geo.translate(0, 0, -depth / 2);
  geo.computeVertexNormals();
  return geo;
}

/** Alternating vertical gore stripe texture for hot air balloon envelopes */
export function getBalloonGoreTexture(primaryHex = '#f43f5e', accentHex = '#fef3c7'): THREE.CanvasTexture {
  const key = `balloon_gore:${primaryHex}:${accentHex}`;
  const cached = texCache.get(key);
  if (cached) return cached;
  const w = 256;
  const h = 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const stripes = 12;
  const sw = w / stripes;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 === 0 ? primaryHex : accentHex;
    ctx.fillRect(i * sw, 0, sw + 1, h);
    // Subtle vertical fabric seam line
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.fillRect(i * sw, 0, 2, h);
  }
  // Decorative golden scalloped belly band
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, h * 0.44, w, h * 0.08);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, h * 0.43, w, 3);
  ctx.fillRect(0, h * 0.52, w, 3);
  return finalizeTexture(key, c, 1, 1);
}

/** Multi-panel glossy playground/beach ball texture */
export function getPlayBallTexture(baseHex = '#ec4899'): THREE.CanvasTexture {
  const key = `playball:${baseHex}`;
  const cached = texCache.get(key);
  if (cached) return cached;
  const w = 256;
  const h = 128;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const panels = 6;
  const pw = w / panels;
  for (let i = 0; i < panels; i++) {
    ctx.fillStyle = i % 2 === 0 ? baseHex : '#f8fafc';
    ctx.fillRect(i * pw, 0, pw + 1, h);
    ctx.fillStyle = 'rgba(15,23,42,0.22)';
    ctx.fillRect(i * pw, 0, 2, h);
  }
  // Subtle rubber equator seam
  ctx.fillStyle = 'rgba(15,23,42,0.18)';
  ctx.fillRect(0, h / 2 - 2, w, 4);
  return finalizeTexture(key, c, 1, 1);
}

/** Checkered racing/gate header texture */
export function getCheckerTexture(rows = 2, cols = 12): THREE.CanvasTexture {
  const key = `checker:${rows}:${cols}`;
  const cached = texCache.get(key);
  if (cached) return cached;
  const w = 256;
  const h = 64;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const cw = w / cols;
  const ch = h / rows;
  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillStyle = (r + col) % 2 === 0 ? '#f8fafc' : '#0f172a';
      ctx.fillRect(col * cw, r * ch, cw + 0.5, ch + 0.5);
    }
  }
  return finalizeTexture(key, c, 1, 1);
}

/** Graduated ruler tick-mark overlay texture for transparent counting tower */
export function getTowerScaleTexture(): THREE.CanvasTexture {
  const key = 'tower_scale';
  const cached = texCache.get(key);
  if (cached) return cached;
  const w = 128;
  const h = 512;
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
    if (isMajor) {
      ctx.fillText(String(n), 56, y);
    }
  }
  return finalizeTexture(key, c, 1, 1);
}

