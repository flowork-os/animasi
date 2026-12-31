import type { EscapeRunHudSnapshot } from '../../sim/escapeRun/index.ts';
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

const STATUS_COLOR: Record<string, string> = {
  running: '#38bdf8',
  escaped: '#22c55e',
  crushed: '#ef4444',
};

export function drawEscapeRunOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hud: EscapeRunHudSnapshot,
  isPortrait: boolean,
): void {
  const s = Math.min(w, h) / 720;
  ctx.save();

  // Top-left standings panel
  const boardW = (isPortrait ? 250 : 285) * s;
  const rowH = 26 * s;
  const boardX = 18 * s;
  const boardY = 18 * s;
  const boardH = (36 + hud.standings.length * rowH) * s;
  ctx.fillStyle = 'rgba(10, 14, 24, 0.78)';
  roundRect(ctx, boardX, boardY, boardW, boardH, 12 * s);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = Math.max(1, 1.5 * s);
  ctx.stroke();

  ctx.fillStyle = '#f97316';
  ctx.font = `900 ${Math.round(14 * s)}px system-ui, sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('ESCAPE RUN', boardX + 12 * s, boardY + 18 * s);

  hud.standings.forEach((row, i) => {
    const ry = boardY + (36 + i * rowH) * s;
    if (row.isHero) {
      ctx.fillStyle = 'rgba(249, 115, 22, 0.2)';
      roundRect(ctx, boardX + 6 * s, ry - 10 * s, boardW - 12 * s, rowH - 3 * s, 6 * s);
      ctx.fill();
    }
    ctx.fillStyle = i === 0 ? '#facc15' : '#e2e8f0';
    ctx.font = `800 ${Math.round(12 * s)}px system-ui, sans-serif`;
    ctx.fillText(`#${row.rank}`, boardX + 12 * s, ry + 1 * s);

    ctx.fillStyle = row.colorHex;
    ctx.beginPath();
    ctx.arc(boardX + 42 * s, ry + 1 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${Math.round(11.5 * s)}px system-ui, sans-serif`;
    ctx.fillText(row.label.length > 13 ? `${row.label.slice(0, 12)}…` : row.label, boardX + 54 * s, ry + 1 * s);

    const statusLabel =
      hud.lang === 'id'
        ? row.status === 'escaped' ? 'SELAMAT' : row.status === 'crushed' ? 'KO' : 'LARI'
        : row.status.toUpperCase();
    ctx.fillStyle = STATUS_COLOR[row.status] ?? '#38bdf8';
    ctx.textAlign = 'right';
    ctx.font = `800 ${Math.round(10 * s)}px system-ui, sans-serif`;
    ctx.fillText(statusLabel, boardX + boardW - 12 * s, ry + 1 * s);
    ctx.textAlign = 'left';
  });

  if (hud.slowMoActive) {
    const bx = w - 210 * s;
    const by = 22 * s;
    ctx.fillStyle = 'rgba(239, 68, 68, 0.9)';
    roundRect(ctx, bx, by, 188 * s, 38 * s, 10 * s);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `900 ${Math.round(15 * s)}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('SLOW-MO 0.35×', bx + 94 * s, by + 20 * s);
  }

  // Bottom-left giant ball/boulder danger gap bar
  const barW = 248 * s;
  const barX = 18 * s;
  const barY = h - 66 * s;
  ctx.fillStyle = 'rgba(10, 14, 24, 0.8)';
  roundRect(ctx, barX, barY, barW, 46 * s, 10 * s);
  ctx.fill();
  ctx.fillStyle = '#e2e8f0';
  ctx.textAlign = 'left';
  ctx.font = `800 ${Math.round(11 * s)}px system-ui, sans-serif`;
  const threatLabel =
    hud.lang === 'id'
      ? hud.chaserKind === 'physics_ball' ? 'JARAK BOLA' : 'JARAK BATU'
      : hud.chaserKind === 'physics_ball' ? 'BALL GAP' : 'BOULDER GAP';
  ctx.fillText(`${threatLabel} · ${hud.chaserGapMeters}m`, barX + 12 * s, barY + 15 * s);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  roundRect(ctx, barX + 12 * s, barY + 26 * s, barW - 24 * s, 11 * s, 5 * s);
  ctx.fill();
  const fillW = Math.max(0.05, hud.chaserDanger01) * (barW - 24 * s);
  ctx.fillStyle = hud.chaserDanger01 > 0.7 ? '#ef4444' : hud.chaserDanger01 > 0.45 ? '#f97316' : '#22c55e';
  roundRect(ctx, barX + 12 * s, barY + 26 * s, fillW, 11 * s, 5 * s);
  ctx.fill();

  if (hud.guessPrompt) {
    drawGuessPromptOverlay(ctx, w, h, hud.guessPrompt, isPortrait);
  } else if (hud.countdownValue > 0 || hud.calloutText) {
    const label = hud.countdownValue > 0 ? String(hud.countdownValue) : hud.calloutText;
    const isNum = hud.countdownValue > 0;
    ctx.textAlign = 'center';
    ctx.font = `900 ${Math.round((isNum ? 108 : isPortrait ? 32 : 42) * s)}px system-ui, sans-serif`;
    const cy = isNum ? h * 0.42 : h * 0.16;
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
