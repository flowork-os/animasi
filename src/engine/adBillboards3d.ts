import * as THREE from 'three';
import {
  AD_STYLE_DIMS,
  computeMediaContainScale,
  computeMediaCoverUv,
  computeOverheadArchMetrics,
  computeShortsGateMetrics,
  getAdBillboardCollider,
  type AdBillboardCollider,
  type AdBillboardItem,
} from '../sim/adBillboards.ts';
import {
  SHORTS_ROAD_DECAL_D_M,
  SHORTS_ROAD_DECAL_W_M,
  type AdPlacementKind,
} from '../sim/adPlatform.ts';
import { resolveAdMediaUrl } from './adMediaStore.ts';

export interface AdBillboardRig {
  group: THREE.Group;
  item: AdBillboardItem;
  collider: AdBillboardCollider;
  dispose: () => void;
  setLitBoost: (nightFactor: number) => void;
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['PROMO'];
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(cand).width <= maxWidth) {
      cur = cand;
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

function paintTextAdCanvas(canvas: HTMLCanvasElement, item: AdBillboardItem): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const isPortrait = h > w;

  // Rich brand background gradient
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, item.bgColor);
  grad.addColorStop(1, '#020617');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle corner accent glow
  const glow = ctx.createRadialGradient(w * 0.85, h * 0.15, 10, w * 0.85, h * 0.15, Math.max(w, h) * 0.65);
  glow.addColorStop(0, `${item.frameColor}55`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  // Top & bottom brand trim stripes
  const stripeH = Math.max(10, Math.round(h * 0.032));
  ctx.fillStyle = item.frameColor;
  ctx.fillRect(0, 0, w, stripeH);
  ctx.fillRect(0, h - stripeH, w, stripeH);

  // Inner border
  ctx.strokeStyle = `${item.frameColor}66`;
  ctx.lineWidth = Math.max(4, Math.round(Math.min(w, h) * 0.012));
  ctx.strokeRect(24, 24, w - 48, h - 48);

  const headline = (item.text || 'PROMO BISNIS').trim().toUpperCase();
  const sub = (item.subtext || '').trim();
  const maxTextW = w - (isPortrait ? 76 : 120);

  let fontSize = isPortrait ? 68 : 96;
  let lines: string[] = [];
  while (fontSize >= 32) {
    ctx.font = `900 ${fontSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    lines = wrapLines(ctx, headline, maxTextW, isPortrait ? 4 : 2);
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (widest <= maxTextW) break;
    fontSize -= 6;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lineH = fontSize * 1.14;
  const subOffset = sub ? (isPortrait ? 52 : 56) : 0;
  const startY = h / 2 - ((lines.length - 1) * lineH) / 2 - subOffset * 0.45;

  // Crisp shadow + headline
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = item.textColor;
  lines.forEach((line, idx) => {
    ctx.fillText(line, w / 2, startY + idx * lineH);
  });

  if (sub) {
    ctx.shadowBlur = 8;
    let subSize = isPortrait ? 30 : 38;
    let subLines: string[] = [];
    const maxSubLines = isPortrait ? 4 : 2;
    while (subSize >= 20) {
      ctx.font = `700 ${subSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      subLines = wrapLines(ctx, sub.slice(0, 96), maxTextW, maxSubLines);
      const widest = Math.max(...subLines.map((l) => ctx.measureText(l).width));
      if (widest <= maxTextW) break;
      subSize -= 2;
    }
    ctx.fillStyle = item.frameColor;
    const subLineH = subSize * 1.24;
    const rawSubStart = startY + (lines.length - 1) * lineH + lineH * 0.78;
    const maxBottom = h - 54 - (subLines.length - 1) * subLineH;
    const subStartY = Math.min(maxBottom, rawSubStart);
    subLines.forEach((sLine, idx) => {
      ctx.fillText(sLine, w / 2, subStartY + idx * subLineH);
    });
  }
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
}

function paintPlaceholderCanvas(canvas: HTMLCanvasElement, item: AdBillboardItem, label: string): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  ctx.fillStyle = item.bgColor;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = item.frameColor;
  ctx.lineWidth = 10;
  ctx.strokeRect(18, 18, w - 36, h - 36);
  ctx.fillStyle = '#e2e8f0';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 46px system-ui, sans-serif';
  ctx.fillText(label, w / 2, h / 2 - 22);
  ctx.fillStyle = item.frameColor;
  ctx.font = '600 28px system-ui, sans-serif';
  ctx.fillText((item.mediaName || item.text || '').slice(0, 32), w / 2, h / 2 + 34);
}

