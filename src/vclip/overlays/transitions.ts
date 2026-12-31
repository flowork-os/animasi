import { DEFAULT_VCLIP_DIRECTOR_SETTINGS } from '../../sim/vclip/director.ts';
import type { VClipOverlayContext } from './atmosphere.ts';

/**
 * Renders the active per-song transition across segment boundaries:
 * dip_black, light_leak, shutter_flash, or whip_blur.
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
  } else {
    ctx.fillStyle = `rgba(4, 5, 8, ${amt.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
}
