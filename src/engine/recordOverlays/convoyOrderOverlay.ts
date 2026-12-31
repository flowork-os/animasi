import type { ConvoyOrderHudSnapshot } from '../../sim/convoyOrder/index.ts';
import { drawRoundedRect } from './canvasPrimitives.ts';
import { wrapTextLines } from './layout.ts';
import type { OverlayLayoutMetrics } from './types.ts';

/**
 * Draws the complete Convoy Order HUD (top leader bar, token slots + progress bar,
 * bold 3-second centered INTRO title card, and celebration banner) onto the
 * recording canvas so Shorts & 16:9 captures match the live preview.
 */
export function drawConvoyOrderOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hud: ConvoyOrderHudSnapshot,
  m: OverlayLayoutMetrics,
  isPortrait: boolean,
): void {
  const s = m.scale;
  const collectedCount = hud.collectedTokens.length;
  const boxW = Math.min(m.contentMaxW, Math.round((isPortrait ? 900 : 1020) * s));
  const boxX = m.centerX - boxW / 2;

  ctx.save();
  // 1. Top compact header bar
  const topY = isPortrait ? Math.round(108 * s) : Math.round(98 * s);
  const topH = Math.round(72 * s);
  drawRoundedRect(ctx, boxX, topY, boxW, topH, Math.round(20 * s));
  ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
  ctx.fill();
  ctx.lineWidth = Math.max(2, Math.round(3 * s));
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.stroke();

  const queueTag =
    hud.customQueueTotal !== undefined && hud.customQueueTotal > 1 && hud.customQueueIndex !== undefined
      ? `  ${hud.customQueueIndex + 1}/${hud.customQueueTotal}`
      : '';
  const modeLabel = (hud.customWord ? `KONVOI · ${hud.customWord}` : 'KONVOI RAKIT') + queueTag;
  ctx.fillStyle = '#fcd34d';
  ctx.font = `900 ${Math.max(12, Math.round(19 * s))}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(modeLabel, boxX + Math.round(22 * s), topY + Math.round(25 * s), boxW - Math.round(180 * s));

  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.max(13, Math.round(21 * s))}px sans-serif`;
  ctx.fillText(`${hud.leaderEmoji} ${hud.leaderLabel}`, boxX + Math.round(22 * s), topY + Math.round(50 * s), boxW - Math.round(180 * s));

  // Progress counter pill on right
  const cntTxt = `${collectedCount} / ${hud.totalCount}`;
  ctx.font = `900 ${Math.max(14, Math.round(22 * s))}px sans-serif`;
  const cntW = ctx.measureText(cntTxt).width + Math.round(30 * s);
  const cntH = Math.round(42 * s);
  drawRoundedRect(ctx, boxX + boxW - cntW - Math.round(18 * s), topY + (topH - cntH) / 2, cntW, cntH, Math.round(12 * s));
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  ctx.fillStyle = '#6ee7b7';
  ctx.textAlign = 'center';
  ctx.fillText(cntTxt, boxX + boxW - cntW / 2 - Math.round(18 * s), topY + topH / 2 + 1);

  // 2. Token slots & progress bar card
  const stripY = topY + topH + Math.round(12 * s);
  const tokensToShow =
    hud.sequenceMode === 'custom' && hud.allTokens.length <= 14
      ? hud.allTokens
      : [...hud.collectedTokens.slice(-8), ...(hud.nextToken ? [hud.nextToken] : [])];
  const baseStartIdx =
    hud.sequenceMode === 'custom' && hud.allTokens.length <= 14
      ? 0
      : Math.max(0, collectedCount - Math.min(8, collectedCount));
  const tileGap = Math.round(10 * s);
  const maxTiles = Math.max(1, tokensToShow.length);
  const tileW = Math.min(Math.round(58 * s), Math.floor((boxW - Math.round(48 * s) - tileGap * (maxTiles - 1)) / maxTiles));
  const tileH = Math.max(Math.round(38 * s), Math.min(Math.round(56 * s), tileW));
  const stripH = Math.round(78 * s) + tileH;

  drawRoundedRect(ctx, boxX, stripY, boxW, stripH, Math.round(22 * s));
  ctx.fillStyle = 'rgba(2, 6, 23, 0.92)';
  ctx.fill();
  ctx.lineWidth = Math.max(2, Math.round(3 * s));
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.82)';
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.max(15, Math.round(25 * s))}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(hud.headline, m.centerX, stripY + Math.round(28 * s), boxW - Math.round(36 * s));

  const rowW = maxTiles * tileW + Math.max(0, maxTiles - 1) * tileGap;
  const startX = m.centerX - rowW / 2;
  const tilesY = stripY + Math.round(52 * s);
  const tileFont = Math.max(16, Math.round(tileH * 0.56));
  tokensToShow.forEach((tok, i) => {
    const absIdx = baseStartIdx + i;
    const isDone = absIdx < collectedCount;
    const isNext = absIdx === collectedCount;
    const tx = startX + i * (tileW + tileGap);
    drawRoundedRect(ctx, tx, tilesY, tileW, tileH, Math.round(12 * s));
    ctx.fillStyle = isDone ? '#10b981' : isNext ? '#fbbf24' : '#1e293b';
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, Math.round(3 * s));
    ctx.strokeStyle = isDone ? '#6ee7b7' : isNext ? '#fef08a' : '#334155';
    ctx.stroke();
    ctx.fillStyle = isDone || isNext ? '#0f172a' : '#94a3b8';
    ctx.font = `900 ${tileFont}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tok, tx + tileW / 2, tilesY + tileH / 2 + 1);
  });

  const barX = boxX + Math.round(24 * s);
  const barY = stripY + stripH - Math.round(16 * s);
  const barW = boxW - Math.round(48 * s);
  const barH = Math.max(5, Math.round(8 * s));
  drawRoundedRect(ctx, barX, barY, barW, barH, barH / 2);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  drawRoundedRect(ctx, barX, barY, barW * Math.max(0.03, Math.min(1, hud.progress)), barH, barH / 2);
  ctx.fillStyle = '#fbbf24';
  ctx.fill();

  // 3. Centered 3s INTRO title card OR Celebration card
  if (hud.phase === 'INTRO' || hud.phase === 'CELEBRATE' || hud.phase === 'COOLDOWN') {
    const isIntro = hud.phase === 'INTRO';
    const cardW = Math.min(m.contentMaxW, Math.round((isPortrait ? 880 : 980) * s));
    const headlineFont = Math.max(24, Math.round((isPortrait ? 56 : 58) * s));
    const titleStr = isIntro
      ? (hud.customWord ? `RAKIT KATA: ${hud.customWord}` : hud.headline.toUpperCase())
      : hud.headline.toUpperCase();
    ctx.font = `900 ${headlineFont}px sans-serif`;
    const lines = wrapTextLines(titleStr, cardW - Math.round(80 * s), (t) => ctx.measureText(t).width, 3);
    const lineH = Math.round(headlineFont * 1.18);
    const cardH = Math.round(206 * s) + lines.length * lineH;
    const cx = m.centerX;
    const cardX = cx - cardW / 2;
    const cardY = Math.round(h * 0.5) - cardH / 2;

    ctx.shadowColor = isIntro ? 'rgba(251, 191, 36, 0.55)' : 'rgba(52, 211, 153, 0.55)';
    ctx.shadowBlur = Math.round(44 * s);
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, Math.round(36 * s));
    ctx.fillStyle = 'rgba(11, 18, 32, 0.94)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(3, Math.round(7 * s));
    ctx.strokeStyle = isIntro ? '#fcd34d' : '#34d399';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cardY + Math.round(72 * s), Math.round(46 * s), 0, Math.PI * 2);
    ctx.fillStyle = isIntro ? '#f59e0b' : '#10b981';
    ctx.fill();
    ctx.lineWidth = Math.max(2, Math.round(5 * s));
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.font = `${Math.round(50 * s)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(isIntro ? hud.leaderEmoji : '🎉', cx, cardY + Math.round(74 * s));

    const badgeTxt = isIntro
      ? `${hud.leaderLabel.toUpperCase()}${queueTag ? ` · SESI${queueTag}` : ''}`
      : hud.customWord
        ? `${hud.customWord} SELESAI!`
        : 'HEBAT SEKALI!';
    ctx.font = `900 ${Math.max(14, Math.round(22 * s))}px sans-serif`;
    const pW = Math.min(cardW - Math.round(60 * s), ctx.measureText(badgeTxt).width + Math.round(44 * s));
    const pH = Math.round(36 * s);
    drawRoundedRect(ctx, cx - pW / 2, cardY + Math.round(134 * s), pW, pH, Math.round(12 * s));
    ctx.fillStyle = isIntro ? '#fcd34d' : '#34d399';
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.fillText(badgeTxt, cx, cardY + Math.round(134 * s) + pH / 2 + 1);

    ctx.font = `900 ${headlineFont}px sans-serif`;
    ctx.fillStyle = '#ffffff';
    const startLineY = cardY + Math.round(198 * s) + lineH / 2;
    lines.forEach((line, i) => ctx.fillText(line, cx, startLineY + i * lineH, cardW - Math.round(64 * s)));
  }

  ctx.restore();
}
