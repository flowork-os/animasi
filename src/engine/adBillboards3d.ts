import * as THREE from 'three';
import {
  AD_STYLE_DIMS,
  computeMediaContainScale,
  computeMediaCoverUv,
  getAdBillboardCollider,
  type AdBillboardCollider,
  type AdBillboardItem,
} from '../sim/adBillboards.ts';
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

export function createAdBillboardRig(
  item: AdBillboardItem,
  doubleSided = true,
): AdBillboardRig {
  const d = AD_STYLE_DIMS[item.style] ?? AD_STYLE_DIMS.billboard;
  const sc = Math.max(0.65, Math.min(1.65, item.scale || 1));
  const collider = getAdBillboardCollider(item.style, sc);

  const group = new THREE.Group();
  group.name = `ad_billboard_${item.id}`;
  // 'YXZ' ensures pitch tiltRad always tips the board cleanly forward/backward along its facing!
  group.rotation.order = 'YXZ';

  const steelMat = new THREE.MeshStandardMaterial({
    color: '#1e293b',
    roughness: 0.45,
    metalness: 0.72,
  });
  const footingMat = new THREE.MeshStandardMaterial({
    color: '#475569',
    roughness: 0.85,
    metalness: 0.1,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: item.frameColor,
    emissive: new THREE.Color(item.frameColor),
    emissiveIntensity: 0.85,
    roughness: 0.28,
    metalness: 0.35,
  });

  const boardCenterY = d.elevationY + d.boardH * 0.5;
  const isPortrait = item.style === 'totem';
  const canvasW = isPortrait ? 512 : 1024;
  const canvasH = isPortrait ? 768 : 512;

  const canvas = document.createElement('canvas');
  canvas.width = canvasW;
  canvas.height = canvasH;
  if (item.kind === 'text') {
    paintTextAdCanvas(canvas, item);
  } else {
    paintPlaceholderCanvas(canvas, item, item.kind === 'video' ? 'VIDEO IKLAN' : 'GAMBAR IKLAN');
  }

  let activeTex: THREE.Texture = new THREE.CanvasTexture(canvas);
  activeTex.colorSpace = THREE.SRGBColorSpace;
  activeTex.anisotropy = 4;

  const screenMat = new THREE.MeshStandardMaterial({
    map: activeTex,
    emissiveMap: activeTex,
    emissive: new THREE.Color('#ffffff'),
    emissiveIntensity: 0.42,
    roughness: 0.28,
    metalness: 0.04,
  });

  const bodyScaleGrp = new THREE.Group();
  bodyScaleGrp.scale.setScalar(sc);
  group.add(bodyScaleGrp);

  const disposedGeos: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposedGeos.push(g);
    return g;
  };

  // Build silhouette by style
  if (item.style === 'billboard') {
    const poleX = d.boardW * 0.31;
    const poleH = d.elevationY + 0.35;
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.28, 0.36, poleH, 10)),
        steelMat,
      );
      pole.position.set(side * poleX, poleH * 0.5, 0);
      pole.castShadow = true;
      pole.receiveShadow = true;
      bodyScaleGrp.add(pole);

      const foot = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(1.15, 0.35, 1.15)),
        footingMat,
      );
      foot.position.set(side * poleX, 0.17, 0);
      bodyScaleGrp.add(foot);
    }
    // Crossbar & service ledge
    const ledge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(d.boardW + 0.5, 0.2, 1.35)),
      steelMat,
    );
    ledge.position.set(0, d.elevationY - 0.1, 0);
    bodyScaleGrp.add(ledge);

    // Top spotlight arms
    for (const lx of [-d.boardW * 0.3, 0, d.boardW * 0.3]) {
      const lampBar = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.18, 0.18, 0.9)),
        steelMat,
      );
      lampBar.position.set(lx, d.elevationY + d.boardH + 0.48, 0.55);
      bodyScaleGrp.add(lampBar);
      const bulb = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.55, 0.12, 0.26)),
        trimMat,
      );
      bulb.position.set(lx, d.elevationY + d.boardH + 0.42, 0.92);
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
    ped.castShadow = true;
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
    plinth.castShadow = true;
    bodyScaleGrp.add(plinth);
  }

  // Main billboard cabinet + glowing perimeter trim bars
  const cabinet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(d.boardW + 0.55, d.boardH + 0.55, d.depth)),
    steelMat,
  );
  cabinet.position.set(0, boardCenterY, 0);
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  bodyScaleGrp.add(cabinet);

  const trimThick = 0.2;
  const trimZ = d.depth * 0.5 + 0.03;
  const topTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(d.boardW + 0.72, trimThick, trimZ * 2)),
    trimMat,
  );
  topTrim.position.set(0, boardCenterY + d.boardH * 0.5 + 0.28, 0);
  bodyScaleGrp.add(topTrim);

  const botTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(d.boardW + 0.72, trimThick, trimZ * 2)),
    trimMat,
  );
  botTrim.position.set(0, boardCenterY - d.boardH * 0.5 - 0.28, 0);
  bodyScaleGrp.add(botTrim);

  // Solid backing face prevents transparent borders when media uses 'contain'
  const backPlateMat = new THREE.MeshStandardMaterial({
    color: item.bgColor,
    roughness: 0.75,
    metalness: 0.05,
  });
  const screenGeo = trackGeo(new THREE.PlaneGeometry(d.boardW, d.boardH));
  const frontBack = new THREE.Mesh(screenGeo, backPlateMat);
  frontBack.position.set(0, boardCenterY, d.depth * 0.5 + 0.04);
  bodyScaleGrp.add(frontBack);

  const frontMesh = new THREE.Mesh(screenGeo, screenMat);
  frontMesh.position.set(0, boardCenterY, d.depth * 0.5 + 0.055);
  bodyScaleGrp.add(frontMesh);

  let backMesh: THREE.Mesh | null = null;
  if (doubleSided) {
    const rearBack = new THREE.Mesh(screenGeo, backPlateMat);
    rearBack.position.set(0, boardCenterY, -(d.depth * 0.5 + 0.04));
    rearBack.rotation.y = Math.PI;
    bodyScaleGrp.add(rearBack);

    backMesh = new THREE.Mesh(screenGeo, screenMat);
    backMesh.position.set(0, boardCenterY, -(d.depth * 0.5 + 0.055));
    backMesh.rotation.y = Math.PI;
    bodyScaleGrp.add(backMesh);
  }

  let disposed = false;
  let videoEl: HTMLVideoElement | null = null;
  const fitMode = item.fitMode === 'contain' ? 'contain' : 'cover';

  // Load image / video blob asynchronously from IndexedDB without blocking frame creation
  if (item.kind === 'image' && item.mediaId) {
    resolveAdMediaUrl(item.mediaId).then((url) => {
      if (disposed || !url) return;
      const img = new Image();
      img.onload = () => {
        if (disposed) return;
        drawFittedImage(canvas, img, item.bgColor, fitMode);
        activeTex.needsUpdate = true;
      };
      img.src = url;
    });
  } else if (item.kind === 'video' && item.mediaId) {
    resolveAdMediaUrl(item.mediaId).then((url) => {
      if (disposed || !url) return;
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
        if (disposed || !v.videoWidth || !v.videoHeight) return;
        if (fitMode === 'contain') {
          const { sx, sy } = computeMediaContainScale(v.videoWidth, v.videoHeight, d.boardW, d.boardH);
          frontMesh.scale.set(sx, sy, 1);
          if (backMesh) backMesh.scale.set(sx, sy, 1);
          vTex.repeat.set(1, 1);
          vTex.offset.set(0, 0);
        } else {
          frontMesh.scale.set(1, 1, 1);
          if (backMesh) backMesh.scale.set(1, 1, 1);
          const uv = computeMediaCoverUv(v.videoWidth, v.videoHeight, d.boardW, d.boardH);
          vTex.repeat.set(uv.repeatX, uv.repeatY);
          vTex.offset.set(uv.offsetX, uv.offsetY);
        }
      };
      v.addEventListener('loadedmetadata', applyVideoFit);
      v.play().catch(() => {
        // Autoplay might wait for first gesture; still displays first frame once decoded
      });
      if (disposed) {
        v.removeEventListener('loadedmetadata', applyVideoFit);
        v.pause();
        v.src = '';
        vTex.dispose();
        return;
      }
      const old = activeTex;
      activeTex = vTex;
      screenMat.map = vTex;
      screenMat.emissiveMap = vTex;
      screenMat.needsUpdate = true;
      old.dispose();
      videoEl = v;
      if (v.readyState >= 1) applyVideoFit();
    });
  }

  const setLitBoost = (nightFactor: number) => {
    const nf = Math.max(0, Math.min(1, nightFactor));
    screenMat.emissiveIntensity = 0.36 + nf * 0.62;
    trimMat.emissiveIntensity = 0.65 + nf * 1.1;
  };

  const dispose = () => {
    disposed = true;
    if (videoEl) {
      videoEl.pause();
      videoEl.src = '';
      videoEl.load();
      videoEl = null;
    }
    activeTex.dispose();
    screenMat.dispose();
    backPlateMat.dispose();
    steelMat.dispose();
    footingMat.dispose();
    trimMat.dispose();
    for (const g of disposedGeos) g.dispose();
  };

  return { group, item, collider, dispose, setLitBoost };
}
