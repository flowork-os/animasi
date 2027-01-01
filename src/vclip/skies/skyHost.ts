import * as THREE from 'three';
import { blendHexWithRgb, type ResolvedWallpaperState } from '../../sim/vclip/wallpapers.ts';
import { buildSeamlessSkyTexture, type SeamlessSkyTextureResult } from './seamlessSky.ts';

export interface VClipSkyWallpaperHost {
  update: (
    resolved: ResolvedWallpaperState | null,
    cameraPos: THREE.Vector3,
    fogHex: string,
    gradeSkyHex: string,
  ) => { active: boolean; tintHex: string };
  dispose: () => void;
}

function makeFogSkirtTexture(fogHex: string, opacity01: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 128;
  const ctx = c.getContext('2d')!;
  const col = new THREE.Color(fogHex || '#1e293b');
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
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

/**
 * Lazy Three.js sky wallpaper host with seamless 360° mirror-tile wrap,
 * equirectangular support, horizon fog skirt, soft camera parallax, and auto-tint.
 */
export function createVClipSkyWallpaperHost(scene: THREE.Scene): VClipSkyWallpaperHost {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const sphereGeo = new THREE.SphereGeometry(118, 32, 20);
  const cylinderGeo = new THREE.CylinderGeometry(116, 116, 98, 48, 1, true);
  // Flip cylinder UVs horizontally so inner BackSide displays un-reversed imagery cleanly
  const cylUv = cylinderGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < cylUv.count; i++) cylUv.setX(i, 1 - cylUv.getX(i));

  const skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false });
  const sphereMesh = new THREE.Mesh(sphereGeo, skyMat);
  const cylMesh = new THREE.Mesh(cylinderGeo, skyMat);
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

  const cache = new Map<string, SeamlessSkyTextureResult>();
  const pending = new Set<string>();
  let activeUrl = '';
  let lastFogKey = '';
  let activeSkirtTex: THREE.CanvasTexture | null = null;

  const ensureLoaded = (url: string) => {
    if (!url || cache.has(url) || pending.has(url)) return;
    pending.add(url);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      pending.delete(url);
      try {
        cache.set(url, buildSeamlessSkyTexture(img));
      } catch {
        // Ignore broken image decoding gracefully
      }
    };
    img.onerror = () => {
      pending.delete(url);
    };
    img.src = url;
  };

  const update = (
    resolved: ResolvedWallpaperState | null,
    cameraPos: THREE.Vector3,
    fogHex: string,
    gradeSkyHex: string,
  ): { active: boolean; tintHex: string } => {
    if (!resolved || !resolved.active || !resolved.url) {
      group.visible = false;
      activeUrl = '';
      return { active: false, tintHex: gradeSkyHex };
    }
    ensureLoaded(resolved.url);
    const entry = cache.get(resolved.url);
    if (!entry) {
      group.visible = false;
      return { active: false, tintHex: gradeSkyHex };
    }

    if (activeUrl !== resolved.url) {
      activeUrl = resolved.url;
      skyMat.map = entry.texture;
      skyMat.needsUpdate = true;
      capMat.color.setRGB(entry.avgSkyRgb.r / 255, entry.avgSkyRgb.g / 255, entry.avgSkyRgb.b / 255);
    }

    const useSphere = entry.projection === 'equirectangular' || resolved.projection === 'equirectangular';
    sphereMesh.visible = useSphere;
    cylMesh.visible = !useSphere;
    topCap.visible = !useSphere;

    // Soft parallax follows camera X/Z so wallpaper feels infinitely distant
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
    return { active: true, tintHex: blendHexWithRgb(gradeSkyHex, entry.avgSkyRgb, 0.28) };
  };

  const dispose = () => {
    cache.forEach((e) => e.texture.dispose());
    cache.clear();
    if (activeSkirtTex) activeSkirtTex.dispose();
    sphereGeo.dispose(); cylinderGeo.dispose(); skirtGeo.dispose();
    topCap.geometry.dispose();
    skyMat.dispose(); capMat.dispose(); skirtMat.dispose();
    scene.remove(group);
  };

  return { update, dispose };
}