function drawFittedImage(
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  bg: string,
  fitMode: 'cover' | 'contain',
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const cw = canvas.width;
  const ch = canvas.height;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cw, ch);
  const iw = img.naturalWidth || cw;
  const ih = img.naturalHeight || ch;
  const cAspect = cw / ch;
  const iAspect = iw / ih;
  let dw = cw;
  let dh = ch;
  let dx = 0;
  let dy = 0;
  if (fitMode === 'cover') {
    if (iAspect > cAspect) {
      dh = ch;
      dw = dh * iAspect;
      dx = (cw - dw) / 2;
    } else {
      dw = cw;
      dh = dw / iAspect;
      dy = (ch - dh) / 2;
    }
  } else {
    if (iAspect > cAspect) {
      dw = cw;
      dh = dw / iAspect;
      dy = (ch - dh) / 2;
    } else {
      dh = ch;
      dw = dh * iAspect;
      dx = (cw - dw) / 2;
    }
  }
  ctx.drawImage(img, dx, dy, dw, dh);
}

// Ref-counted shared caches so multiple billboards displaying the same ad share
// ONE CanvasTexture / VideoTexture / Material set instead of duplicating GPU buffers & decoders.
interface SharedScreenEntry {
  key: string;
  refs: number;
  tex: THREE.Texture;
  mat: THREE.MeshStandardMaterial;
  canvas: HTMLCanvasElement;
  videoEl: HTMLVideoElement | null;
  scaleX: number;
  scaleY: number;
  listeners: Set<(sx: number, sy: number) => void>;
  disposed: boolean;
}

let sharedSteelMat: THREE.MeshStandardMaterial | null = null;
let sharedSteelRefs = 0;
let sharedFootingMat: THREE.MeshStandardMaterial | null = null;
let sharedFootingRefs = 0;
const sharedTrimMats = new Map<string, { mat: THREE.MeshStandardMaterial; refs: number }>();
const sharedBackMats = new Map<string, { mat: THREE.MeshStandardMaterial; refs: number }>();
const sharedScreens = new Map<string, SharedScreenEntry>();

function acquireSteelMat(): THREE.MeshStandardMaterial {
  if (!sharedSteelMat) {
    sharedSteelMat = new THREE.MeshStandardMaterial({
      color: '#1e293b',
      roughness: 0.45,
      metalness: 0.72,
    });
  }
  sharedSteelRefs += 1;
  return sharedSteelMat;
}

function releaseSteelMat(): void {
  sharedSteelRefs -= 1;
  if (sharedSteelRefs <= 0 && sharedSteelMat) {
    sharedSteelMat.dispose();
    sharedSteelMat = null;
    sharedSteelRefs = 0;
  }
}

function acquireFootingMat(): THREE.MeshStandardMaterial {
  if (!sharedFootingMat) {
    sharedFootingMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.85,
      metalness: 0.1,
    });
  }
  sharedFootingRefs += 1;
  return sharedFootingMat;
}

function releaseFootingMat(): void {
  sharedFootingRefs -= 1;
  if (sharedFootingRefs <= 0 && sharedFootingMat) {
    sharedFootingMat.dispose();
    sharedFootingMat = null;
    sharedFootingRefs = 0;
  }
}

function acquireTrimMat(frameColor: string): THREE.MeshStandardMaterial {
  const key = frameColor.toLowerCase();
  const existing = sharedTrimMats.get(key);
  if (existing) {
    existing.refs += 1;
    return existing.mat;
  }
  const mat = new THREE.MeshStandardMaterial({
    color: frameColor,
    emissive: new THREE.Color(frameColor),
    emissiveIntensity: 0.85,
    roughness: 0.28,
    metalness: 0.35,
  });
  sharedTrimMats.set(key, { mat, refs: 1 });
  return mat;
}

function releaseTrimMat(frameColor: string): void {
  const key = frameColor.toLowerCase();
  const existing = sharedTrimMats.get(key);
  if (!existing) return;
  existing.refs -= 1;
  if (existing.refs <= 0) {
    existing.mat.dispose();
    sharedTrimMats.delete(key);
  }
}

