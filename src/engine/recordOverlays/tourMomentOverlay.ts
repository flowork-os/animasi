import type { TourMomentHudSnapshot } from '../../sim/tourMoments/index.ts';
import { drawRoundedRect } from './canvasPrimitives.ts';
import type { OverlayLayoutMetrics } from './types.ts';

/**
 * Draws the integrated Tour Moment HUD (Car Wash / Bridge Count 1..5 / Pattern Train)
 * onto the 2D recording canvas so 16:9 and 9:16 Shorts recordings match live preview.
 */
export function drawTourMomentOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hud: TourMomentHudSnapshot,
  m: OverlayLayoutMetrics,
  isPortrait: boolean,
): void {
  const s = m.scale;
  if (hud.kind === 'word_complete') {
    const wordText = (hud.wordLabel ?? hud.subtitle).toUpperCase();
    const cardW = Math.min(m.contentMaxW, Math.round((isPortrait ? 820 : 760) * s));
    const cardH = Math.round((isPortrait ? 250 : 220) * s);
    const cardX = m.centerX - cardW / 2;
    const cardY = Math.round((h - cardH) / 2);
    ctx.save();
    ctx.shadowColor = 'rgba(52, 211, 153, 0.55)';
    ctx.shadowBlur = Math.round(36 * s);
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, Math.round(32 * s));
    ctx.fillStyle = 'rgba(11, 18, 32, 0.94)';
    ctx.fill();
    ctx.lineWidth = Math.max(3, Math.round(6 * s));
    ctx.strokeStyle = '#6ee7b7';
    ctx.stroke();
    ctx.shadowBlur = 0;
    const pillFont = Math.max(14, Math.round(22 * s));
    ctx.font = `900 ${pillFont}px sans-serif`;
    const pillTxt = hud.title.toUpperCase();
    const pillW = Math.min(cardW - 44 * s, ctx.measureText(pillTxt).width + 44 * s);
    const pillH = Math.round(36 * s);
    const pillY = cardY + Math.round(24 * s);
    drawRoundedRect(ctx, m.centerX - pillW / 2, pillY, pillW, pillH, Math.round(14 * s));
    ctx.fillStyle = '#6ee7b7';
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillTxt, m.centerX, pillY + pillH / 2 + 1);
    const wordFont = Math.max(36, Math.round((isPortrait ? 88 : 96) * s));
    ctx.font = `900 ${wordFont}px sans-serif`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText(wordText, m.centerX, cardY + cardH * 0.56, cardW - 48 * s);
    ctx.font = `700 ${Math.max(15, Math.round(24 * s))}px sans-serif`;
    ctx.fillStyle = '#a7f3d0';
    ctx.fillText(hud.subtitle, m.centerX, cardY + cardH - Math.round(34 * s), cardW - 48 * s);
    ctx.restore();
    return;
  }

  const cardW = Math.min(m.contentMaxW, Math.round((isPortrait ? 820 : 620) * s));
  const cardH = Math.round((hud.kind === 'car_wash' ? 124 : 158) * s);
  const cardX = m.centerX - cardW / 2;
  const cardY = Math.round(h * (isPortrait ? 0.72 : 0.76));

  const accent =
    hud.kind === 'car_wash'
      ? '#38bdf8'
      : hud.kind === 'bridge_count'
        ? '#facc15'
        : '#e879f9';

  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.52)';
  ctx.shadowBlur = Math.round(24 * s);
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, Math.round(24 * s));
  ctx.fillStyle = 'rgba(10, 15, 28, 0.9)';
  ctx.fill();
  ctx.lineWidth = Math.max(2, Math.round(4 * s));
  ctx.strokeStyle = accent;
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Title pill
  const pillFont = Math.max(13, Math.round(20 * s));
  ctx.font = `900 ${pillFont}px sans-serif`;
  const pillText = hud.title.toUpperCase();
  const pillW = Math.min(cardW - 40 * s, ctx.measureText(pillText).width + 36 * s);
  const pillH = Math.round(32 * s);
  const pillX = m.centerX - pillW / 2;
  const pillY = cardY + Math.round(14 * s);
  drawRoundedRect(ctx, pillX, pillY, pillW, pillH, Math.round(16 * s));
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = hud.kind === 'pattern_train' ? '#ffffff' : '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pillText, m.centerX, pillY + pillH / 2 + 1);

  // Subtitle
  const subFont = Math.max(15, Math.round(24 * s));
  ctx.font = `800 ${subFont}px sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(hud.subtitle, m.centerX, pillY + pillH + Math.round(24 * s), cardW - 36 * s);

  const innerY = pillY + pillH + Math.round(48 * s);

  if (hud.kind === 'car_wash') {
    const barW = cardW - Math.round(72 * s);
    const barH = Math.round(14 * s);
    const barX = m.centerX - barW / 2;
    drawRoundedRect(ctx, barX, innerY, barW, barH, Math.round(7 * s));
    ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
    ctx.fill();
    const fillW = Math.max(barH, barW * Math.max(0.02, Math.min(1, hud.progress)));
    drawRoundedRect(ctx, barX, innerY, fillW, barH, Math.round(7 * s));
    ctx.fillStyle = '#38bdf8';
    ctx.fill();
  } else if (hud.kind === 'bridge_count') {
    const total = hud.plankTotal ?? 5;
    const placed = hud.planksPlaced ?? 0;
    const boxSize = Math.round(46 * s);
    const gap = Math.round(12 * s);
    const rowW = total * boxSize + (total - 1) * gap;
    const startX = m.centerX - rowW / 2;
    for (let i = 0; i < total; i++) {
      const filled = i < placed;
      const bx = startX + i * (boxSize + gap);
      drawRoundedRect(ctx, bx, innerY - Math.round(4 * s), boxSize, boxSize, Math.round(10 * s));
      ctx.fillStyle = filled ? '#facc15' : 'rgba(30, 41, 59, 0.95)';
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, Math.round(2.5 * s));
      ctx.strokeStyle = filled ? '#ffffff' : '#64748b';
      ctx.stroke();
      ctx.fillStyle = filled ? '#0f172a' : '#94a3b8';
      ctx.font = `900 ${Math.round(24 * s)}px sans-serif`;
      ctx.fillText(String(i + 1), bx + boxSize / 2, innerY - Math.round(4 * s) + boxSize / 2 + 1);
    }
  } else if (hud.kind === 'pattern_train' && hud.patternSequence && hud.patternAnswer) {
    const seq = hud.patternSequence;
    const itemW = Math.round(88 * s);
    const itemH = Math.round(42 * s);
    const gap = Math.round(10 * s);
    const totalSlots = seq.length + 1;
    const arrowGap = Math.round(24 * s);
    const rowW = totalSlots * itemW + (seq.length - 1) * gap + arrowGap;
    const startX = m.centerX - rowW / 2;
    const by = innerY - Math.round(2 * s);
    ctx.font = `900 ${Math.max(12, Math.round(17 * s))}px sans-serif`;
    for (let i = 0; i < seq.length; i++) {
      const tok = seq[i];
      const bx = startX + i * (itemW + gap);
      drawRoundedRect(ctx, bx, by, itemW, itemH, Math.round(10 * s));
      ctx.fillStyle = tok.colorHex;
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, Math.round(2 * s));
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(hud.lang === 'id' ? tok.labelId : tok.labelEn, bx + itemW / 2, by + itemH / 2 + 1);
    }
    const arrowX = startX + seq.length * (itemW + gap) - gap + arrowGap / 2;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('→', arrowX, by + itemH / 2 + 1);
    const ansX = arrowX + arrowGap / 2;
    drawRoundedRect(ctx, ansX, by, itemW, itemH, Math.round(10 * s));
    if (hud.patternRevealed) {
      ctx.fillStyle = hud.patternAnswer.colorHex;
      ctx.fill();
      ctx.lineWidth = Math.max(2, Math.round(3 * s));
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(
        hud.lang === 'id' ? hud.patternAnswer.labelId : hud.patternAnswer.labelEn,
        ansX + itemW / 2,
        by + itemH / 2 + 1,
      );
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
      ctx.fill();
      ctx.lineWidth = Math.max(2, Math.round(3 * s));
      ctx.strokeStyle = '#fcd34d';
      ctx.stroke();
      ctx.fillStyle = '#fcd34d';
      ctx.fillText('?', ansX + itemW / 2, by + itemH / 2 + 1);
    }
  }

  ctx.restore();
}
