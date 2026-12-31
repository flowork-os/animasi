import type { GarageMatchHudSnapshot } from '../../sim/garageMatch/index.ts';
import { drawRoundedRect } from './canvasPrimitives.ts';
import { drawCheckCircleIcon, drawCtaVectorIcon } from './ctaIcons.ts';
import { wrapTextLines } from './layout.ts';
import type { OverlayLayoutMetrics } from './types.ts';

/**
 * Draws the complete Garage Match HUD (top badge, 3s centered intro title,
 * 3-2-1 countdown, LIKE/COMMENT/SHARE vector-icon cards, and prompt banner)
 * onto the video recording canvas so Shorts & 16:9 captures show every icon cleanly.
 */
export function drawGarageMatchOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hud: GarageMatchHudSnapshot,
  m: OverlayLayoutMetrics,
  isPortrait: boolean,
): void {
  const s = m.scale;
  const isId = hud.lang === 'id';
  const themeTag = hud.theme === 'role' ? (isId ? 'FUNGSI' : 'ROLE') : hud.theme === 'color' ? (isId ? 'WARNA' : 'COLOR') : (isId ? 'UKURAN' : 'SIZE');
  const isReveal = hud.phase === 'PARK' || hud.phase === 'TRAVEL_PARK';

  ctx.save();
  // 1. Top-left round badge & progress bar
  const badgeX = m.safePadX;
  const badgeY = isPortrait ? Math.round(108 * s) : Math.round(102 * s);
  const badgeW = Math.min(Math.round(520 * s), w - m.safePadX * 2);
  const badgeH = Math.round(78 * s);
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, Math.round(18 * s));
  ctx.fillStyle = 'rgba(13, 19, 28, 0.92)';
  ctx.fill();
  ctx.lineWidth = Math.max(2, Math.round(3 * s));
  ctx.strokeStyle = hud.accentHex || '#38bdf8';
  ctx.stroke();

  const titleTxt = `${isId ? 'PETUALANGAN PARKIR' : 'GARAGE ADVENTURE'}  ${hud.roundIndex + 1}/${hud.roundCount}  ·  ${themeTag}`;
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.max(14, Math.round(24 * s))}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(titleTxt, badgeX + Math.round(18 * s), badgeY + Math.round(29 * s), badgeW - Math.round(36 * s));

  const barX = badgeX + Math.round(18 * s);
  const barY = badgeY + Math.round(54 * s);
  const barW = badgeW - Math.round(36 * s);
  const barH = Math.max(6, Math.round(10 * s));
  drawRoundedRect(ctx, barX, barY, barW, barH, barH / 2);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  drawRoundedRect(ctx, barX, barY, barW * Math.max(0.04, Math.min(1, hud.progress)), barH, barH / 2);
  ctx.fillStyle = hud.accentHex || '#38bdf8';
  ctx.fill();

  // 2. Centered 3s INTRO title card
  if (hud.phase === 'INTRO') {
    const cardW = Math.min(m.contentMaxW, Math.round((isPortrait ? 880 : 980) * s));
    const headlineFont = Math.max(24, Math.round((isPortrait ? 58 : 60) * s));
    ctx.font = `900 ${headlineFont}px sans-serif`;
    const lines = wrapTextLines(hud.headline.toUpperCase(), cardW - Math.round(80 * s), (t) => ctx.measureText(t).width, 3);
    const lineH = Math.round(headlineFont * 1.18);
    const cardH = Math.round(210 * s) + lines.length * lineH;
    const cx = m.centerX;
    const cardX = cx - cardW / 2;
    const cardY = Math.round(h * 0.45) - cardH / 2;

    ctx.shadowColor = 'rgba(251, 191, 36, 0.55)';
    ctx.shadowBlur = Math.round(44 * s);
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, Math.round(36 * s));
    ctx.fillStyle = 'rgba(11, 18, 32, 0.94)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(3, Math.round(7 * s));
    ctx.strokeStyle = '#fcd34d';
    ctx.stroke();

    const circleR = Math.round(48 * s);
    ctx.beginPath();
    ctx.arc(cx, cardY + Math.round(74 * s), circleR, 0, Math.PI * 2);
    ctx.fillStyle = hud.accentHex || '#38bdf8';
    ctx.fill();
    ctx.lineWidth = Math.max(2, Math.round(5 * s));
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.font = `${Math.round(52 * s)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(hud.vehicleEmoji, cx, cardY + Math.round(76 * s));

    const pillTxt = isId ? `${hud.vehicleLabel.toUpperCase()} · RONDE ${hud.roundIndex + 1}` : `${hud.vehicleLabel.toUpperCase()} · ROUND ${hud.roundIndex + 1}`;
    ctx.font = `900 ${Math.max(14, Math.round(22 * s))}px sans-serif`;
    const pillW = Math.min(cardW - Math.round(60 * s), ctx.measureText(pillTxt).width + Math.round(44 * s));
    const pillH = Math.round(36 * s);
    drawRoundedRect(ctx, cx - pillW / 2, cardY + Math.round(138 * s), pillW, pillH, Math.round(12 * s));
    ctx.fillStyle = '#fcd34d';
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillText(pillTxt, cx, cardY + Math.round(138 * s) + pillH / 2 + 1);

    ctx.font = `900 ${headlineFont}px sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = Math.round(12 * s);
    const startLineY = cardY + Math.round(202 * s) + lineH / 2;
    lines.forEach((line, i) => ctx.fillText(line, cx, startLineY + i * lineH, cardW - Math.round(64 * s)));
    ctx.shadowBlur = 0;
  }

  // 3. Centered 3-2-1 countdown box
  if (hud.phase === 'COUNTDOWN' && hud.countdownValue > 0) {
    const boxSz = Math.round((isPortrait ? 190 : 170) * s);
    const bx = m.centerX - boxSz / 2;
    const by = Math.round(h * 0.44) - boxSz / 2;
    ctx.shadowColor = 'rgba(251, 191, 36, 0.6)';
    ctx.shadowBlur = Math.round(42 * s);
    drawRoundedRect(ctx, bx, by, boxSz, boxSz, Math.round(36 * s));
    ctx.fillStyle = 'rgba(13, 19, 28, 0.94)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(3, Math.round(8 * s));
    ctx.strokeStyle = '#fcd34d';
    ctx.stroke();
    ctx.fillStyle = '#fcd34d';
    ctx.font = `900 ${Math.round(boxSz * 0.62)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(hud.countdownValue), m.centerX, by + boxSz / 2 + Math.round(4 * s));
  }

  // 4. Bottom 9:16-safe LIKE / COMMENT / SHARE vector-icon cards + prompt banner
  const bottomLimitY = isPortrait ? Math.round(h * 0.87) : Math.round(h * 0.95);
  const stackW = Math.min(m.contentMaxW, Math.round((isPortrait ? 920 : 1080) * s));
  const stackLeft = m.centerX - stackW / 2;
  const bannerH = Math.round(112 * s);
  const bannerY = bottomLimitY - bannerH;
  const cardGap = Math.round(18 * s);
  const cardW = (stackW - cardGap * 2) / 3;
  const cardH = Math.round(108 * s);
  const cardsY = bannerY - cardGap - cardH;

  hud.bays.forEach((b, idx) => {
    const isWin = b.state === 'right';
    const isVisiting = b.state === 'visiting';
    const x = stackLeft + idx * (cardW + cardGap);

    ctx.save();
    if (isReveal && !isWin) ctx.globalAlpha = 0.55;
    if (isVisiting && !isWin) {
      ctx.shadowColor = b.ctaBadgeColor;
      ctx.shadowBlur = Math.round(24 * s);
    }
    drawRoundedRect(ctx, x, cardsY, cardW, cardH, Math.round(20 * s));
    ctx.fillStyle = isWin ? 'rgba(5, 150, 105, 0.96)' : isVisiting ? 'rgba(13, 19, 28, 0.96)' : 'rgba(13, 19, 28, 0.9)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(2, Math.round((isWin || isVisiting ? 5 : 3) * s));
    ctx.strokeStyle = isWin ? '#a7f3d0' : isVisiting ? b.ctaBadgeColor : b.colorHex;
    ctx.stroke();

    const ctaH = Math.round(38 * s);
    ctx.font = `900 ${Math.max(12, Math.round(19 * s))}px sans-serif`;
    const iconSz = Math.round(22 * s);
    const ctaW = Math.min(cardW - Math.round(16 * s), ctx.measureText(b.ctaLabel).width + iconSz + Math.round(34 * s));
    const ctaX = x + (cardW - ctaW) / 2;
    const ctaY = cardsY + Math.round(16 * s);
    drawRoundedRect(ctx, ctaX, ctaY, ctaW, ctaH, Math.round(10 * s));
    ctx.fillStyle = isWin ? '#a7f3d0' : b.ctaBadgeColor;
    ctx.fill();

    drawCtaVectorIcon(ctx, b.ctaKey, ctaX + Math.round(18 * s), ctaY + ctaH / 2, iconSz, '#0f172a');
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(b.ctaLabel, ctaX + Math.round(34 * s), ctaY + ctaH / 2 + 1, ctaW - Math.round(42 * s));

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.max(13, Math.round(22 * s))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(`${b.icon} ${b.label}`, x + cardW / 2, cardsY + Math.round(78 * s), cardW - Math.round(18 * s));
    if (isWin) drawCheckCircleIcon(ctx, x + cardW - Math.round(18 * s), cardsY + Math.round(18 * s), Math.round(26 * s));
    ctx.restore();
  });

  drawRoundedRect(ctx, stackLeft, bannerY, stackW, bannerH, Math.round(24 * s));
  ctx.fillStyle = 'rgba(13, 19, 28, 0.95)';
  ctx.fill();
  ctx.lineWidth = Math.max(2, Math.round(4 * s));
  ctx.strokeStyle = hud.accentHex || '#38bdf8';
  ctx.stroke();

  const avR = Math.round(36 * s);
  const avX = stackLeft + Math.round(54 * s);
  const avY = bannerY + bannerH / 2;
  ctx.beginPath();
  ctx.arc(avX, avY, avR, 0, Math.PI * 2);
  ctx.fillStyle = hud.accentHex || '#38bdf8';
  ctx.fill();
  ctx.lineWidth = Math.max(2, Math.round(3 * s));
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.font = `${Math.round(38 * s)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(hud.vehicleEmoji, avX, avY + 1);

  const txLeft = avX + avR + Math.round(22 * s);
  const txMaxW = stackLeft + stackW - txLeft - Math.round(24 * s);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cbd5e1';
  ctx.font = `800 ${Math.max(12, Math.round(18 * s))}px sans-serif`;
  ctx.fillText(hud.vehicleLabel.toUpperCase(), txLeft, bannerY + Math.round(34 * s), txMaxW);
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.max(16, Math.round(28 * s))}px sans-serif`;
  ctx.fillText(hud.headline, txLeft, bannerY + Math.round(70 * s), txMaxW);
  ctx.restore();
}
