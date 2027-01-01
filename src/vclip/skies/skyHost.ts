import * as THREE from 'three';
import { blendHexWithRgb, type ResolvedWallpaperState } from '../../sim/vclip/wallpapers.ts';
import { buildSeamlessSkyTexture, type SeamlessSkyTextureResult } from './seamlessSky.ts';
import {
  createMirrorSkyShaderMaterial,
  createVideoSkyEntry,
  sampleVideoHorizonRgb,
  syncVideoEntryTime,
  type VideoSkyEntry,
} from './videoSky.ts';

const MAX_IMAGE_CACHE = 6;
const MAX_VIDEO_CACHE = 2;

export interface VClipSkyWallpaperHost {
  update: (
    resolved: ResolvedWallpaperState | null,
    cameraPos: THREE.Vector3,
    fogHex: string,
    gradeSkyHex: string,
    timeSec?: number,
    isScrubbing?: boolean,
  ) => { active: boolean; tintHex: string };
  dispose: () => void;
}

function makeFogSkirtTexture(fogHex: string, opacity01: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 128;
  const ctx = c.getContext('2d')!;
  const col = new THREE.Color(fogHex || '#1e293b');
  const r = Math.round(col.r * 255), g = Math.round(col.g * 255), b = Math.round(col.b * 255);
  const grad = ctx.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, `rgba(${r},${g},${b},0)`);
  grad.addColorStop(0.62, `rgba(${r},${g},${b},${(opacity01 * 0.55).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${r},${g},${b},${Math.min(1, opacity01 * 1.15).toFixed(3)})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function evictOldest<T>(map: Map<string, T>, max: number, getLastUsed: (v: T) => number, onEvict: (v: T) => void) {
  while (map.size > max) {
    let oldestKey = '', oldestAt = Infinity;
    map.forEach((v, k) => {
      const t = getLastUsed(v);
      if (t < oldestAt) { oldestAt = t; oldestKey = k; }
    });
    if (!oldestKey) break;
    const item = map.get(oldestKey)!;
    map.delete(oldestKey);
    onEvict(item);
  }
}

export function createVClipSkyWallpaperHost(scene: THREE.Scene): VClipSkyWallpaperHost {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const sphereGeo = new THREE.SphereGeometry(118, 32, 20);
  const cylinderGeo = new THREE.CylinderGeometry(116, 116, 98, 48, 1, true);
  const cylUv = cylinderGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < cylUv.count; i++) cylUv.setX(i, 1 - cylUv.getX(i));

  const skyMat: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false });
  const videoMat = createMirrorSkyShaderMaterial();
  const sphereMesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(sphereGeo, skyMat);
  const cylMesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(cylinderGeo, skyMat);
  sphereMesh.renderOrder = -100;
  cylMesh.renderOrder = -100;
  cylMesh.position.y = 22;

  const capMat = new THREE.MeshBasicMaterial({ color: '#1e293b', side: THREE.BackSide, fog: false, depthWrite: false });
  const topCap = new THREE.Mesh(new THREE.CircleGeometry(117, 32), capMat);
  topCap.rotation.x = Math.PI / 2;
  topCap.position.y = 70.5;
  topCap.renderOrder = -101;

  const skirtGeo = new THREE.CylinderGeometry(112, 112, 34, 40, 1, true);
  const skirtMat = new THREE.MeshBasicMaterial({ transparent: true, side: THREE.BackSide, fog: false, depthWrite: false });
  const skirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
  skirtMesh.position.y = 4;
  skirtMesh.renderOrder = -99;

  group.add(sphereMesh, cylMesh, topCap, skirtMesh);

  const imgCache = new Map<string, SeamlessSkyTextureResult & { lastUsed: number }>();
  const vidCache = new Map<string, VideoSkyEntry>();
  const pending = new Set<string>();
  let activeKey = '';
  let lastFogKey = '';
  let activeSkirtTex: THREE.CanvasTexture | null = null;

  const ensureImage = (url: string) => {
    if (!url || imgCache.has(url) || pending.has(url)) return;
    pending.add(url);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      pending.delete(url);
      try {
        imgCache.set(url, { ...buildSeamlessSkyTexture(img), lastUsed: performance.now() });
        evictOldest(imgCache, MAX_IMAGE_CACHE, (e) => e.lastUsed, (e) => e.texture.dispose());
      } catch { /* Ignore broken image */ }
    };
    img.onerror = () => { pending.delete(url); };
    img.src = url;
  };

  const ensureVideo = (url: string): VideoSkyEntry => {
    let entry = vidCache.get(url);
    if (!entry) {
      entry = createVideoSkyEntry(url);
      vidCache.set(url, entry);
      evictOldest(vidCache, MAX_VIDEO_CACHE, (e) => e.lastUsed, (e) => e.dispose());
    }
    entry.lastUsed = performance.now();
    return entry;
  };

  const update = (
    resolved: ResolvedWallpaperState | null,
    cameraPos: THREE.Vector3,
    fogHex: string,
    gradeSkyHex: string,
    timeSec = 0,
    isScrubbing = false,
  ): { active: boolean; tintHex: string } => {
    if (!resolved || !resolved.active || !resolved.url) {
      group.visible = false;
      activeKey = '';
      return { active: false, tintHex: gradeSkyHex };
    }

    let useSphere = false;
    let avgRgb = { r: 92, g: 118, b: 158 };

    if (resolved.kind === 'video') {
      const entry = ensureVideo(resolved.url);
      syncVideoEntryTime(entry, timeSec + resolved.videoStartOffsetSec, isScrubbing);
      avgRgb = sampleVideoHorizonRgb(entry, timeSec);
      useSphere = resolved.projection === 'equirectangular';
      videoMat.uniforms.uMap.value = entry.texture;
      videoMat.uniforms.uMirrorMode.value = useSphere ? 0 : 1;
      videoMat.uniforms.uFlipX.value = resolved.flipX ? 1 : 0;
      if (activeKey !== `vid:${resolved.url}`) {
        activeKey = `vid:${resolved.url}`;
        sphereMesh.material = videoMat;
        cylMesh.material = videoMat;
      }
      capMat.color.setRGB(avgRgb.r / 255, avgRgb.g / 255, avgRgb.b / 255);
    } else {
      ensureImage(resolved.url);
      const entry = imgCache.get(resolved.url);
      if (!entry) { group.visible = false; return { active: false, tintHex: gradeSkyHex }; }
      entry.lastUsed = performance.now();
      avgRgb = entry.avgSkyRgb;
      useSphere = entry.projection === 'equirectangular' || resolved.projection === 'equirectangular';
      if (activeKey !== `img:${resolved.url}`) {
        activeKey = `img:${resolved.url}`;
        skyMat.map = entry.texture;
        skyMat.needsUpdate = true;
        sphereMesh.material = skyMat;
        cylMesh.material = skyMat;
        capMat.color.setRGB(avgRgb.r / 255, avgRgb.g / 255, avgRgb.b / 255);
      }
    }

    sphereMesh.visible = useSphere;
    cylMesh.visible = !useSphere;
    topCap.visible = !useSphere;
    group.position.set(cameraPos.x, 0, cameraPos.z);
    sphereMesh.rotation.y = resolved.rotationOffsetRad;
    cylMesh.rotation.y = resolved.rotationOffsetRad;
    cylMesh.position.y = 24 + resolved.horizonOffset * 28;
    sphereMesh.position.y = resolved.horizonOffset * 24;

    const fogKey = `${fogHex}|${resolved.fogBlend01.toFixed(2)}`;
    if (lastFogKey !== fogKey) {
      lastFogKey = fogKey;
      if (activeSkirtTex) activeSkirtTex.dispose();
      activeSkirtTex = makeFogSkirtTexture(fogHex, resolved.fogBlend01);
      skirtMat.map = activeSkirtTex;
      skirtMat.needsUpdate = true;
    }
    skirtMesh.visible = resolved.fogBlend01 > 0.02;
    group.visible = true;
    return { active: true, tintHex: blendHexWithRgb(gradeSkyHex, avgRgb, 0.28) };
  };

  const dispose = () => {
    imgCache.forEach((e) => e.texture.dispose());
    imgCache.clear();
    vidCache.forEach((e) => e.dispose());
    vidCache.clear();
    if (activeSkirtTex) activeSkirtTex.dispose();
    sphereGeo.dispose(); cylinderGeo.dispose(); skirtGeo.dispose();
    topCap.geometry.dispose();
    skyMat.dispose(); videoMat.dispose(); capMat.dispose(); skirtMat.dispose();
    scene.remove(group);
  };

  return { update, dispose };
}
