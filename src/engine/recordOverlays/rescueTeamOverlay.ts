import type { RescueTeamHudSnapshot } from '../../sim/rescueTeam/index.ts';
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

export function drawRescueTeamOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hud: RescueTeamHudSnapshot,
  isPortrait: boolean,
): void {
  const s = Math.min(w, h) / 720;
  ctx.save();

  const boardW = (isPortrait ? 250 : 280) * s;
  const rowH = 24 * s;
  const bx = 18 * s;
  const by = 18 * s;
  const bh = (62 + hud.units.length * rowH) * s;
  ctx.fillStyle = 'rgba(10, 14, 24, 0.84)';
  roundRect(ctx, bx, by, boardW, bh, 12 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(248, 113, 113, 0.6)';
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke();

  ctx.fillStyle = '#fca5a5';
  ctx.font = `900 ${Math.round(12.5 * s)}px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(hud.actLabel, bx + 12 * s, by + 18 * s);

  hud.units.forEach((u, idx) => {
    const ry = by + (40 + idx * rowH) * s;
    if (u.isFirst) {
      ctx.fillStyle = 'rgba(16, 185, 129, 0.22)';
      roundRect(ctx, bx + 6 * s, ry - 9 * s, boardW - 12 * s, rowH - 3 * s, 6 * s);
      ctx.fill();
    }
    ctx.fillStyle = u.colorHex;
    ctx.beginPath();
    ctx.arc(bx + 18 * s, ry + 1 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${Math.round(11.5 * s)}px system-ui, sans-serif`;
    ctx.fillText(u.label, bx + 30 * s, ry + 1 * s);

    ctx.textAlign = 'right';
    ctx.fillStyle = u.isFirst ? '#fde047' : u.arrived ? '#34d399' : '#64748b';
    ctx.font = `900 ${Math.round(10 * s)}px system-ui, sans-serif`;
    ctx.fillText(u.isFirst ? 'NO.1' : u.arrived ? 'TIBA' : '...', bx + boardW - 12 * s, ry + 1 * s);
    ctx.textAlign = 'left';
  });

  const statY = by + bh - 14 * s;
  ctx.font = `900 ${Math.round(11 * s)}px system-ui, sans-serif`;
  ctx.fillStyle = '#fdba74';
  ctx.fillText(`API ${hud.firePct}%`, bx + 12 * s, statY);
  ctx.fillStyle = '#67e8f9';
  ctx.textAlign = 'right';
  ctx.fillText(`CUCI ${hud.washPct}%`, bx + boardW - 12 * s, statY);
  ctx.textAlign = 'left';

  if (hud.guessPrompt) {
    drawGuessPromptOverlay(ctx, w, h, hud.guessPrompt, isPortrait);
  } else if (hud.countdownValue > 0 || hud.calloutText) {
    const label = hud.countdownValue > 0 ? String(hud.countdownValue) : hud.calloutText;
    const isNum = hud.countdownValue > 0;
    ctx.textAlign = 'center';
    ctx.font = `900 ${Math.round((isNum ? 88 : isPortrait ? 30 : 40) * s)}px system-ui, sans-serif`;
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
