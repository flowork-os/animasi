import type { VClipOverlayContext } from './atmosphere.ts';

/**
 * Subtle warm flashback veil rendered whenever a solo cast (girl/boy) steps into
 * a mandatory memory_duo interlude scene. Pure Canvas2D — zero GPU allocation.
 */
export function drawDuoInterludeVeil({ ctx, width, height, barH, director, frame }: VClipOverlayContext): void {
  if (!director?.isDuoInterlude) return;
  const availH = height - barH * 2;
  if (availH <= 20) return;

  const edgeFade = Math.min(1, Math.min(frame.segmentProgress01, 1 - frame.segmentProgress01) / 0.12);
  const strength = Math.max(0.25, edgeFade);

  ctx.save();
  // Soft warm dreamy radial haze around edges (never washes out characters)
  const rad = ctx.createRadialGradient(
    width * 0.5, barH + availH * 0.5, Math.min(width, availH) * 0.24,
    width * 0.5, barH + availH * 0.5, Math.max(width, availH) * 0.68,
  );
  rad.addColorStop(0, 'rgba(255, 244, 224, 0)');
  rad.addColorStop(1, `rgba(253, 224, 171, ${(0.18 * strength).toFixed(3)})`);
  ctx.fillStyle = rad;
  ctx.fillRect(0, barH, width, availH);

  // Delicate inner memory hairline border
  const inset = Math.round(Math.min(width, availH) * 0.025);
  ctx.strokeStyle = `rgba(253, 230, 138, ${(0.28 * strength).toFixed(3)})`;
  ctx.lineWidth = Math.max(1, width * 0.0011);
  ctx.strokeRect(inset, barH + inset, width - inset * 2, availH - inset * 2);
  ctx.restore();
}
