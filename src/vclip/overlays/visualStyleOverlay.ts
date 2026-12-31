import { DEFAULT_VCLIP_DIRECTOR_SETTINGS } from '../../sim/vclip/director.ts';
import type { VClipOverlayContext } from './atmosphere.ts';

let cachedGrainCanvas: HTMLCanvasElement | null = null;
function getGrainCanvas(): HTMLCanvasElement {
  if (cachedGrainCanvas) return cachedGrainCanvas;
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(128, 128);
    let s = 1337;
    for (let i = 0; i < img.data.length; i += 4) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const v = (s >>> 24) & 0xff;
      img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 28;
    }
    ctx.putImageData(img, 0, 0);
  }
  cachedGrainCanvas = c;
  return c;
}

/**
 * Baked signature visual style pass (Film 35mm, VHS 90s, Anime Soft, Watercolor, Noir)
 * plus dual-timeline flashback veil and subtle peak-moment lens flare sweep.
 */
export function drawVisualStyleFX(ov: VClipOverlayContext): void {
  const { ctx, width, height, config, frame, director } = ov;
  const style = director?.visualStyle ?? (config.director ?? DEFAULT_VCLIP_DIRECTOR_SETTINGS).visualStyle;

  if (style === 'film_35mm') {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 196, 128, 0.08)';
    ctx.fillRect(0, 0, width, height);
    const leak = ctx.createRadialGradient(width * 0.06, height * 0.25, 10, width * 0.06, height * 0.25, width * 0.42);
    leak.addColorStop(0, 'rgba(255, 138, 60, 0.26)');
    leak.addColorStop(1, 'rgba(255, 138, 60, 0)');
    ctx.fillStyle = leak; ctx.fillRect(0, 0, width, height);
    const pat = ctx.createPattern(getGrainCanvas(), 'repeat');
    if (pat) {
      ctx.globalAlpha = 0.52;
      ctx.translate((Math.floor(frame.timeSec * 24) * 37) % 128, (Math.floor(frame.timeSec * 24) * 53) % 128);
      ctx.fillStyle = pat; ctx.fillRect(-128, -128, width + 256, height + 256);
    }
    ctx.restore();
  } else if (style === 'vhs_90s') {
    ctx.save();
    ctx.fillStyle = 'rgba(90, 140, 210, 0.08)';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    for (let y = 0; y < height; y += 4) ctx.fillRect(0, y, width, 1);
    const bandY = ((frame.timeSec * 140) % height);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.fillRect(0, bandY, width, 14);
    ctx.font = `600 ${Math.round(Math.min(width, height) * 0.024)}px "JetBrains Mono", monospace`;
    ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
    const mm = String(Math.floor(frame.timeSec / 60)).padStart(2, '0');
    const ss = String(Math.floor(frame.timeSec % 60)).padStart(2, '0');
    ctx.fillText(`PLAY  ${mm}:${ss}`, width * 0.055, ov.barH + height * 0.06);
    ctx.restore();
  } else if (style === 'anime_soft') {
    ctx.save();
    const bloom = ctx.createLinearGradient(0, 0, 0, height);
    bloom.addColorStop(0, 'rgba(255, 224, 240, 0.16)');
    bloom.addColorStop(0.45, 'rgba(186, 230, 253, 0.06)');
    bloom.addColorStop(1, 'rgba(15, 23, 42, 0.05)');
    ctx.fillStyle = bloom; ctx.fillRect(0, 0, width, height);
    ctx.restore();
  } else if (style === 'watercolor_pastel') {
    ctx.save();
    ctx.fillStyle = 'rgba(255, 240, 220, 0.14)';
    ctx.fillRect(0, 0, width, height);
    const pat = ctx.createPattern(getGrainCanvas(), 'repeat');
    if (pat) { ctx.globalAlpha = 0.28; ctx.fillStyle = pat; ctx.fillRect(0, 0, width, height); }
    ctx.restore();
  } else if (style === 'noir_film') {
    ctx.save();
    ctx.fillStyle = 'rgba(4, 6, 10, 0.22)';
    ctx.fillRect(0, 0, width, height);
    const nr = ctx.createRadialGradient(width * 0.5, height * 0.5, Math.min(width, height) * 0.18, width * 0.5, height * 0.5, Math.max(width, height) * 0.65);
    nr.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
    nr.addColorStop(1, 'rgba(0, 0, 0, 0.58)');
    ctx.fillStyle = nr;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }

  // Dual-timeline flashback memory veil (soft sepia border + subtle "MEMORI" tag)
  if (director && director.flashbackAlpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = director.flashbackAlpha;
    ctx.fillStyle = 'rgba(214, 186, 146, 0.24)';
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = 'rgba(255, 244, 224, 0.55)';
    ctx.lineWidth = 3;
    const inset = Math.round(Math.min(width, height) * 0.032);
    ctx.strokeRect(inset, ov.barH + inset, width - inset * 2, height - ov.barH * 2 - inset * 2);
    ctx.font = `600 ${Math.round(Math.min(width, height) * 0.022)}px "Inter", system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(255, 244, 224, 0.82)';
    ctx.textAlign = 'right';
    ctx.fillText('MEMORI', width - inset - 14, ov.barH + inset + 24);
    ctx.restore();
  }

  // Once-per-song warm lens flare sweep
  if (director && director.microEvent.flareSweep01 > 0.02) {
    const f = director.microEvent.flareSweep01;
    ctx.save();
    const x = width * (0.15 + f * 0.7);
    const rg = ctx.createRadialGradient(x, height * 0.28, 6, x, height * 0.28, width * 0.34);
    rg.addColorStop(0, `rgba(255, 222, 160, ${(f * 0.28).toFixed(3)})`);
    rg.addColorStop(1, 'rgba(255, 180, 90, 0)');
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
  }
}
