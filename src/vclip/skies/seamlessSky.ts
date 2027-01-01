import * as THREE from 'three';
import { classifyWallpaperProjection, type VClipWallpaperProjection } from '../../sim/vclip/wallpapers.ts';

export interface SeamlessSkyTextureResult {
  texture: THREE.CanvasTexture;
  projection: VClipWallpaperProjection;
  avgSkyRgb: { r: number; g: number; b: number };
  horizonRgb: { r: number; g: number; b: number };
}

function sampleBandRgb(
  ctx: CanvasRenderingContext2D,
  w: number,
  yStart: number,
  yEnd: number,
): { r: number; g: number; b: number } {
  const h = Math.max(1, Math.round(yEnd - yStart));
  try {
    const data = ctx.getImageData(0, Math.round(yStart), w, h).data;
    let r = 0, g = 0, b = 0, count = 0;
    const step = 4 * 8;
    for (let i = 0; i < data.length; i += step) {
      r += data[i]; g += data[i + 1]; b += data[i + 2]; count++;
    }
    if (count === 0) return { r: 120, g: 140, b: 170 };
    return { r: Math.round(r / count), g: Math.round(g / count), b: Math.round(b / count) };
  } catch {
    return { r: 120, g: 140, b: 170 };
  }
}

/**
 * Builds a seamless 360° CanvasTexture from any image:
 * - Equirectangular (~2:1) keeps direct wrap on a full SphereGeometry.
 * - Standard images (16:9, etc.) are mirror-tiled `[img | flipX(img)]`
 *   with a soft feather blend across the center seam and wrap edges
 *   so camera pans left/right never show a hard cut line.
 */
export function buildSeamlessSkyTexture(img: HTMLImageElement): SeamlessSkyTextureResult {
  const srcW = Math.max(16, img.naturalWidth || img.width || 1280);
  const srcH = Math.max(16, img.naturalHeight || img.height || 720);
  const projection = classifyWallpaperProjection(srcW, srcH);

  const canvas = document.createElement('canvas');
  const maxPanelW = 1024;
  const scale = Math.min(1, maxPanelW / srcW);
  const panelW = Math.max(64, Math.round(srcW * scale));
  const panelH = Math.max(64, Math.round(srcH * scale));

  if (projection === 'equirectangular') {
    canvas.width = panelW;
    canvas.height = panelH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, panelW, panelH);
    const avgSkyRgb = sampleBandRgb(ctx, panelW, 0, panelH * 0.42);
    const horizonRgb = sampleBandRgb(ctx, panelW, panelH * 0.42, panelH * 0.68);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.needsUpdate = true;
    return { texture, projection, avgSkyRgb, horizonRgb };
  }

  // Mirror-tiled seamless panorama: [original | horizontally flipped]
  canvas.width = panelW * 2;
  canvas.height = panelH;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, panelW, panelH);
  ctx.save();
  ctx.translate(panelW * 2, 0);
  ctx.scale(-1, 1);
  ctx.drawImage(img, 0, 0, panelW, panelH);
  ctx.restore();

  // Soft feather blend across the center seam so mirror edges melt smoothly
  const seamW = Math.max(12, Math.round(panelW * 0.04));
  const avgSkyRgb = sampleBandRgb(ctx, panelW, 0, panelH * 0.45);
  const horizonRgb = sampleBandRgb(ctx, panelW, panelH * 0.48, panelH * 0.85);
  const seamGrad = ctx.createLinearGradient(panelW - seamW, 0, panelW + seamW, 0);
  seamGrad.addColorStop(0, 'rgba(0,0,0,0)');
  seamGrad.addColorStop(0.5, `rgba(${horizonRgb.r},${horizonRgb.g},${horizonRgb.b},0.16)`);
  seamGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = seamGrad;
  ctx.fillRect(panelW - seamW, 0, seamW * 2, panelH);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return { texture, projection, avgSkyRgb, horizonRgb };
}
