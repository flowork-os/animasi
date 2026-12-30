import * as THREE from 'three';
import { createCrateTexture, createRoadTexture } from '../../engine/proceduralTextures.ts';
import { normalizeNumberValue } from '../../sim/edu.ts';

let sharedRoadTex: THREE.CanvasTexture | null = null;
let sharedCrateTex: THREE.CanvasTexture | null = null;

export function getRoadTex(): THREE.CanvasTexture {
  if (!sharedRoadTex) sharedRoadTex = createRoadTexture(4);
  return sharedRoadTex;
}

export function getCrateTex(): THREE.CanvasTexture {
  if (!sharedCrateTex) sharedCrateTex = createCrateTexture();
  return sharedCrateTex;
}

const letterTexCache = new Map<string, THREE.CanvasTexture>();

export function getLetterBlockTex(letter: string, bgHex: string): THREE.CanvasTexture {
  const ch = (letter || 'A').toUpperCase().match(/[A-Z]/)?.[0] ?? 'A';
  const safeHex = bgHex || '#ef4444';
  const key = `${ch}|${safeHex.toLowerCase()}`;
  const cached = letterTexCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = safeHex;
    ctx.fillRect(0, 0, size, size);
    const grad = ctx.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, 'rgba(255,255,255,0.22)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.16)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 18;
    ctx.strokeRect(18, 18, size - 36, size - 36);
    ctx.font = '900 168px "Plus Jakarta Sans", "Arial Black", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillText(ch, size / 2 + 5, size / 2 + 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(ch, size / 2, size / 2 + 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  if (letterTexCache.size > 260) {
    const firstKey = letterTexCache.keys().next().value;
    if (firstKey) {
      letterTexCache.get(firstKey)?.dispose();
      letterTexCache.delete(firstKey);
    }
  }
  letterTexCache.set(key, tex);
  return tex;
}

const numberTexCache = new Map<string, THREE.CanvasTexture>();

export function getNumberBlockTex(rawNum: string | number, bgHex: string): THREE.CanvasTexture {
  const n = normalizeNumberValue(rawNum);
  const label = String(n);
  const safeHex = bgHex || '#3b82f6';
  const key = `${label}|${safeHex.toLowerCase()}`;
  const cached = numberTexCache.get(key);
  if (cached) return cached;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = safeHex;
    ctx.fillRect(0, 0, size, size);
    const grad = ctx.createRadialGradient(size * 0.35, size * 0.3, 12, size * 0.5, size * 0.5, size * 0.72);
    grad.addColorStop(0, 'rgba(255,255,255,0.28)');
    grad.addColorStop(1, 'rgba(0,0,0,0.18)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 14;
    ctx.strokeRect(16, 16, size - 32, size - 32);
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 88, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fill();
    const fontSize = label.length >= 2 ? 128 : 160;
    ctx.font = `900 ${fontSize}px "Plus Jakarta Sans", "Arial Black", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillText(label, size / 2 + 4, size / 2 + 10);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(label, size / 2, size / 2 + 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  if (numberTexCache.size > 180) {
    const firstKey = numberTexCache.keys().next().value;
    if (firstKey) {
      numberTexCache.get(firstKey)?.dispose();
      numberTexCache.delete(firstKey);
    }
  }
  numberTexCache.set(key, tex);
  return tex;
}
