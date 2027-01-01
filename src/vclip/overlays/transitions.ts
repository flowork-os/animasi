import { DEFAULT_VCLIP_DIRECTOR_SETTINGS } from '../../sim/vclip/director.ts';
import type { VClipOverlayContext } from './atmosphere.ts';

/**
 * Renders the active per-song transition across segment boundaries:
 * dip_black, light_leak, shutter_flash, whip_blur, cross_dissolve, zoom_blur, film_burn, glitch_soft.
 */
export function drawTransitionFX({ ctx, width, height, config, frame, director }: VClipOverlayContext): void {
  const amt = frame.fadeBlack01;
  if (amt <= 0.005) return;
  const style = director?.transitionStyle ?? (config.director ?? DEFAULT_VCLIP_DIRECTOR_SETTINGS).transitionStyle;
  ctx.save();
  if (style === 'light_leak') {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, `rgba(255, 168, 76, ${(amt * 0.92).toFixed(3)})`);
    grad.addColorStop(0.55, `rgba(244, 114, 182, ${(amt * 0.65).toFixed(3)})`);
    grad.addColorStop(1, `rgba(12, 10, 18, ${(amt * 0.85).toFixed(3)})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  } else if (style === 'shutter_flash') {
    ctx.fillStyle = `rgba(255, 250, 240, ${(amt * 0.88).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  } else if (style === 'whip_blur') {
    ctx.fillStyle = `rgba(16, 20, 30, ${(amt * 0.72).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = `rgba(248, 250, 252, ${(amt * 0.14).toFixed(3)})`;
    for (let i = 0; i < 6; i++) ctx.fillRect(0, (i / 6) * height, width, 6);
  } else if (style === 'cross_dissolve') {
    ctx.fillStyle = `rgba(15, 20, 30, ${(amt * 0.48).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  } else if (style === 'zoom_blur') {
    const g = ctx.createRadialGradient(width * 0.5, height * 0.5, width * 0.08 * (1 - amt), width * 0.5, height * 0.5, Math.max(width, height) * 0.72);
    g.addColorStop(0, `rgba(255, 255, 255, ${(amt * 0.25).toFixed(3)})`);
    g.addColorStop(1, `rgba(6, 9, 16, ${(amt * 0.85).toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  } else if (style === 'film_burn') {
    const g = ctx.createRadialGradient(width * 0.82, height * 0.28, 12, width * 0.5, height * 0.5, Math.max(width, height) * 0.9);
    g.addColorStop(0, `rgba(254, 240, 138, ${(amt * 0.9).toFixed(3)})`);
    g.addColorStop(0.35, `rgba(249, 115, 22, ${(amt * 0.78).toFixed(3)})`);
    g.addColorStop(0.7, `rgba(153, 27, 27, ${(amt * 0.55).toFixed(3)})`);
    g.addColorStop(1, `rgba(10, 8, 12, ${(amt * 0.82).toFixed(3)})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  } else if (style === 'glitch_soft') {
    ctx.fillStyle = `rgba(12, 16, 28, ${(amt * 0.58).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    const bandH = Math.max(8, Math.round(height * 0.04));
    for (let i = 0; i < 8; i++) {
      const y = ((i * 97 + Math.round(amt * 120)) % Math.max(1, height - bandH));
      ctx.fillStyle = i % 2 === 0
        ? `rgba(56, 189, 248, ${(amt * 0.28).toFixed(3)})`
        : `rgba(244, 114, 182, ${(amt * 0.24).toFixed(3)})`;
      ctx.fillRect(0, y, width, bandH);
    }
  } else {
    ctx.fillStyle = `rgba(4, 5, 8, ${amt.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}
