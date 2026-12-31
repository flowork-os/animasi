import * as THREE from 'three';
import type { AdBillboardItem } from '../../sim/adBillboards.ts';
import type { VClipDiegeticTint } from '../../sim/vclip/sponsor.ts';

function wrapCentered(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
      if (lines.length >= maxLines - 1) break;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines.slice(0, maxLines);
}

export interface RenderedAdTexture {
  texture: THREE.CanvasTexture;
  canvas: HTMLCanvasElement;
  dispose: () => void;
}

/**
 * Draws a crisp diegetic MV ad surface (text or loaded image bitmap) with a
 * subtle mood-matched color tint and lightbox bezel border.
 */
export function renderDiegeticAdTexture(
  item: AdBillboardItem,
  tint: VClipDiegeticTint,
  widthPx: number,
  heightPx: number,
  image?: HTMLImageElement | null,
): RenderedAdTexture {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = item.bgColor || '#0f172a';
  ctx.fillRect(0, 0, widthPx, heightPx);

  if (image && image.naturalWidth > 0 && image.naturalHeight > 0) {
    const srcRatio = image.naturalWidth / image.naturalHeight;
    const dstRatio = widthPx / heightPx;
    let dw = widthPx;
    let dh = heightPx;
    let dx = 0;
    let dy = 0;
    if (item.fitMode === 'contain') {
      if (srcRatio > dstRatio) {
        dh = widthPx / srcRatio;
        dy = (heightPx - dh) * 0.5;
      } else {
        dw = heightPx * srcRatio;
        dx = (widthPx - dw) * 0.5;
      }
    } else {
      if (srcRatio > dstRatio) {
        dw = heightPx * srcRatio;
        dx = (widthPx - dw) * 0.5;
      } else {
        dh = widthPx / srcRatio;
        dy = (heightPx - dh) * 0.5;
      }
    }
    ctx.drawImage(image, dx, dy, dw, dh);
  } else {
    // Rich typographic gradient background for text/fallback ads
    const grad = ctx.createLinearGradient(0, 0, widthPx, heightPx);
    grad.addColorStop(0, item.bgColor || '#0f172a');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, widthPx, heightPx);

    const isTall = heightPx > widthPx * 1.1;
    const isWideBanner = widthPx >= heightPx * 1.9;

    if (isWideBanner) {
      const padX = Math.round(heightPx * 0.14);
      const accentHex = item.frameColor || tint.borderHex;
      const barW = Math.max(8, Math.round(heightPx * 0.024));
      ctx.fillStyle = accentHex;
      ctx.fillRect(padX, Math.round(heightPx * 0.24), barW, Math.round(heightPx * 0.52));

      const textX = padX + barW + Math.round(heightPx * 0.08);
      const maxTextW = Math.max(160, widthPx - textX - padX);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';

      const eyebrowSize = Math.max(18, Math.round(heightPx * 0.055));
      ctx.font = `700 ${eyebrowSize}px "Inter", system-ui, sans-serif`;
      ctx.fillStyle = accentHex;
      ctx.fillText('PARTNER', textX, heightPx * 0.3, maxTextW);

      const titleSize = Math.max(36, Math.round(heightPx * 0.165));
      ctx.font = `800 ${titleSize}px "Inter", system-ui, sans-serif`;
      ctx.fillStyle = item.textColor || '#ffffff';
      ctx.fillText(item.text || 'ADVERTISE HERE', textX, heightPx * 0.52, maxTextW);

      if (item.subtext.trim()) {
        const subSize = Math.max(18, Math.round(heightPx * 0.062));
        ctx.font = `500 ${subSize}px "Inter", system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(226,232,240,0.88)';
        ctx.fillText(item.subtext.trim(), textX, heightPx * 0.72, maxTextW);
      }
    } else {
      const pad = Math.round(Math.min(widthPx, heightPx) * 0.11);
      const maxW = widthPx - pad * 2;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      // Subtle sponsor eyebrow badge
      const eyebrowSize = Math.max(12, Math.round(Math.min(widthPx, heightPx) * 0.048));
      ctx.font = `700 ${eyebrowSize}px "Inter", system-ui, sans-serif`;
      ctx.fillStyle = item.frameColor || tint.borderHex;
      ctx.fillText('PARTNER', widthPx * 0.5, isTall ? heightPx * 0.22 : heightPx * 0.2);

      const titleSize = Math.max(18, Math.round(Math.min(widthPx, heightPx) * (isTall ? 0.095 : 0.145)));
      ctx.font = `800 ${titleSize}px "Inter", system-ui, sans-serif`;
      ctx.fillStyle = item.textColor || '#ffffff';
      const titleLines = wrapCentered(ctx, item.text || 'ADVERTISE HERE', maxW, 2);
      const lineH = titleSize * 1.2;
      const titleStartY = heightPx * 0.48 - ((titleLines.length - 1) * lineH) * 0.5;
      titleLines.forEach((ln, idx) => ctx.fillText(ln, widthPx * 0.5, titleStartY + idx * lineH, maxW));

      if (item.subtext.trim()) {
        const subSize = Math.max(12, Math.round(Math.min(widthPx, heightPx) * 0.052));
        ctx.font = `500 ${subSize}px "Inter", system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(226,232,240,0.88)';
        const subLines = wrapCentered(ctx, item.subtext, maxW, 2);
        const subStartY = heightPx * 0.74;
        subLines.forEach((ln, idx) => ctx.fillText(ln, widthPx * 0.5, subStartY + idx * subSize * 1.24, maxW));
      }
    }
  }

  // Mood-matched ambient wash so diegetic ads blend into rain/sunset/neon grading
  ctx.fillStyle = tint.tintHex;
  ctx.globalAlpha = tint.tintStrength;
  ctx.fillRect(0, 0, widthPx, heightPx);
  ctx.globalAlpha = 1;

  // Crisp glowing lightbox inner bezel
  const border = Math.max(3, Math.round(Math.min(widthPx, heightPx) * 0.018));
  ctx.strokeStyle = item.frameColor || tint.borderHex;
  ctx.lineWidth = border;
  ctx.strokeRect(border * 0.5, border * 0.5, widthPx - border, heightPx - border);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  return {
    texture,
    canvas,
    dispose: () => texture.dispose(),
  };
}