function acquireBackMat(bgColor: string): THREE.MeshStandardMaterial {
  const key = bgColor.toLowerCase();
  const existing = sharedBackMats.get(key);
  if (existing) {
    existing.refs += 1;
    return existing.mat;
  }
  const mat = new THREE.MeshStandardMaterial({
    color: bgColor,
    roughness: 0.75,
    metalness: 0.05,
  });
  sharedBackMats.set(key, { mat, refs: 1 });
  return mat;
}

function releaseBackMat(bgColor: string): void {
  const key = bgColor.toLowerCase();
  const existing = sharedBackMats.get(key);
  if (!existing) return;
  existing.refs -= 1;
  if (existing.refs <= 0) {
    existing.mat.dispose();
    sharedBackMats.delete(key);
  }
}

function getScreenCacheKey(item: AdBillboardItem): string {
  const fit = item.fitMode === 'contain' ? 'contain' : 'cover';
  return `${item.id}|${item.kind}|${item.style}|${fit}|${item.text}|${item.subtext}|${item.textColor}|${item.bgColor}|${item.frameColor}|${item.mediaId ?? ''}|${item.mediaName ?? ''}`;
}

function acquireSharedScreen(item: AdBillboardItem): SharedScreenEntry {
  const key = getScreenCacheKey(item);
  const existing = sharedScreens.get(key);
  if (existing && !existing.disposed) {
    existing.refs += 1;
    return existing;
  }

  const d = AD_STYLE_DIMS[item.style] ?? AD_STYLE_DIMS.billboard;
  const isPortrait = item.style === 'totem';
  const canvas = document.createElement('canvas');
  canvas.width = isPortrait ? 384 : 768;
  canvas.height = isPortrait ? 576 : 384;
  if (item.kind === 'text') {
    paintTextAdCanvas(canvas, item);
  } else {
    paintPlaceholderCanvas(canvas, item, item.kind === 'video' ? 'VIDEO IKLAN' : 'GAMBAR IKLAN');
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;

  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    emissiveMap: tex,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.42,
    roughness: 0.28,
    metalness: 0.04,
  });

  const entry: SharedScreenEntry = {
    key,
    refs: 1,
    tex,
    mat,
    canvas,
    videoEl: null,
    scaleX: 1,
    scaleY: 1,
    listeners: new Set(),
    disposed: false,
  };
  sharedScreens.set(key, entry);

  const fitMode = item.fitMode === 'contain' ? 'contain' : 'cover';
  if (item.kind === 'image' && item.mediaId) {
    resolveAdMediaUrl(item.mediaId).then((url) => {
      if (entry.disposed || !url) return;
      const img = new Image();
      img.onload = () => {
        if (entry.disposed) return;
        drawFittedImage(entry.canvas, img, item.bgColor, fitMode);
        entry.tex.needsUpdate = true;
      };
      img.src = url;
    });
  } else if (item.kind === 'video' && item.mediaId) {
    resolveAdMediaUrl(item.mediaId).then((url) => {
      if (entry.disposed || !url) return;
      const v = document.createElement('video');
      v.src = url;
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.autoplay = true;
      v.crossOrigin = 'anonymous';
      v.setAttribute('playsinline', '');
      const vTex = new THREE.VideoTexture(v);
      vTex.colorSpace = THREE.SRGBColorSpace;
      vTex.minFilter = THREE.LinearFilter;
      vTex.magFilter = THREE.LinearFilter;

      const applyVideoFit = () => {
        if (entry.disposed || !v.videoWidth || !v.videoHeight) return;
        if (fitMode === 'contain') {
          const { sx, sy } = computeMediaContainScale(v.videoWidth, v.videoHeight, d.boardW, d.boardH);
          entry.scaleX = sx;
          entry.scaleY = sy;
          vTex.repeat.set(1, 1);
          vTex.offset.set(0, 0);
        } else {
          entry.scaleX = 1;
          entry.scaleY = 1;
          const uv = computeMediaCoverUv(v.videoWidth, v.videoHeight, d.boardW, d.boardH);
          vTex.repeat.set(uv.repeatX, uv.repeatY);
          vTex.offset.set(uv.offsetX, uv.offsetY);
        }
        entry.listeners.forEach((cb) => cb(entry.scaleX, entry.scaleY));
      };
      v.addEventListener('loadedmetadata', applyVideoFit);
      v.play().catch(() => {
        // Autoplay might wait for first gesture; still displays first frame once decoded
      });
      if (entry.disposed) {
        v.removeEventListener('loadedmetadata', applyVideoFit);
        v.pause();
        v.src = '';
        vTex.dispose();
        return;
      }
      const old = entry.tex;
      entry.tex = vTex;
      entry.mat.map = vTex;
      entry.mat.emissiveMap = vTex;
      entry.mat.needsUpdate = true;
      old.dispose();
      entry.videoEl = v;
      if (v.readyState >= 1) applyVideoFit();
    });
  }

  return entry;
}

