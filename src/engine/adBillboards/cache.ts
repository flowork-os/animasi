import * as THREE from 'three';
import {
  AD_STYLE_DIMS,
  computeMediaContainScale,
  computeMediaCoverUv,
  type AdBillboardItem,
} from '../../sim/adBillboards.ts';
import { resolveAdMediaUrl } from '../adMediaStore.ts';
import { drawFittedImage, paintPlaceholderCanvas, paintTextAdCanvas } from './canvas.ts';

export interface SharedScreenEntry {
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

export function acquireSteelMat(): THREE.MeshStandardMaterial {
  if (!sharedSteelMat) sharedSteelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.72 });
  sharedSteelRefs += 1;
  return sharedSteelMat;
}

export function releaseSteelMat(): void {
  sharedSteelRefs -= 1;
  if (sharedSteelRefs <= 0 && sharedSteelMat) { sharedSteelMat.dispose(); sharedSteelMat = null; sharedSteelRefs = 0; }
}

export function acquireFootingMat(): THREE.MeshStandardMaterial {
  if (!sharedFootingMat) sharedFootingMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85, metalness: 0.1 });
  sharedFootingRefs += 1;
  return sharedFootingMat;
}

export function releaseFootingMat(): void {
  sharedFootingRefs -= 1;
  if (sharedFootingRefs <= 0 && sharedFootingMat) { sharedFootingMat.dispose(); sharedFootingMat = null; sharedFootingRefs = 0; }
}

export function acquireTrimMat(frameColor: string): THREE.MeshStandardMaterial {
  const key = frameColor.toLowerCase();
  const existing = sharedTrimMats.get(key);
  if (existing) { existing.refs += 1; return existing.mat; }
  const mat = new THREE.MeshStandardMaterial({
    color: frameColor, emissive: new THREE.Color(frameColor), emissiveIntensity: 0.85, roughness: 0.28, metalness: 0.35,
  });
  sharedTrimMats.set(key, { mat, refs: 1 });
  return mat;
}

export function releaseTrimMat(frameColor: string): void {
  const key = frameColor.toLowerCase();
  const existing = sharedTrimMats.get(key);
  if (!existing) return;
  existing.refs -= 1;
  if (existing.refs <= 0) { existing.mat.dispose(); sharedTrimMats.delete(key); }
}

export function acquireBackMat(bgColor: string): THREE.MeshStandardMaterial {
  const key = bgColor.toLowerCase();
  const existing = sharedBackMats.get(key);
  if (existing) { existing.refs += 1; return existing.mat; }
  const mat = new THREE.MeshStandardMaterial({ color: bgColor, roughness: 0.75, metalness: 0.05 });
  sharedBackMats.set(key, { mat, refs: 1 });
  return mat;
}

export function releaseBackMat(bgColor: string): void {
  const key = bgColor.toLowerCase();
  const existing = sharedBackMats.get(key);
  if (!existing) return;
  existing.refs -= 1;
  if (existing.refs <= 0) { existing.mat.dispose(); sharedBackMats.delete(key); }
}

export function acquireSharedScreen(item: AdBillboardItem): SharedScreenEntry {
  const fitMode = item.fitMode === 'contain' ? 'contain' : 'cover';
  const key = `${item.id}|${item.kind}|${item.style}|${fitMode}|${item.text}|${item.subtext}|${item.textColor}|${item.bgColor}|${item.frameColor}|${item.mediaId ?? ''}|${item.mediaName ?? ''}`;
  const existing = sharedScreens.get(key);
  if (existing && !existing.disposed) { existing.refs += 1; return existing; }

  const d = AD_STYLE_DIMS[item.style] ?? AD_STYLE_DIMS.billboard;
  const isPortrait = item.style === 'totem';
  const canvas = document.createElement('canvas');
  canvas.width = isPortrait ? 384 : 768;
  canvas.height = isPortrait ? 576 : 384;
  if (item.kind === 'text') paintTextAdCanvas(canvas, item);
  else paintPlaceholderCanvas(canvas, item, item.kind === 'video' ? 'VIDEO IKLAN' : 'GAMBAR IKLAN');

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const mat = new THREE.MeshStandardMaterial({
    map: tex, emissiveMap: tex, emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.42, roughness: 0.28, metalness: 0.04,
  });
  const entry: SharedScreenEntry = { key, refs: 1, tex, mat, canvas, videoEl: null, scaleX: 1, scaleY: 1, listeners: new Set(), disposed: false };
  sharedScreens.set(key, entry);

  if (item.kind === 'image' && item.mediaId) {
    resolveAdMediaUrl(item.mediaId).then((url) => {
      if (entry.disposed || !url) return;
      const img = new Image();
      img.onload = () => { if (!entry.disposed) { drawFittedImage(entry.canvas, img, item.bgColor, fitMode); entry.tex.needsUpdate = true; } };
      img.src = url;
    });
  } else if (item.kind === 'video' && item.mediaId) {
    resolveAdMediaUrl(item.mediaId).then((url) => {
      if (entry.disposed || !url) return;
      const v = document.createElement('video');
      v.src = url; v.muted = true; v.loop = true; v.playsInline = true; v.autoplay = true; v.crossOrigin = 'anonymous';
      v.setAttribute('playsinline', '');
      const vTex = new THREE.VideoTexture(v);
      vTex.colorSpace = THREE.SRGBColorSpace; vTex.minFilter = THREE.LinearFilter; vTex.magFilter = THREE.LinearFilter;
      const applyVideoFit = () => {
        if (entry.disposed || !v.videoWidth || !v.videoHeight) return;
        if (fitMode === 'contain') {
          const { sx, sy } = computeMediaContainScale(v.videoWidth, v.videoHeight, d.boardW, d.boardH);
          entry.scaleX = sx; entry.scaleY = sy; vTex.repeat.set(1, 1); vTex.offset.set(0, 0);
        } else {
          entry.scaleX = 1; entry.scaleY = 1;
          const uv = computeMediaCoverUv(v.videoWidth, v.videoHeight, d.boardW, d.boardH);
          vTex.repeat.set(uv.repeatX, uv.repeatY); vTex.offset.set(uv.offsetX, uv.offsetY);
        }
        entry.listeners.forEach((cb) => cb(entry.scaleX, entry.scaleY));
      };
      v.addEventListener('loadedmetadata', applyVideoFit);
      v.play().catch(() => {});
      if (entry.disposed) { v.removeEventListener('loadedmetadata', applyVideoFit); v.pause(); v.src = ''; vTex.dispose(); return; }
      const old = entry.tex;
      entry.tex = vTex; entry.mat.map = vTex; entry.mat.emissiveMap = vTex; entry.mat.needsUpdate = true;
      old.dispose(); entry.videoEl = v;
      if (v.readyState >= 1) applyVideoFit();
    });
  }
  return entry;
}

export function releaseSharedScreen(entry: SharedScreenEntry): void {
  entry.refs -= 1;
  if (entry.refs <= 0 && !entry.disposed) {
    entry.disposed = true;
    sharedScreens.delete(entry.key);
    if (entry.videoEl) { entry.videoEl.pause(); entry.videoEl.src = ''; entry.videoEl.load(); entry.videoEl = null; }
    entry.tex.dispose(); entry.mat.dispose(); entry.listeners.clear();
  }
}
