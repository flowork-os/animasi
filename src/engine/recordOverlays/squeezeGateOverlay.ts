import type { SqueezeGateHudSnapshot } from '../../sim/squeezeGate/index.ts';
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

export function drawSqueezeGateOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hud: SqueezeGateHudSnapshot,
  isPortrait: boolean,
): void {
  const s = Math.min(w, h) / 720;
  ctx.save();

  // Top-left live pass/fail checklist card
  const boardW = (isPortrait ? 248 : 280) * s;
  const rowH = 24 * s;
  const bx = 18 * s;
  const by = 18 * s;
  const bh = (38 + hud.checklist.length * rowH) * s;
  ctx.fillStyle = 'rgba(10, 14, 24, 0.82)';
  roundRect(ctx, bx, by, boardW, bh, 12 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke();

  ctx.fillStyle = '#38bdf8';
  ctx.font = `900 ${Math.round(13.5 * s)}px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(hud.lang === 'id' ? 'BISA LEWAT?' : 'WILL IT FIT?', bx + 12 * s, by + 18 * s);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`${hud.gapWidthM.toFixed(1)}×${hud.gapHeightM.toFixed(1)}m`, bx + boardW - 12 * s, by + 18 * s);
  ctx.textAlign = 'left';

  hud.checklist.forEach((item, idx) => {
    const ry = by + (38 + idx * rowH) * s;
    if (item.active) {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
      roundRect(ctx, bx + 6 * s, ry - 9 * s, boardW - 12 * s, rowH - 3 * s, 6 * s);
      ctx.fill();
    }
    ctx.fillStyle = item.colorHex;
    ctx.beginPath();
    ctx.arc(bx + 18 * s, ry + 1 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${Math.round(11.5 * s)}px system-ui, sans-serif`;
    ctx.fillText(item.label.length > 15 ? `${item.label.slice(0, 14)}…` : item.label, bx + 30 * s, ry + 1 * s);

    const badge = item.result === 'pass' ? 'LOLOS' : item.result === 'fail' ? 'GAGAL' : item.active ? 'JALAN' : '...';
    const badgeCol = item.result === 'pass' ? '#22c55e' : item.result === 'fail' ? '#ef4444' : item.active ? '#facc15' : '#64748b';
    ctx.fillStyle = badgeCol;
    ctx.textAlign = 'right';
    ctx.font = `900 ${Math.round(10 * s)}px system-ui, sans-serif`;
    ctx.fillText(badge, bx + boardW - 12 * s, ry + 1 * s);
    ctx.textAlign = 'left';
  });

  if (hud.slowMoActive) {
    const sx = w - 208 * s;
    const sy = 22 * s;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.92)';
    roundRect(ctx, sx, sy, 186 * s, 38 * s, 10 * s);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.round(14.5 * s)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('SLOW-MO 0.36×', sx + 93 * s, sy + 20 * s);
  }

  // Bottom pass/fail counter pill
  const cw = 210 * s;
  const cx = (w - cw) * 0.5;
  const cy = h - 54 * s;
  ctx.fillStyle = 'rgba(10, 14, 24, 0.84)';
  roundRect(ctx, cx, cy, cw, 36 * s, 18 * s);
  ctx.fill();
  ctx.font = `900 ${Math.round(13.5 * s)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#22c55e';
  ctx.fillText(`LOLOS ${hud.passCount}`, cx + cw * 0.28, cy + 18 * s);
  ctx.fillStyle = '#ef4444';
  ctx.fillText(`GAGAL ${hud.failCount}`, cx + cw * 0.72, cy + 18 * s);

  if (hud.guessPrompt) {
    drawGuessPromptOverlay(ctx, w, h, hud.guessPrompt, isPortrait);
  } else if (hud.countdownValue > 0 || hud.calloutText) {
    const label = hud.countdownValue > 0 ? String(hud.countdownValue) : (hud.calloutText ?? '');
    const isNum = hud.countdownValue > 0;
    ctx.textAlign = 'center';
    ctx.font = `900 ${Math.round((isNum ? 88 : isPortrait ? 34 : 44) * s)}px system-ui, sans-serif`;
    const ly = isNum ? h * 0.16 : h * 0.18;
    ctx.lineWidth = Math.max(4, (isNum ? 9 : 7) * s);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeText(label, w * 0.5, ly);
    ctx.fillStyle = hud.calloutColor || '#facc15';
    ctx.fillText(label, w * 0.5, ly);
  }

  if (hud.endCta) {
    drawEndCtaOverlay(ctx, w, h, hud.endCta, isPortrait);
  }

  ctx.restore();
}