function releaseSharedScreen(entry: SharedScreenEntry): void {
  entry.refs -= 1;
  if (entry.refs <= 0 && !entry.disposed) {
    entry.disposed = true;
    sharedScreens.delete(entry.key);
    if (entry.videoEl) {
      entry.videoEl.pause();
      entry.videoEl.src = '';
      entry.videoEl.load();
      entry.videoEl = null;
    }
    entry.tex.dispose();
    entry.mat.dispose();
    entry.listeners.clear();
  }
}

export function createAdBillboardRig(
  item: AdBillboardItem,
  doubleSided = true,
  overhead = false,
  placementKind: AdPlacementKind = 'side',
  decalW = SHORTS_ROAD_DECAL_W_M,
  decalD = SHORTS_ROAD_DECAL_D_M,
): AdBillboardRig {
  // 1) FLAT PAINTED ROAD / FLOOR DECAL (9:16 Shorts corridor — zero collision, reads upright in chase cam!)
  if (placementKind === 'road_decal') {
    const group = new THREE.Group();
    group.name = `ad_road_decal_${item.id}`;
    group.rotation.order = 'YXZ';

    const trimMat = acquireTrimMat(item.frameColor);
    const backPlateMat = acquireBackMat(item.bgColor);
    const sharedScreen = acquireSharedScreen(item);

    const disposedGeos: THREE.BufferGeometry[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposedGeos.push(g);
      return g;
    };

    const padGeo = trackGeo(new THREE.PlaneGeometry(decalW + 0.52, decalD + 0.52));
    padGeo.rotateX(-Math.PI / 2);
    const padMat = trimMat.clone();
    padMat.polygonOffset = true;
    padMat.polygonOffsetFactor = -1;
    padMat.polygonOffsetUnits = -1;
    const padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.position.y = 0.05;
    group.add(padMesh);

    const backGeo = trackGeo(new THREE.PlaneGeometry(decalW + 0.16, decalD + 0.16));
    backGeo.rotateX(-Math.PI / 2);
    const bgMat = backPlateMat.clone();
    bgMat.polygonOffset = true;
    bgMat.polygonOffsetFactor = -2;
    bgMat.polygonOffsetUnits = -2;
    const bgMesh = new THREE.Mesh(backGeo, bgMat);
    bgMesh.position.y = 0.065;
    group.add(bgMesh);

    const faceGeo = trackGeo(new THREE.PlaneGeometry(decalW, decalD));
    faceGeo.rotateX(-Math.PI / 2);
    const faceMesh = new THREE.Mesh(faceGeo, sharedScreen.mat);
    faceMesh.position.y = 0.085;
    faceMesh.renderOrder = 2;
    faceMesh.scale.set(sharedScreen.scaleX, 1, sharedScreen.scaleY);
    group.add(faceMesh);

    const onScaleUpdate = (sx: number, sy: number) => {
      faceMesh.scale.set(sx, 1, sy);
    };
    sharedScreen.listeners.add(onScaleUpdate);

    const setLitBoost = (nightFactor: number) => {
      const nf = Math.max(0, Math.min(1, nightFactor));
      sharedScreen.mat.emissiveIntensity = 0.36 + nf * 0.55;
      padMat.emissiveIntensity = 0.55 + nf * 0.95;
    };

    const collider: AdBillboardCollider = {
      halfW: decalW * 0.5,
      halfD: decalD * 0.5,
      boardCenterY: 0.085,
      boardW: decalW,
      boardH: decalD,
      maxY: 0.15,
      thickness: 0.05,
    };

    let disposed = false;
    const dispose = () => {
      if (disposed) return;
      disposed = true;
      sharedScreen.listeners.delete(onScaleUpdate);
      releaseSharedScreen(sharedScreen);
      releaseTrimMat(item.frameColor);
      releaseBackMat(item.bgColor);
      padMat.dispose();
      bgMat.dispose();
      for (const g of disposedGeos) g.dispose();
    };

    return { group, item, collider, dispose, setLitBoost };
  }

  // 2) PASS-THROUGH 9:16 SHORTS OVERHEAD GATE (user's core idea — drive cleanly through the middle!)
  if (placementKind === 'shorts_gate') {
    const gm = computeShortsGateMetrics(item);
    const group = new THREE.Group();
    group.name = `ad_shorts_gate_${item.id}`;
    group.rotation.order = 'YXZ';

    const steelMat = acquireSteelMat();
    const footingMat = acquireFootingMat();
    const trimMat = acquireTrimMat(item.frameColor);
    const backPlateMat = acquireBackMat(item.bgColor);
    const sharedScreen = acquireSharedScreen(item);

    const disposedGeos: THREE.BufferGeometry[] = [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposedGeos.push(g);
      return g;
    };

    const poleH = gm.elevY + gm.boardH + 0.55;
    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.32, poleH, 10));
    const footGeo = trackGeo(new THREE.BoxGeometry(1.05, 0.36, 1.05));
    const stripeGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.18, 0.62));
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(poleGeo, steelMat);
      pole.position.set(side * gm.poleHalfSpan, poleH * 0.5, 0);
      pole.receiveShadow = true;
      group.add(pole);

      const foot = new THREE.Mesh(footGeo, footingMat);
      foot.position.set(side * gm.poleHalfSpan, 0.18, 0);
      group.add(foot);

      // Glowing vertical accent collars help frame the drive-through corridor in 9:16 Shorts!
      for (const sy of [1.4, 2.8, 4.1]) {
        const stripe = new THREE.Mesh(stripeGeo, trimMat);
        stripe.position.set(side * gm.poleHalfSpan, sy, 0);
        group.add(stripe);
      }
    }

    const boardCenterY = gm.elevY + gm.boardH * 0.5;
    const depth = 0.62;
    const spanW = gm.poleHalfSpan * 2 + 0.66;

    // Crossbar & steel frame
    const beam = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spanW, 0.28, 0.92)),
      steelMat,
    );
    beam.position.set(0, gm.elevY - 0.14, 0);
    group.add(beam);

    const cabinet = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(gm.boardW + 0.48, gm.boardH + 0.48, depth)),
      steelMat,
    );
    cabinet.position.set(0, boardCenterY, 0);
    group.add(cabinet);

    const trimGeo = trackGeo(new THREE.BoxGeometry(gm.boardW + 0.66, 0.22, depth + 0.1));
    const topTrim = new THREE.Mesh(trimGeo, trimMat);
    topTrim.position.set(0, boardCenterY + gm.boardH * 0.5 + 0.25, 0);
    group.add(topTrim);
    const botTrim = new THREE.Mesh(trimGeo, trimMat);
    botTrim.position.set(0, boardCenterY - gm.boardH * 0.5 - 0.25, 0);
    group.add(botTrim);

    const screenGeo = trackGeo(new THREE.PlaneGeometry(gm.boardW, gm.boardH));
    const frontBack = new THREE.Mesh(screenGeo, backPlateMat);
    frontBack.position.set(0, boardCenterY, depth * 0.5 + 0.03);
    group.add(frontBack);

    const frontMesh = new THREE.Mesh(screenGeo, sharedScreen.mat);
    frontMesh.position.set(0, boardCenterY, depth * 0.5 + 0.048);
    frontMesh.scale.set(sharedScreen.scaleX, sharedScreen.scaleY, 1);
    group.add(frontMesh);

    let backMesh: THREE.Mesh | null = null;
    if (doubleSided) {
      const rearBack = new THREE.Mesh(screenGeo, backPlateMat);
      rearBack.position.set(0, boardCenterY, -(depth * 0.5 + 0.03));
      rearBack.rotation.y = Math.PI;
      group.add(rearBack);

      backMesh = new THREE.Mesh(screenGeo, sharedScreen.mat);
      backMesh.position.set(0, boardCenterY, -(depth * 0.5 + 0.048));
      backMesh.rotation.y = Math.PI;
      backMesh.scale.set(sharedScreen.scaleX, sharedScreen.scaleY, 1);
      group.add(backMesh);
    }

    const onScaleUpdate = (sx: number, sy: number) => {
      frontMesh.scale.set(sx, sy, 1);
      if (backMesh) backMesh.scale.set(sx, sy, 1);
    };
    sharedScreen.listeners.add(onScaleUpdate);

    const setLitBoost = (nightFactor: number) => {
      const nf = Math.max(0, Math.min(1, nightFactor));
      sharedScreen.mat.emissiveIntensity = 0.42 + nf * 0.62;
      trimMat.emissiveIntensity = 0.72 + nf * 1.1;
    };

    const collider: AdBillboardCollider = {
      halfW: gm.poleHalfSpan + 0.42,
      halfD: 0.72,
      boardCenterY,
      boardW: gm.boardW,
      boardH: gm.boardH,
      maxY: gm.elevY + gm.boardH + 0.55,
      thickness: 0.45,
    };

    let disposed = false;
    const dispose = () => {
      if (disposed) return;
      disposed = true;
      sharedScreen.listeners.delete(onScaleUpdate);
      releaseSharedScreen(sharedScreen);
      releaseTrimMat(item.frameColor);
      releaseBackMat(item.bgColor);
      releaseSteelMat();
      releaseFootingMat();
      for (const g of disposedGeos) g.dispose();
    };

    return { group, item, collider, dispose, setLitBoost };
  }

  const d = AD_STYLE_DIMS[item.style] ?? AD_STYLE_DIMS.billboard;
  const sc = Math.max(0.65, Math.min(1.65, item.scale || 1));
  const arch = overhead ? computeOverheadArchMetrics(item) : null;
  const effElevY = arch ? arch.elevLocal : d.elevationY;
  const baseCollider = getAdBillboardCollider(item.style, sc);
  const collider = arch
    ? {
        ...baseCollider,
        halfW: Math.max(baseCollider.halfW, arch.poleHalfSpanWorld + 0.45),
        boardCenterY: (effElevY + d.boardH * 0.5) * sc,
        maxY: (effElevY + d.boardH) * sc,
      }
    : baseCollider;

  const group = new THREE.Group();
  group.name = `ad_billboard_${item.id}`;
  // 'YXZ' ensures pitch tiltRad always tips the board cleanly forward/backward along its facing!
  group.rotation.order = 'YXZ';

  const steelMat = acquireSteelMat();
  const footingMat = acquireFootingMat();
  const trimMat = acquireTrimMat(item.frameColor);
  const backPlateMat = acquireBackMat(item.bgColor);
  const sharedScreen = acquireSharedScreen(item);

  const boardCenterY = effElevY + d.boardH * 0.5;
  const bodyScaleGrp = new THREE.Group();
  bodyScaleGrp.scale.setScalar(sc);
  group.add(bodyScaleGrp);

  const disposedGeos: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposedGeos.push(g);
    return g;
  };

  // Build silhouette by style (overhead edu slots always use wide twin-pillar arch clearance!)
  if (overhead || item.style === 'billboard') {
    const poleX = arch ? arch.poleLocalX : d.boardW * 0.31;
    const poleH = effElevY + 0.35;
    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.36, poleH, 8));
    const footGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.35, 1.15));
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(poleGeo, steelMat);
      pole.position.set(side * poleX, poleH * 0.5, 0);
      pole.receiveShadow = true;
      bodyScaleGrp.add(pole);

      const foot = new THREE.Mesh(footGeo, footingMat);
      foot.position.set(side * poleX, 0.17, 0);
      bodyScaleGrp.add(foot);
    }
    // Crossbar & service ledge spanning cleanly between outer poles
    const spanW = Math.max(d.boardW + 0.5, poleX * 2 + 0.72);
    const ledge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(spanW, 0.22, 1.35)),
      steelMat,
    );
    ledge.position.set(0, effElevY - 0.1, 0);
    bodyScaleGrp.add(ledge);

    // Top spotlight arms (shared geometry across all 3 lamps)
    const lampBarGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.18, 0.9));
    const bulbGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.12, 0.26));
    for (const lx of [-d.boardW * 0.3, 0, d.boardW * 0.3]) {
      const lampBar = new THREE.Mesh(lampBarGeo, steelMat);
      lampBar.position.set(lx, effElevY + d.boardH + 0.48, 0.55);
      bodyScaleGrp.add(lampBar);
      const bulb = new THREE.Mesh(bulbGeo, trimMat);
      bulb.position.set(lx, effElevY + d.boardH + 0.42, 0.92);
      bodyScaleGrp.add(bulb);
    }
  } else if (item.style === 'videotron') {
    const pedW = d.boardW * 0.46;
    const pedH = d.elevationY + 0.2;
    const ped = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(pedW, pedH, 1.35)),
      steelMat,
    );
    ped.position.set(0, pedH * 0.5, 0);
    ped.receiveShadow = true;
    bodyScaleGrp.add(ped);

    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(pedW + 1.4, 0.45, 2.0)),
      footingMat,
    );
    plinth.position.set(0, 0.22, 0);
    bodyScaleGrp.add(plinth);
  } else {
    // Totem / standing street plang
    const plinth = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(d.boardW + 0.8, 0.95, 1.5)),
      footingMat,
    );
    plinth.position.set(0, 0.47, 0);
    bodyScaleGrp.add(plinth);
  }

  // Main billboard cabinet + glowing perimeter trim bars
  const cabinet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(d.boardW + 0.55, d.boardH + 0.55, d.depth)),
    steelMat,
  );
  cabinet.position.set(0, boardCenterY, 0);
  cabinet.receiveShadow = true;
  bodyScaleGrp.add(cabinet);

  const trimThick = 0.2;
  const trimZ = d.depth * 0.5 + 0.03;
  const trimGeo = trackGeo(new THREE.BoxGeometry(d.boardW + 0.72, trimThick, trimZ * 2));
  const topTrim = new THREE.Mesh(trimGeo, trimMat);
  topTrim.position.set(0, boardCenterY + d.boardH * 0.5 + 0.28, 0);
  bodyScaleGrp.add(topTrim);

  const botTrim = new THREE.Mesh(trimGeo, trimMat);
  botTrim.position.set(0, boardCenterY - d.boardH * 0.5 - 0.28, 0);
  bodyScaleGrp.add(botTrim);

  // Solid backing face prevents transparent borders when media uses 'contain'
  const screenGeo = trackGeo(new THREE.PlaneGeometry(d.boardW, d.boardH));
  const frontBack = new THREE.Mesh(screenGeo, backPlateMat);
  frontBack.position.set(0, boardCenterY, d.depth * 0.5 + 0.04);
  bodyScaleGrp.add(frontBack);

  const frontMesh = new THREE.Mesh(screenGeo, sharedScreen.mat);
  frontMesh.position.set(0, boardCenterY, d.depth * 0.5 + 0.055);
  frontMesh.scale.set(sharedScreen.scaleX, sharedScreen.scaleY, 1);
  bodyScaleGrp.add(frontMesh);

  let backMesh: THREE.Mesh | null = null;
  if (doubleSided) {
    const rearBack = new THREE.Mesh(screenGeo, backPlateMat);
    rearBack.position.set(0, boardCenterY, -(d.depth * 0.5 + 0.04));
    rearBack.rotation.y = Math.PI;
    bodyScaleGrp.add(rearBack);

    backMesh = new THREE.Mesh(screenGeo, sharedScreen.mat);
    backMesh.position.set(0, boardCenterY, -(d.depth * 0.5 + 0.055));
    backMesh.rotation.y = Math.PI;
    backMesh.scale.set(sharedScreen.scaleX, sharedScreen.scaleY, 1);
    bodyScaleGrp.add(backMesh);
  }

  const onScaleUpdate = (sx: number, sy: number) => {
    frontMesh.scale.set(sx, sy, 1);
    if (backMesh) backMesh.scale.set(sx, sy, 1);
  };
  sharedScreen.listeners.add(onScaleUpdate);

  const setLitBoost = (nightFactor: number) => {
    const nf = Math.max(0, Math.min(1, nightFactor));
    sharedScreen.mat.emissiveIntensity = 0.36 + nf * 0.62;
    trimMat.emissiveIntensity = 0.65 + nf * 1.1;
  };

  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    sharedScreen.listeners.delete(onScaleUpdate);
    releaseSharedScreen(sharedScreen);
    releaseTrimMat(item.frameColor);
    releaseBackMat(item.bgColor);
    releaseSteelMat();
    releaseFootingMat();
    for (const g of disposedGeos) g.dispose();
  };

  return { group, item, collider, dispose, setLitBoost };
}
