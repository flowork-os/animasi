import type { BattleGameHudLayout } from '../../sim/battleHud.ts';
import { drawChamferRect, drawRoundedRect } from './canvasPrimitives.ts';
import type { BattleCanvasHudData } from './types.ts';

export function drawBattleTopAndCompass(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  bh: BattleCanvasHudData,
  g: BattleGameHudLayout,
): void {
  const gs = g.scale;
  const hpClamped = Math.max(0, Math.min(100, Math.round(bh.hpPct)));
  const ghostClamped = Math.max(hpClamped, Math.min(100, Math.round(bh.ghostHpPct ?? hpClamped)));
  const hpColor = hpClamped > 55 ? '#10b981' : hpClamped > 25 ? '#f59e0b' : '#ef4444';
  const rawUser = bh.username.trim();
  const displayUser = rawUser ? rawUser.toUpperCase() : 'PLAYER';
  const modeTag =
    bh.mode === 'chase'
      ? 'CHASE'
      : bh.mode === 'boss'
        ? 'BOSS'
        : bh.mode === 'derby'
          ? 'DERBY'
          : bh.mode === 'koth'
            ? 'ZONE'
            : `W${Math.max(1, bh.wave)}`;

  if (hpClamped <= 30) {
    const vig = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
    vig.addColorStop(0, 'rgba(239, 68, 68, 0)');
    vig.addColorStop(1, `rgba(239, 68, 68, ${hpClamped <= 15 ? 0.52 : 0.32})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, w, h);
  }

  const padInner = Math.round(22 * gs);
  ctx.shadowColor = 'rgba(0,0,0,0.58)';
  ctx.shadowBlur = Math.round(18 * gs);
  drawChamferRect(ctx, g.topBarX, g.topBarY, g.topBarW, g.topBarH, Math.round(18 * gs));
  ctx.fillStyle = 'rgba(8, 13, 22, 0.88)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(1.5, Math.round(3 * gs));
  ctx.strokeStyle = hpClamped > 25 ? 'rgba(148, 163, 184, 0.44)' : 'rgba(244, 63, 94, 0.92)';
  ctx.stroke();

  const rowY = g.topBarY + g.topBarH * 0.34;
  const tagFont = Math.max(11, Math.round(g.topBarH * 0.24));
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = `900 ${Math.max(10, Math.round(tagFont * 0.8))}px monospace`;
  const mPad = Math.round(12 * gs);
  const mW = ctx.measureText(modeTag).width + mPad * 2;
  const mH = Math.round(tagFont * 1.15);
  drawRoundedRect(ctx, g.topBarX + padInner, rowY - mH / 2, mW, mH, Math.round(5 * gs));
  ctx.fillStyle =
    bh.mode === 'boss'
      ? 'rgba(190,18,60,0.88)'
      : bh.mode === 'chase'
        ? 'rgba(180,83,9,0.88)'
        : bh.mode === 'derby'
          ? 'rgba(162,28,175,0.88)'
          : bh.mode === 'koth'
            ? 'rgba(5,150,105,0.88)'
            : 'rgba(30,41,59,0.94)';
  ctx.fill();
  ctx.lineWidth = Math.max(1, Math.round(1.5 * gs));
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.stroke();
  ctx.fillStyle = '#ffe4e6';
  ctx.textAlign = 'center';
  ctx.fillText(modeTag, g.topBarX + padInner + mW / 2, rowY + 0.5);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.font = `900 ${tagFont}px sans-serif`;
  const userX = g.topBarX + padInner + mW + Math.round(12 * gs);
  ctx.fillText(`@${displayUser}`, userX, rowY, g.topBarW * 0.44);

  const statFont = Math.max(11, Math.round(g.topBarH * 0.23));
  ctx.textAlign = 'right';
  ctx.font = `900 ${statFont}px monospace`;
  ctx.fillStyle = '#fde68a';
  ctx.fillText(`KO ${bh.kills}   |   ALIVE ${bh.enemiesLeft}`, g.topBarX + g.topBarW - padInner, rowY, g.topBarW * 0.46);

  const hpTrackX = g.topBarX + padInner;
  const hpTrackY = g.topBarY + g.topBarH * 0.65;
  const hpTrackW = g.topBarW - padInner * 2;
  const hpTrackH = Math.max(10, Math.round(g.topBarH * 0.22));
  drawRoundedRect(ctx, hpTrackX, hpTrackY, hpTrackW, hpTrackH, Math.round(4 * gs));
  ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
  ctx.fill();
  ctx.lineWidth = Math.max(1, Math.round(1.5 * gs));
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.72)';
  ctx.stroke();

  if (ghostClamped > hpClamped) {
    const gw = Math.max(hpTrackH, Math.round((hpTrackW * ghostClamped) / 100));
    drawRoundedRect(ctx, hpTrackX, hpTrackY, gw, hpTrackH, Math.round(4 * gs));
    ctx.fillStyle = 'rgba(253, 186, 116, 0.78)';
    ctx.fill();
  }
  if (hpClamped > 0) {
    const fw = Math.max(hpTrackH, Math.round((hpTrackW * hpClamped) / 100));
    drawRoundedRect(ctx, hpTrackX, hpTrackY, fw, hpTrackH, Math.round(4 * gs));
    ctx.fillStyle = hpColor;
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.max(9, Math.round(hpTrackH * 0.72))}px monospace`;
  ctx.textAlign = 'left';
  ctx.fillText('HP', hpTrackX + Math.round(10 * gs), hpTrackY + hpTrackH / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.fillText(`${hpClamped}%`, hpTrackX + hpTrackW - Math.round(10 * gs), hpTrackY + hpTrackH / 2 + 0.5);

  const cW = Math.round(210 * gs);
  const cH = Math.round(26 * gs);
  const cX = w / 2 - cW / 2;
  drawChamferRect(ctx, cX, g.compassY, cW, cH, Math.round(8 * gs));
  ctx.fillStyle = 'rgba(8, 13, 22, 0.80)';
  ctx.fill();
  ctx.lineWidth = Math.max(1, Math.round(1.5 * gs));
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.max(10, Math.round(15 * gs))}px monospace`;
  ctx.fillStyle = '#fde047';
  const cDeg = String(bh.compassDeg ?? 0).padStart(3, '0');
  ctx.fillText(`W  ·  ${bh.compassLabel ?? 'N'} ${cDeg}°  ·  E`, w / 2, g.compassY + cH / 2 + 0.5);
}
