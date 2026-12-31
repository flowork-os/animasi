import type { TourMomentHudSnapshot } from '../../sim/tourMoments/index.ts';
import { drawRoundedRect } from './canvasPrimitives.ts';
import { drawBatch1CenterOverlay } from './tourMomentBatch1Overlay.ts';
import type { OverlayLayoutMetrics } from './types.ts';

/**
 * Draws the integrated Tour Moment HUD onto the 2D recording canvas so
 * 16:9 and 9:16 Shorts recordings match live preview with zero React lag.
 */
export function drawTourMomentOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hud: TourMomentHudSnapshot,
  m: OverlayLayoutMetrics,
  isPortrait: boolean,
): void {
  if (drawBatch1CenterOverlay(ctx, w, h, hud, m, isPortrait)) return;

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
  const isBarOnly = hud.kind === 'car_wash' || hud.kind === 'color_splash' || hud.kind === 'mud_pit' || hud.kind === 'jump_ramp_ring' || hud.kind === 'crane_drop' || hud.kind === 'tunnel_surprise' || hud.kind === 'mystery_box_smash' || hud.kind === 'ball_pit_drop' || hud.kind === 'drawbridge_boat' || hud.kind === 'ice_slide_drift' || hud.kind === 'falling_boulder_dodge' || hud.kind === 'delivery_dropoff' || hud.kind === 'billboard_flythrough';
  const isCountChips = hud.kind === 'bridge_count' || hud.kind === 'animal_crossing' || hud.kind === 'rail_crossing' || hud.kind === 'toll_gate_count' || hud.kind === 'pit_stop_refuel' || hud.kind === 'drive_thru_order' || hud.kind === 'speed_bump_bounce' || hud.kind === 'magnet_collect' || hud.kind === 'domino_chain' || hud.kind === 'fragile_bridge';
  const cardH = Math.round((isBarOnly ? 124 : 158) * s);
  const cardX = m.centerX - cardW / 2;
  const cardY = Math.round(h * (isPortrait ? 0.72 : 0.76));

  const accent =
    hud.accentColor ??
    (hud.kind === 'car_wash' ? '#38bdf8' : hud.kind === 'bridge_count' ? '#facc15' : '#e879f9');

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

  const pillFont = Math.max(13, Math.round(20 * s));
  ctx.font = `900 ${pillFont}px sans-serif`;
  const pillText = hud.title.toUpperCase();
  const pillW = Math.min(cardW - 40 * s, ctx.measureText(pillText).width + 36 * s);
  const pillH = Math.round(32 * s);
  const pillY = cardY + Math.round(14 * s);
  drawRoundedRect(ctx, m.centerX - pillW / 2, pillY, pillW, pillH, Math.round(16 * s));
  ctx.fillStyle = accent;
  ctx.fill();
  ctx.fillStyle = hud.kind === 'pattern_train' ? '#ffffff' : '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(pillText, m.centerX, pillY + pillH / 2 + 1);

  ctx.font = `800 ${Math.max(15, Math.round(24 * s))}px sans-serif`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(hud.subtitle, m.centerX, pillY + pillH + Math.round(24 * s), cardW - 36 * s);

  const innerY = pillY + pillH + Math.round(48 * s);
  if (isBarOnly) {
    const barW = cardW - Math.round(72 * s);
    const barH = Math.round(14 * s);
    const barX = m.centerX - barW / 2;
    drawRoundedRect(ctx, barX, innerY, barW, barH, Math.round(7 * s));
    ctx.fillStyle = 'rgba(30, 41, 59, 0.95)';
    ctx.fill();
    drawRoundedRect(ctx, barX, innerY, Math.max(barH, barW * Math.max(0.02, Math.min(1, hud.progress))), barH, Math.round(7 * s));
    ctx.fillStyle = accent;
    ctx.fill();
  } else if ((hud.kind === 'garage_match' || hud.kind === 'size_gate') && hud.choices) {
    const gap = Math.round(12 * s);
    const itemW = Math.round(132 * s);
    const itemH = Math.round(42 * s);
    const rowW = hud.choices.length * itemW + (hud.choices.length - 1) * gap;
    const startX = m.centerX - rowW / 2;
    const done = hud.phase === 'garage_done' || hud.phase === 'size_done';
    hud.choices.forEach((ch, idx) => {
      const bx = startX + idx * (itemW + gap);
      drawRoundedRect(ctx, bx, innerY - 2, itemW, itemH, Math.round(10 * s));
      ctx.fillStyle = ch.colorHex;
      ctx.globalAlpha = done && !ch.isCorrect ? 0.35 : 1;
      ctx.fill();
      ctx.lineWidth = Math.max(2, Math.round((done && ch.isCorrect ? 4 : 2) * s));
      ctx.strokeStyle = done && ch.isCorrect ? '#ffffff' : 'rgba(255,255,255,0.5)';
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = `900 ${Math.max(12, Math.round(18 * s))}px sans-serif`;
      ctx.fillText(hud.lang === 'id' ? ch.labelId : ch.labelEn, bx + itemW / 2, innerY - 2 + itemH / 2 + 1);
    });
    ctx.globalAlpha = 1;
  } else if (isCountChips) {
    const total = hud.plankTotal ?? 5;
    const placed = hud.planksPlaced ?? 0;
    const boxSize = Math.round(46 * s);
    const gap = Math.round(12 * s);
    const startX = m.centerX - (total * boxSize + (total - 1) * gap) / 2;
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
    const arrowGap = Math.round(24 * s);
    const startX = m.centerX - ((seq.length + 1) * itemW + (seq.length - 1) * gap + arrowGap) / 2;
    const by = innerY - Math.round(2 * s);
    ctx.font = `900 ${Math.max(12, Math.round(17 * s))}px sans-serif`;
    seq.forEach((tok, i) => {
      const bx = startX + i * (itemW + gap);
      drawRoundedRect(ctx, bx, by, itemW, itemH, Math.round(10 * s));
      ctx.fillStyle = tok.colorHex;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.65)';
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(hud.lang === 'id' ? tok.labelId : tok.labelEn, bx + itemW / 2, by + itemH / 2 + 1);
    });
    const arrowX = startX + seq.length * (itemW + gap) - gap + arrowGap / 2;
    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('→', arrowX, by + itemH / 2 + 1);
    const ansX = arrowX + arrowGap / 2;
    drawRoundedRect(ctx, ansX, by, itemW, itemH, Math.round(10 * s));
    ctx.fillStyle = hud.patternRevealed ? hud.patternAnswer.colorHex : 'rgba(15, 23, 42, 0.95)';
    ctx.fill();
    ctx.strokeStyle = hud.patternRevealed ? '#ffffff' : '#fcd34d';
    ctx.stroke();
    ctx.fillStyle = hud.patternRevealed ? '#ffffff' : '#fcd34d';
    ctx.fillText(
      hud.patternRevealed ? (hud.lang === 'id' ? hud.patternAnswer.labelId : hud.patternAnswer.labelEn) : '?',
      ansX + itemW / 2,
      by + itemH / 2 + 1,
    );
  }
  ctx.restore();
}
