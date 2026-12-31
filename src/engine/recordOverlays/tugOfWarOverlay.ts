import type { TugHudSnapshot } from '../../sim/tugOfWar/index.ts';
import { drawEndCtaOverlay, drawGuessPromptOverlay } from './engagementOverlay.ts';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawTugOfWarOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hud: TugHudSnapshot,
  isPortrait: boolean,
): void {
  const s = Math.min(w, h) / 720;
  ctx.save();

  // Top-center power balance bar
  const barW = (isPortrait ? 310 : 480) * s;
  const barH = 54 * s;
  const barX = (w - barW) * 0.5;
  const barY = 18 * s;
  ctx.fillStyle = 'rgba(10, 14, 24, 0.84)';
  roundRect(ctx, barX, barY, barW, barH, 12 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke();

  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(12 * s)}px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.fillStyle = hud.left.colorHex;
  ctx.fillText(`${hud.left.label} (${hud.left.weightTons}t)`, barX + 12 * s, barY + 17 * s);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#facc15';
  ctx.font = `900 ${Math.round(10.5 * s)}px system-ui, sans-serif`;
  ctx.fillText(hud.stageLabel, barX + barW * 0.5, barY + 17 * s);

  ctx.textAlign = 'right';
  ctx.fillStyle = hud.right.colorHex;
  ctx.font = `800 ${Math.round(12 * s)}px system-ui, sans-serif`;
  ctx.fillText(`(${hud.right.weightTons}t) ${hud.right.label}`, barX + barW - 12 * s, barY + 17 * s);

  const trackX = barX + 12 * s;
  const trackY = barY + 32 * s;
  const trackW = barW - 24 * s;
  const trackH = 12 * s;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, trackX, trackY, trackW, trackH, 6 * s);
  ctx.fill();

  const splitX = trackX + trackW * (1 - hud.balance01);
  ctx.fillStyle = hud.left.colorHex;
  roundRect(ctx, trackX, trackY, Math.max(6 * s, splitX - trackX), trackH, 6 * s);
  ctx.fill();
  ctx.fillStyle = hud.right.colorHex;
  roundRect(ctx, splitX, trackY, Math.max(6 * s, trackX + trackW - splitX), trackH, 6 * s);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(splitX - 2 * s, trackY - 3 * s, 4 * s, trackH + 6 * s);

  if (hud.guessPrompt) {
    drawGuessPromptOverlay(ctx, w, h, hud.guessPrompt, isPortrait);
  } else if (hud.countdownValue > 0 || hud.calloutText) {
    const label = hud.countdownValue > 0 ? String(hud.countdownValue) : hud.calloutText;
    const isNum = hud.countdownValue > 0;
    ctx.textAlign = 'center';
    ctx.font = `900 ${Math.round((isNum ? 104 : isPortrait ? 30 : 40) * s)}px system-ui, sans-serif`;
    const cy = isNum ? h * 0.4 : h * 0.2;
    ctx.lineWidth = Math.max(4, (isNum ? 10 : 7) * s);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeText(label, w * 0.5, cy);
    ctx.fillStyle = hud.calloutColor || '#facc15';
    ctx.fillText(label, w * 0.5, cy);
  }

  if (hud.endCta) {
    drawEndCtaOverlay(ctx, w, h, hud.endCta, isPortrait);
  }

  ctx.restore();
}
