import * as THREE from 'three';
import {
  NEON_CTA_HEADLINE,
  hexToRgb,
  normalizeNeonChannelName,
  normalizeNeonColor,
  normalizeNeonDomainText,
} from './layout.ts';

const rgba = (rgb: { r: number; g: number; b: number }, a: number) => `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${a})`;
const rgbCss = (c: { r: number; g: number; b: number }) => `rgb(${c.r}, ${c.g}, ${c.b})`;
const mixRgb = (
  base: { r: number; g: number; b: number },
  target: { r: number; g: number; b: number },
  t: number,
) => {
  const cl = Math.max(0, Math.min(1, t));
  return {
    r: Math.round(base.r + (target.r - base.r) * cl),
    g: Math.round(base.g + (target.g - base.g) * cl),
    b: Math.round(base.b + (target.b - base.b) * cl),
  };
};

function drawRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function fitFontSize(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, startPx: number, minPx: number, weight = '900'): number {
  let px = startPx;
  while (px > minPx) {
    ctx.font = `${weight} ${px}px "Arial Black", "Segoe UI", system-ui, sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) return px;
    px -= 2;
  }
  return minPx;
}

export function paintNeonDomainCanvas(canvas: HTMLCanvasElement, rawDomainText?: string, rawGlowColor?: string, glowEnabled = true): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const text = normalizeNeonDomainText(rawDomainText);
  const colorHex = normalizeNeonColor(rawGlowColor);
  const baseRgb = hexToRgb(colorHex);
  const brightRgb = mixRgb(baseRgb, { r: 255, g: 255, b: 255 }, 0.58);
  const coreRgb = mixRgb(baseRgb, { r: 255, g: 255, b: 255 }, 0.9);
  ctx.clearRect(0, 0, w, h);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, rgbCss(mixRgb(baseRgb, { r: 5, g: 9, b: 18 }, 0.86)));
  bg.addColorStop(0.5, rgbCss(mixRgb(baseRgb, { r: 3, g: 6, b: 14 }, 0.93)));
  bg.addColorStop(1, rgbCss(mixRgb(baseRgb, { r: 6, g: 12, b: 24 }, 0.82)));
  drawRoundedRect(ctx, 8, 8, w - 16, h - 16, 30);
  ctx.fillStyle = bg;
  ctx.fill();
  if (glowEnabled) {
    ctx.save();
    drawRoundedRect(ctx, 14, 14, w - 28, h - 28, 24);
    ctx.clip();
    const radial = ctx.createRadialGradient(w * 0.5, h * 0.5, 24, w * 0.5, h * 0.5, w * 0.52);
    radial.addColorStop(0, rgba(baseRgb, 0.42));
    radial.addColorStop(0.45, rgba(baseRgb, 0.18));
    radial.addColorStop(1, rgba(baseRgb, 0.02));
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }
  ctx.save();
  drawRoundedRect(ctx, 14, 14, w - 28, h - 28, 24);
  ctx.clip();
  ctx.fillStyle = rgba(baseRgb, glowEnabled ? 0.065 : 0.025);
  for (let y = 14; y < h - 14; y += 8) ctx.fillRect(14, y, w - 28, 2);
  const sheen = ctx.createLinearGradient(0, 14, 0, h * 0.48);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
  sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = sheen;
  ctx.fillRect(14, 14, w - 28, h * 0.42);
  ctx.restore();
  ctx.save();
  drawRoundedRect(ctx, 18, 18, w - 36, h - 36, 22);
  if (glowEnabled) {
    for (const [color, lw, blur] of [[rgba(baseRgb, 0.55), 22, 42], [colorHex, 10, 24], [rgbCss(coreRgb), 4, 10]] as const) {
      ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.shadowColor = lw === 4 ? '#ffffff' : colorHex; ctx.shadowBlur = blur; ctx.stroke();
    }
  } else {
    ctx.strokeStyle = rgba(baseRgb, 0.45); ctx.lineWidth = 7; ctx.stroke();
  }
  ctx.restore();
  if (glowEnabled) {
    ctx.save();
    drawRoundedRect(ctx, 34, 34, w - 68, h - 68, 14);
    ctx.strokeStyle = rgba(brightRgb, 0.38); ctx.lineWidth = 2; ctx.shadowColor = colorHex; ctx.shadowBlur = 12; ctx.stroke();
    ctx.restore();
  }
  for (const [cx, cy] of [[46, 46], [w - 46, 46], [46, h - 46], [w - 46, h - 46]]) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, glowEnabled ? 8 : 6, 0, Math.PI * 2);
    ctx.fillStyle = glowEnabled ? rgbCss(coreRgb) : rgba(baseRgb, 0.45);
    if (glowEnabled) { ctx.shadowColor = colorHex; ctx.shadowBlur = 22; }
    ctx.fill();
    ctx.restore();
  }
  const px = fitFontSize(ctx, text, w - 130, 120, 40, '900');
  ctx.font = `900 ${px}px "Arial Black", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.save();
  if (glowEnabled) {
    for (const [sc, sb, fs] of [[colorHex, 52, rgba(baseRgb, 0.9)], [colorHex, 28, rgbCss(baseRgb)], [rgbCss(brightRgb), 14, rgbCss(brightRgb)], ['#ffffff', 5, '#ffffff']] as const) {
      ctx.shadowColor = sc; ctx.shadowBlur = sb; ctx.fillStyle = fs; ctx.fillText(text, w / 2, h / 2 + 2);
    }
  } else {
    ctx.fillStyle = rgba(brightRgb, 0.72); ctx.fillText(text, w / 2, h / 2 + 2);
  }
  ctx.restore();
}

export function paintNeonCtaCanvas(canvas: HTMLCanvasElement, channelName: string, glowEnabled = true): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const ch = normalizeNeonChannelName(channelName);
  ctx.clearRect(0, 0, w, h);
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#1e0826'); bg.addColorStop(0.5, '#0b0614'); bg.addColorStop(1, '#220b1f');
  drawRoundedRect(ctx, 8, 8, w - 16, h - 16, 30); ctx.fillStyle = bg; ctx.fill();
  if (glowEnabled) {
    ctx.save(); drawRoundedRect(ctx, 14, 14, w - 28, h - 28, 24); ctx.clip();
    const radial = ctx.createRadialGradient(w * 0.5, h * 0.55, 22, w * 0.5, h * 0.55, w * 0.5);
    radial.addColorStop(0, 'rgba(255, 43, 214, 0.32)'); radial.addColorStop(0.5, 'rgba(245, 158, 11, 0.14)'); radial.addColorStop(1, 'rgba(255, 43, 214, 0.02)');
    ctx.fillStyle = radial; ctx.fillRect(0, 0, w, h); ctx.restore();
  }
  ctx.save(); drawRoundedRect(ctx, 14, 14, w - 28, h - 28, 24); ctx.clip();
  ctx.fillStyle = glowEnabled ? 'rgba(255, 43, 214, 0.06)' : 'rgba(255, 43, 214, 0.025)';
  for (let y = 14; y < h - 14; y += 8) ctx.fillRect(14, y, w - 28, 2);
  ctx.restore();
  ctx.save(); drawRoundedRect(ctx, 18, 18, w - 36, h - 36, 22);
  if (glowEnabled) {
    for (const [color, lw, blur] of [['rgba(255, 43, 214, 0.55)', 22, 40], ['#ff2bd6', 10, 24], ['#fff0fc', 4, 10]] as const) {
      ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.shadowColor = lw === 4 ? '#ffffff' : '#ff2bd6'; ctx.shadowBlur = blur; ctx.stroke();
    }
  } else {
    ctx.strokeStyle = 'rgba(255, 43, 214, 0.45)'; ctx.lineWidth = 7; ctx.stroke();
  }
  ctx.restore();
  const topPx = fitFontSize(ctx, NEON_CTA_HEADLINE, w - 136, 46, 24, '900');
  ctx.font = `900 ${topPx}px "Arial Black", "Segoe UI", system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.save();
  if (glowEnabled) {
    ctx.shadowColor = '#ff2bd6'; ctx.shadowBlur = 32; ctx.fillStyle = '#f472b6'; ctx.fillText(NEON_CTA_HEADLINE, w / 2, h * 0.36);
    ctx.shadowColor = '#ffffff'; ctx.shadowBlur = 6; ctx.fillStyle = '#fff5fb'; ctx.fillText(NEON_CTA_HEADLINE, w / 2, h * 0.36);
  } else {
    ctx.fillStyle = 'rgba(244, 114, 182, 0.72)'; ctx.fillText(NEON_CTA_HEADLINE, w / 2, h * 0.36);
  }
  ctx.restore();
  ctx.save(); ctx.strokeStyle = '#fbbf24'; ctx.lineWidth = glowEnabled ? 4 : 2.5;
  if (glowEnabled) { ctx.shadowColor = '#f59e0b'; ctx.shadowBlur = 18; }
  ctx.beginPath(); ctx.moveTo(96, h * 0.53); ctx.lineTo(w - 96, h * 0.53); ctx.stroke(); ctx.restore();
  const chPx = fitFontSize(ctx, ch, w - 120, 80, 32, '900');
  ctx.font = `900 ${chPx}px "Arial Black", "Segoe UI", system-ui, sans-serif`;
  ctx.save();
  if (glowEnabled) {
    for (const [sc, sb, fs] of [['#f59e0b', 42, '#fbbf24'], ['#fde68a', 14, '#fef3c7'], ['#ffffff', 5, '#ffffff']] as const) {
      ctx.shadowColor = sc; ctx.shadowBlur = sb; ctx.fillStyle = fs; ctx.fillText(ch, w / 2, h * 0.74);
    }
  } else {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.72)'; ctx.fillText(ch, w / 2, h * 0.74);
  }
  ctx.restore();
}

export function createNeonHaloTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512; canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const w = canvas.width; const h = canvas.height;
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 22, w * 0.5, h * 0.5, w * 0.5);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.92)');
    grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.48)');
    grad.addColorStop(0.75, 'rgba(255, 255, 255, 0.14)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.save(); ctx.translate(w * 0.5, h * 0.5); ctx.scale(1, h / (w * 0.78)); ctx.translate(-w * 0.5, -h * 0.5);
    ctx.fillStyle = grad; ctx.fillRect(0, -h, w, h * 3); ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
