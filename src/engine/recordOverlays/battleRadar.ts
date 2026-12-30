import type { BattleGameHudLayout } from '../../sim/battleHud.ts';
import { drawRoundedRect } from './canvasPrimitives.ts';
import type { BattleCanvasHudData } from './types.ts';

export function drawBattleRadarMinimap(
  ctx: CanvasRenderingContext2D,
  bh: BattleCanvasHudData,
  g: BattleGameHudLayout,
): void {
  const gs = g.scale;
  const rcx = g.radarX + g.radarSize / 2;
  const rcy = g.radarY + g.radarSize / 2;
  const rr = g.radarSize / 2 - Math.round(6 * gs);
  ctx.save();
  ctx.beginPath();
  ctx.arc(rcx, rcy, g.radarSize / 2, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(6, 14, 24, 0.88)';
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, Math.round(3 * gs));
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.62)';
  ctx.stroke();
  ctx.clip();

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.lineWidth = Math.max(1, Math.round(1.5 * gs));
  for (const frac of [0.33, 0.66, 1]) {
    ctx.beginPath();
    ctx.arc(rcx, rcy, rr * frac, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(rcx, rcy - rr);
  ctx.lineTo(rcx, rcy + rr);
  ctx.moveTo(rcx - rr, rcy);
  ctx.lineTo(rcx + rr, rcy);
  ctx.stroke();

  const sweepRad = (((bh.radarSweepDeg ?? 0) - 90) * Math.PI) / 180;
  ctx.beginPath();
  ctx.moveTo(rcx, rcy);
  ctx.arc(rcx, rcy, rr, sweepRad, sweepRad + Math.PI * 0.24);
  ctx.closePath();
  ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(rcx, rcy);
  ctx.lineTo(rcx + Math.cos(sweepRad) * rr, rcy + Math.sin(sweepRad) * rr);
  ctx.strokeStyle = 'rgba(125, 211, 252, 0.88)';
  ctx.lineWidth = Math.max(1.2, Math.round(2 * gs));
  ctx.stroke();

  for (const b of bh.minimapBlips ?? []) {
    const bx = rcx + b.nx * (rr - Math.round(6 * gs));
    const by = rcy + b.ny * (rr - Math.round(6 * gs));
    if (b.kind === 'hero') {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate(-(b.yawRad ?? 0));
      ctx.beginPath();
      ctx.moveTo(0, -10 * gs);
      ctx.lineTo(8 * gs, 9 * gs);
      ctx.lineTo(0, 4 * gs);
      ctx.lineTo(-8 * gs, 9 * gs);
      ctx.closePath();
      ctx.fillStyle = '#38bdf8';
      ctx.fill();
      ctx.lineWidth = Math.max(1, 2 * gs);
      ctx.strokeStyle = '#082f49';
      ctx.stroke();
      ctx.restore();
    } else if (b.kind === 'boss') {
      ctx.save();
      ctx.translate(bx, by);
      ctx.beginPath();
      ctx.arc(0, 0, 11 * gs, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(251,113,133,0.9)';
      ctx.lineWidth = Math.max(1, 2.2 * gs);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -9 * gs);
      ctx.lineTo(8 * gs, 0);
      ctx.lineTo(0, 9 * gs);
      ctx.lineTo(-8 * gs, 0);
      ctx.closePath();
      ctx.fillStyle = '#f43f5e';
      ctx.fill();
      ctx.restore();
    } else if (b.kind === 'airdrop') {
      const sAd = Math.round(12 * gs);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(bx - sAd / 2, by - sAd / 2, sAd, sAd);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = Math.max(1, 2 * gs);
      ctx.strokeRect(bx - sAd / 2, by - sAd / 2, sAd, sAd);
    } else if (b.kind === 'meteor') {
      ctx.beginPath();
      ctx.arc(bx, by, 8.5 * gs, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(239,68,68,0.28)';
      ctx.fill();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = Math.max(1, 2.2 * gs);
      ctx.stroke();
    } else if (b.kind === 'zone') {
      ctx.beginPath();
      ctx.arc(bx, by, 10 * gs, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(16,185,129,0.28)';
      ctx.fill();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = Math.max(1, 2.4 * gs);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(bx, by, (b.kind === 'monster' ? 6.5 : 5.2) * gs, 0, Math.PI * 2);
      ctx.fillStyle = b.kind === 'monster' ? '#f97316' : b.kind === 'gank' ? '#facc15' : '#ef4444';
      ctx.fill();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = Math.max(1, 1.5 * gs);
      ctx.stroke();
    }
  }

  ctx.fillStyle = '#bae6fd';
  ctx.font = `900 ${Math.max(9, Math.round(14 * gs))}px monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('N', rcx, g.radarY + Math.round(18 * gs));
  ctx.fillStyle = 'rgba(8, 15, 26, 0.85)';
  drawRoundedRect(ctx, rcx - Math.round(38 * gs), g.radarY + g.radarSize - Math.round(28 * gs), Math.round(76 * gs), Math.round(20 * gs), Math.round(5 * gs));
  ctx.fill();
  ctx.fillStyle = '#e0f2fe';
  ctx.font = `900 ${Math.max(8, Math.round(13 * gs))}px monospace`;
  ctx.fillText(bh.zoneCode ?? 'ARENA', rcx, g.radarY + g.radarSize - Math.round(18 * gs));
  ctx.restore();
}
