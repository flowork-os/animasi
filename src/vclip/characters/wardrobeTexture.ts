import * as THREE from 'three';
import type { VClipFabricPatternId } from '../../sim/vclip/director.ts';

import { drawExtraFabricPattern } from './wardrobePatternsExtra.ts';

const texCache = new Map<string, THREE.CanvasTexture>();

function shadeHex(hex: string, factor: number): string {
  const c = new THREE.Color(hex || '#94a3b8');
  c.multiplyScalar(factor);
  return `#${c.getHexString()}`;
}

/**
 * Generates and caches a crisp procedural fabric texture for character outfits
 * so two songs never share the exact same flat solid wardrobe material.
 */
export function getWardrobePatternTexture(
  pattern: VClipFabricPatternId,
  baseHex: string,
  accentHex: string,
): THREE.CanvasTexture | null {
  if (pattern === 'solid') return null;
  const key = `${pattern}|${baseHex}|${accentHex}`;
  const hit = texCache.get(key);
  if (hit) return hit;

  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 128, 128);

  if (pattern === 'pinstripe') {
    ctx.fillStyle = shadeHex('#ffffff', 0.82);
    for (let x = 0; x < 128; x += 16) ctx.fillRect(x, 0, 3, 128);
  } else if (pattern === 'gradient') {
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, shadeHex('#ffffff', 0.62));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  } else if (pattern === 'colorblock') {
    ctx.fillStyle = accentHex || '#334155';
    ctx.fillRect(0, 0, 128, 38);
    ctx.fillStyle = shadeHex('#ffffff', 0.86);
    ctx.fillRect(0, 38, 128, 6);
  } else if (pattern === 'plaid') {
    ctx.fillStyle = 'rgba(20, 24, 34, 0.22)';
    for (let i = 0; i < 128; i += 32) {
      ctx.fillRect(i, 0, 8, 128);
      ctx.fillRect(0, i, 128, 8);
    }
    ctx.fillStyle = accentHex || '#64748b';
    ctx.globalAlpha = 0.22;
    for (let i = 16; i < 128; i += 32) {
      ctx.fillRect(i, 0, 3, 128);
      ctx.fillRect(0, i, 128, 3);
    }
  } else {
    drawExtraFabricPattern(ctx, pattern, accentHex, shadeHex);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  texCache.set(key, tex);
  return tex;
}
