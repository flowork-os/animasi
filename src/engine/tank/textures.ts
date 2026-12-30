import * as THREE from 'three';
import { mat } from '../../objects/shared.ts';

let cachedArmorBump: THREE.CanvasTexture | null = null;
let cachedArmorRough: THREE.CanvasTexture | null = null;
let cachedTrackTex: THREE.CanvasTexture | null = null;
let cachedTrackBump: THREE.CanvasTexture | null = null;
let cachedGrilleTex: THREE.CanvasTexture | null = null;

export function getTankArmorBumpTexture(): THREE.CanvasTexture {
  if (cachedArmorBump) return cachedArmorBump;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 4200; i++) {
      const x = Math.floor(rand() * size);
      const y = Math.floor(rand() * size);
      const v = 112 + Math.floor(rand() * 34);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, size - 8, size - 8);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.5);
    ctx.lineTo(size, size * 0.5);
    ctx.moveTo(size * 0.5, 0);
    ctx.lineTo(size * 0.5, size);
    ctx.stroke();
    ctx.strokeStyle = '#a1a1aa';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(7, 7, size - 14, size - 14);
    const drawRivets = (x0: number, y0: number, x1: number, y1: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0.5 : i / (count - 1);
        const rx = x0 + (x1 - x0) * t;
        const ry = y0 + (y1 - y0) * t;
        ctx.fillStyle = '#d4d4d8';
        ctx.beginPath();
        ctx.arc(rx, ry, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#52525b';
        ctx.beginPath();
        ctx.arc(rx + 0.8, ry + 0.8, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    drawRivets(16, 14, size - 16, 14, 7);
    drawRivets(16, size - 14, size - 16, size - 14, 7);
    drawRivets(14, 16, 14, size - 16, 7);
    drawRivets(size - 14, 16, size - 14, size - 16, 7);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedArmorBump = tex;
  return tex;
}

export function getTankArmorRoughnessTexture(): THREE.CanvasTexture {
  if (cachedArmorRough) return cachedArmorRough;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#b4b4b4';
    ctx.fillRect(0, 0, size, size);
    let seed = 4207;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 90; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 8 + rand() * 24;
      const v = rand() > 0.45 ? 148 : 210;
      ctx.fillStyle = `rgba(${v},${v},${v},0.18)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(105,105,105,0.45)';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, size - 8, size - 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedArmorRough = tex;
  return tex;
}

export function getTankTrackTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  if (cachedTrackTex && cachedTrackBump) return { map: cachedTrackTex, bumpMap: cachedTrackBump };
  const w = 128;
  const h = 128;
  const cMap = document.createElement('canvas');
  cMap.width = w;
  cMap.height = h;
  const ctxM = cMap.getContext('2d');
  const cBump = document.createElement('canvas');
  cBump.width = w;
  cBump.height = h;
  const ctxB = cBump.getContext('2d');
  if (ctxM && ctxB) {
    ctxM.fillStyle = '#1f2328';
    ctxM.fillRect(0, 0, w, h);
    ctxB.fillStyle = '#404040';
    ctxB.fillRect(0, 0, w, h);
    const rows = 4;
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      ctxM.fillStyle = '#33383f';
      ctxM.fillRect(4, y + 3, w - 8, rowH - 6);
      ctxB.fillStyle = '#b0b0b0';
      ctxB.fillRect(4, y + 3, w - 8, rowH - 6);
      ctxM.fillStyle = '#111418';
      ctxM.fillRect(10, y + 7, w * 0.36, rowH - 14);
      ctxM.fillRect(w * 0.54, y + 7, w * 0.36, rowH - 14);
      ctxB.fillStyle = '#f2f2f2';
      ctxB.fillRect(10, y + 7, w * 0.36, rowH - 14);
      ctxB.fillRect(w * 0.54, y + 7, w * 0.36, rowH - 14);
      ctxM.fillStyle = '#525862';
      ctxM.fillRect(0, y + rowH - 3, w, 3);
      ctxB.fillStyle = '#202020';
      ctxB.fillRect(0, y + rowH - 3, w, 3);
    }
  }
  const map = new THREE.CanvasTexture(cMap);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 8);
  map.colorSpace = THREE.SRGBColorSpace;
  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 8);
  cachedTrackTex = map;
  cachedTrackBump = bumpMap;
  return { map, bumpMap };
}

export function getTankGrilleTexture(): THREE.CanvasTexture {
  if (cachedGrilleTex) return cachedGrilleTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f1318';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 10) {
      ctx.fillStyle = '#2c343f';
      ctx.fillRect(4, y + 2, size - 8, 4);
      ctx.fillStyle = '#475569';
      ctx.fillRect(4, y + 2, size - 8, 1);
    }
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, size - 6, size - 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedGrilleTex = tex;
  return tex;
}

export function applyTankArmorFinish(paintMat: THREE.MeshStandardMaterial): void {
  paintMat.bumpMap = getTankArmorBumpTexture();
  paintMat.bumpScale = 0.032;
  paintMat.roughnessMap = getTankArmorRoughnessTexture();
  paintMat.roughness = 0.72;
  paintMat.metalness = 0.26;
  paintMat.needsUpdate = true;
}

export interface TankMaterialPalette {
  armorDark: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  gunMetal: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  trackBelt: THREE.MeshStandardMaterial;
  grille: THREE.MeshStandardMaterial;
  opticGlass: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  muzzleGlow: THREE.MeshStandardMaterial;
}

export function createTankPalette(darkHex: string, glowHex = '#f97316'): TankMaterialPalette {
  const { map: trackMap, bumpMap: trackBump } = getTankTrackTexture();
  const armorDark = mat(darkHex, 0.72, 0.28);
  armorDark.bumpMap = getTankArmorBumpTexture();
  armorDark.bumpScale = 0.025;
  const trackBelt = new THREE.MeshStandardMaterial({
    color: '#787f8a', map: trackMap, bumpMap: trackBump, bumpScale: 0.06, roughness: 0.9, metalness: 0.24,
  });
  const grille = new THREE.MeshStandardMaterial({
    color: '#94a3b8', map: getTankGrilleTexture(), bumpMap: getTankGrilleTexture(), bumpScale: 0.04, roughness: 0.65, metalness: 0.55,
  });
  const opticGlass = new THREE.MeshStandardMaterial({
    color: '#0e7490', emissive: '#0891b2', emissiveIntensity: 0.35, roughness: 0.08, metalness: 0.9,
  });
  const muzzleGlow = new THREE.MeshStandardMaterial({
    color: '#334155', emissive: glowHex, emissiveIntensity: 0.16, roughness: 0.36, metalness: 0.72,
  });
  return {
    armorDark, steel: mat('#475569', 0.42, 0.76), gunMetal: mat('#2b3440', 0.36, 0.82),
    rubber: mat('#14171c', 0.92, 0.08), trackBelt, grille, opticGlass,
    bronze: mat('#6b5b47', 0.55, 0.52), muzzleGlow,
  };
}
