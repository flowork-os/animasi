import type { BattleGameHudLayout } from '../../sim/battleHud.ts';
import { drawChamferRect, drawRoundedRect } from './canvasPrimitives.ts';
import type { BattleCanvasHudData } from './types.ts';

export function drawBattleFeedAndWeapon(
  ctx: CanvasRenderingContext2D,
  w: number,
  bh: BattleCanvasHudData,
  g: BattleGameHudLayout,
): void {
  const gs = g.scale;

  // Live Kill Feed (top-right, max 3 rows)
  const feed = (bh.killFeed ?? []).slice(0, 3);
  let fy = g.killFeedY;
  const kfH = Math.round(36 * gs);
  const kfGap = Math.round(8 * gs);
  const kfFont = Math.max(10, Math.round(17 * gs));
  for (const item of feed) {
    const txt = `${item.killer}  [${item.weaponTag}]  ${item.victim}`;
    ctx.font = `800 ${kfFont}px sans-serif`;
    const rowW = Math.min(g.killFeedW, ctx.measureText(txt).width + Math.round(28 * gs));
    const rx = g.killFeedX + g.killFeedW - rowW;
    drawChamferRect(ctx, rx, fy, rowW, kfH, Math.round(8 * gs));
    ctx.fillStyle = item.isBoss
      ? 'rgba(127,29,29,0.90)'
      : item.heroInvolved === 'killer'
        ? 'rgba(12,24,38,0.90)'
        : item.heroInvolved === 'victim'
          ? 'rgba(90,18,28,0.90)'
          : 'rgba(9,14,24,0.82)';
    ctx.fill();
    ctx.lineWidth = Math.max(1, Math.round(2 * gs));
    ctx.strokeStyle = item.isBoss
      ? 'rgba(250,204,21,0.88)'
      : item.heroInvolved === 'killer'
        ? 'rgba(56,189,248,0.75)'
        : item.heroInvolved === 'victim'
          ? 'rgba(244,63,94,0.8)'
          : 'rgba(148,163,184,0.35)';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = item.isBoss ? '#fef08a' : item.heroInvolved === 'killer' ? '#7dd3fc' : '#f1f5f9';
    ctx.fillText(txt, rx + rowW / 2, fy + kfH / 2 + 0.5, rowW - Math.round(16 * gs));
    fy += kfH + kfGap;
  }

  // Multi-Kill Streak Banner
  if (bh.streakLabel) {
    const sbFont = Math.max(16, Math.round(34 * gs));
    ctx.font = `900 ${sbFont}px sans-serif`;
    const sbW = Math.min(w * 0.72, ctx.measureText(bh.streakLabel).width + Math.round(64 * gs));
    const sbH = Math.round(54 * gs);
    const sbX = w / 2 - sbW / 2;
    const sbY = g.streakCenterY - sbH / 2;
    ctx.shadowColor = 'rgba(245, 158, 11, 0.65)';
    ctx.shadowBlur = Math.round(24 * gs);
    drawChamferRect(ctx, sbX, sbY, sbW, sbH, Math.round(16 * gs));
    ctx.fillStyle = 'rgba(124, 29, 29, 0.92)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(2, Math.round(4 * gs));
    ctx.strokeStyle = '#fde047';
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bh.streakLabel, w / 2, sbY + sbH / 2 + 1);
  }

  // Active World Event Alert
  if (bh.activeEventBadge) {
    const ev = bh.activeEventBadge;
    const evText = ev.distM !== null ? `${ev.label}  ${ev.distM}M` : ev.label;
    const evFont = Math.max(10, Math.round(17 * gs));
    ctx.font = `900 ${evFont}px monospace`;
    const evW = ctx.measureText(evText).width + Math.round(34 * gs);
    const evH = Math.round(34 * gs);
    const evX = g.weaponX + g.weaponW - evW;
    drawChamferRect(ctx, evX, g.eventBadgeY, evW, evH, Math.round(9 * gs));
    ctx.fillStyle = 'rgba(8, 13, 22, 0.90)';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, Math.round(2.5 * gs));
    ctx.strokeStyle = ev.color;
    ctx.stroke();
    ctx.fillStyle = ev.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(evText, evX + evW / 2, g.eventBadgeY + evH / 2 + 0.5);
  }

  // Bottom-Right Weapon Loadout Card
  if (bh.weaponHud) {
    const wp = bh.weaponHud;
    const ready = wp.cooldownPct >= 99;
    drawChamferRect(ctx, g.weaponX, g.weaponY, g.weaponW, g.weaponH, Math.round(18 * gs));
    ctx.fillStyle = 'rgba(8, 13, 22, 0.90)';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, Math.round(2.8 * gs));
    ctx.strokeStyle = ready ? 'rgba(56, 189, 248, 0.72)' : 'rgba(148, 163, 184, 0.4)';
    ctx.stroke();

    const wpPad = Math.round(18 * gs);
    const wRow1Y = g.weaponY + Math.round(22 * gs);
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.max(9, Math.round(15 * gs))}px monospace`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(wp.category, g.weaponX + wpPad, wRow1Y);
    ctx.textAlign = 'right';
    ctx.fillStyle = ready ? '#6ee7b7' : '#fde047';
    ctx.fillText(ready ? 'READY' : `${wp.cooldownPct}%`, g.weaponX + g.weaponW - wpPad, wRow1Y);

    const sx = g.weaponX + wpPad;
    const sy = g.weaponY + Math.round(54 * gs);
    ctx.fillStyle = wp.color;
    drawRoundedRect(ctx, sx, sy - Math.round(10 * gs), Math.round(84 * gs), Math.round(16 * gs), Math.round(4 * gs));
    ctx.fill();
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(sx + Math.round(18 * gs), sy + Math.round(6 * gs), Math.round(14 * gs), Math.round(12 * gs));
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(sx + Math.round(84 * gs), sy - Math.round(6 * gs), Math.round(14 * gs), Math.round(8 * gs));

    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.max(12, Math.round(23 * gs))}px sans-serif`;
    ctx.fillText(wp.name, g.weaponX + g.weaponW - wpPad, sy - Math.round(4 * gs), g.weaponW - wpPad * 2 - Math.round(104 * gs));
    const pipW = Math.round(16 * gs);
    const pipH = Math.round(7 * gs);
    const pipGap = Math.round(4 * gs);
    const pipStartX = g.weaponX + g.weaponW - wpPad - (5 * pipW + 4 * pipGap);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < wp.damageRating ? wp.color : 'rgba(71, 85, 105, 0.7)';
      ctx.fillRect(pipStartX + i * (pipW + pipGap), sy + Math.round(10 * gs), pipW, pipH);
    }

    const cbY = g.weaponY + g.weaponH - Math.round(36 * gs);
    const cbW = g.weaponW - wpPad * 2;
    const cbH = Math.max(6, Math.round(10 * gs));
    drawRoundedRect(ctx, g.weaponX + wpPad, cbY, cbW, cbH, Math.round(3 * gs));
    ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
    ctx.fill();
    if (wp.cooldownPct > 0) {
      drawRoundedRect(ctx, g.weaponX + wpPad, cbY, Math.max(cbH, Math.round((cbW * wp.cooldownPct) / 100)), cbH, Math.round(3 * gs));
      ctx.fillStyle = ready ? '#22d3ee' : wp.color;
      ctx.fill();
    }

    const wRowBotY = g.weaponY + g.weaponH - Math.round(14 * gs);
    ctx.font = `800 ${Math.max(9, Math.round(14 * gs))}px monospace`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cbd5e1';
    ctx.fillText(`ROF x${wp.fireRateMult.toFixed(1)}`, g.weaponX + wpPad, wRowBotY);
    ctx.textAlign = 'right';
    ctx.fillStyle = wp.lockedDistM !== null ? '#fde047' : '#64748b';
    ctx.fillText(
      wp.lockedDistM !== null ? `TGT ${wp.lockedDistM}M` : 'SCANNING',
      g.weaponX + g.weaponW - wpPad,
      wRowBotY,
    );
  }
}
