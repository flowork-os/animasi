import type { AdBillboardItem } from '../../sim/adBillboards.ts';

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, maxLines = 3): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['PROMO'];
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const cand = cur ? `${cur} ${w}` : w;
    if (ctx.measureText(cand).width <= maxWidth) cur = cand;
    else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (cur && lines.length < maxLines) lines.push(cur);
  return lines;
}

export function paintTextAdCanvas(canvas: HTMLCanvasElement, item: AdBillboardItem): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  const isPortrait = h > w;
  const grad = ctx.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, item.bgColor);
  grad.addColorStop(1, '#020617');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const glow = ctx.createRadialGradient(w * 0.85, h * 0.15, 10, w * 0.85, h * 0.15, Math.max(w, h) * 0.65);
  glow.addColorStop(0, `${item.frameColor}55`);
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const stripeH = Math.max(10, Math.round(h * 0.032));
  ctx.fillStyle = item.frameColor;
  ctx.fillRect(0, 0, w, stripeH);
  ctx.fillRect(0, h - stripeH, w, stripeH);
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
    if (Math.max(...lines.map((l) => ctx.measureText(l).width)) <= maxTextW) break;
    fontSize -= 6;
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lineH = fontSize * 1.14;
  const subOffset = sub ? (isPortrait ? 52 : 56) : 0;
  const startY = h / 2 - ((lines.length - 1) * lineH) / 2 - subOffset * 0.45;
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = item.textColor;
  lines.forEach((line, idx) => ctx.fillText(line, w / 2, startY + idx * lineH));

  if (sub) {
    ctx.shadowBlur = 8;
    let subSize = isPortrait ? 30 : 38;
    let subLines: string[] = [];
    while (subSize >= 20) {
      ctx.font = `700 ${subSize}px system-ui, -apple-system, "Segoe UI", sans-serif`;
      subLines = wrapLines(ctx, sub.slice(0, 96), maxTextW, isPortrait ? 4 : 2);
      if (Math.max(...subLines.map((l) => ctx.measureText(l).width)) <= maxTextW) break;
      subSize -= 2;
    }
    ctx.fillStyle = item.frameColor;
    const subLineH = subSize * 1.24;
    const subStartY = Math.min(h - 54 - (subLines.length - 1) * subLineH, startY + (lines.length - 1) * lineH + lineH * 0.78);
    subLines.forEach((sLine, idx) => ctx.fillText(sLine, w / 2, subStartY + idx * subLineH));
  }
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
}

export function paintPlaceholderCanvas(canvas: HTMLCanvasElement, item: AdBillboardItem, label: string): void {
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

export function drawFittedImage(canvas: HTMLCanvasElement, img: HTMLImageElement, bg: string, fitMode: 'cover' | 'contain'): void {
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
  let dw = cw, dh = ch, dx = 0, dy = 0;
  if (fitMode === 'cover' ? iAspect > cAspect : iAspect <= cAspect) {
    dh = ch; dw = dh * iAspect; dx = (cw - dw) / 2;
  } else {
    dw = cw; dh = dw / iAspect; dy = (ch - dh) / 2;
  }
  ctx.drawImage(img, dx, dy, dw, dh);
}
