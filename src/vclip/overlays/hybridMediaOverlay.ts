import type { VClipOverlayContext } from './atmosphere.ts';

const imageCache = new Map<string, HTMLImageElement>();

function getCachedImage(dataUrl: string): HTMLImageElement | null {
  if (!dataUrl || !dataUrl.startsWith('data:image/')) return null;
  let img = imageCache.get(dataUrl);
  if (!img) {
    img = new Image();
    img.src = dataUrl;
    if (imageCache.size > 16) {
      const oldest = imageCache.keys().next().value;
      if (oldest) imageCache.delete(oldest);
    }
    imageCache.set(dataUrl, img);
  }
  return img.complete && img.naturalWidth > 0 && img.naturalHeight > 0 ? img : null;
}

function drawCoverImage(ctx: CanvasRenderingContext2D, img: HTMLImageElement, x: number, y: number, w: number, h: number, radius: number): void {
  const srcAspect = img.naturalWidth / Math.max(1, img.naturalHeight);
  const dstAspect = w / Math.max(1, h);
  let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
  if (srcAspect > dstAspect) { sw = img.naturalHeight * dstAspect; sx = (img.naturalWidth - sw) * 0.5; }
  else { sh = img.naturalWidth / dstAspect; sy = (img.naturalHeight - sh) * 0.5; }
  ctx.save(); ctx.beginPath(); ctx.roundRect(x, y, w, h, radius); ctx.clip();
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h); ctx.restore();
}

export function drawHybridMediaOverlay(ov: VClipOverlayContext): void {
  const media = ov.config.hybridMedia;
  if (!media) return;
  const { ctx, width, height, barH, isPortrait, frame } = ov;
  const fadeMul = Math.max(0, 1 - frame.fadeBlack01 * 0.9);
  if (fadeMul <= 0.04) return;
  const pad = Math.round(Math.min(width, height) * (isPortrait ? 0.042 : 0.032));

  if (media.logoDataUrl) {
    const logoImg = getCachedImage(media.logoDataUrl);
    if (logoImg) {
      const maxH = Math.round(Math.min(width, height) * (isPortrait ? 0.056 : 0.064));
      const maxW = Math.round(width * (isPortrait ? 0.24 : 0.14));
      const natAspect = logoImg.naturalWidth / Math.max(1, logoImg.naturalHeight);
      let drawW = maxH * natAspect, drawH = maxH;
      if (drawW > maxW) { drawW = maxW; drawH = maxW / Math.max(0.1, natAspect); }
      const corner = media.logoCorner ?? 'top_right';
      const x = corner === 'top_left' ? pad : width - pad - drawW;
      const y = corner === 'bottom_right' ? height - barH - pad - drawH : barH + pad;
      ctx.save(); ctx.globalAlpha = fadeMul * Math.min(1, Math.max(0.2, media.logoOpacity ?? 0.85));
      ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 8; ctx.drawImage(logoImg, x, y, drawW, drawH); ctx.restore();
    }
  }
  if (media.coverDataUrl && media.showCoverCard !== false) {
    const coverImg = getCachedImage(media.coverDataUrl);
    if (coverImg) {
      const size = Math.round(Math.min(width, height) * (isPortrait ? 0.125 : 0.13));
      const x = pad, y = height - barH - pad - size, radius = Math.max(6, Math.round(size * 0.12));
      ctx.save(); ctx.globalAlpha = fadeMul * 0.94; ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 4;
      ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.roundRect(x, y, size, size, radius); ctx.fill(); ctx.restore();
      ctx.save(); ctx.globalAlpha = fadeMul * 0.96; drawCoverImage(ctx, coverImg, x, y, size, size, radius);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.roundRect(x, y, size, size, radius); ctx.stroke(); ctx.restore();
    }
  }
}
