import type { TourMomentHudSnapshot } from '../../sim/tourMoments/index.ts';
import { drawRoundedRect } from './canvasPrimitives.ts';
import type { OverlayLayoutMetrics } from './types.ts';

/**
 * Draws the BIG center headline + glowing 3-2-1 countdown + reveal banner
 * for Batch 1 interactive tour plugins (shadow_stop, sound_mystery, traffic_light).
 */
export function drawBatch1CenterOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hud: TourMomentHudSnapshot,
  m: OverlayLayoutMetrics,
  isPortrait: boolean,
): boolean {
  const isQuiz = hud.kind === 'shadow_stop' || hud.kind === 'sound_mystery' || hud.kind === 'spot_the_impostor' || hud.kind === 'hide_and_seek_peek';
  const isLight = hud.kind === 'traffic_light' || hud.kind === 'rocket_countdown' || hud.kind === 'squeeze_gate';
  if (!isQuiz && !isLight) return false;

  const s = m.scale;
  const isReveal = hud.phase === 'shadow_reveal' || hud.phase === 'sound_reveal' || hud.phase === 'light_green' || hud.phase === 'impostor_reveal' || hud.phase === 'peek_reveal' || hud.phase === 'rocket_launched' || hud.phase === 'squeeze_pass';
  const accent = isReveal ? '#34d399' : (hud.accentColor ?? (isLight ? '#ef4444' : '#fbbf24'));

  ctx.save();

  // Top-center big headline card
  const headline = (isReveal ? hud.subtitle : hud.subtitle).toUpperCase();
  const maxW = Math.min(m.contentMaxW, Math.round((isPortrait ? 900 : 920) * s));
  const headFont = Math.max(22, Math.round((isPortrait ? 54 : 50) * s));
  ctx.font = `900 ${headFont}px sans-serif`;
  const cardW = Math.min(maxW, Math.max(Math.round(520 * s), ctx.measureText(headline).width + Math.round(76 * s)));
  const cardH = Math.round((isPortrait ? 124 : 112) * s);
  const cardX = m.centerX - cardW / 2;
  const cardY = Math.round(h * (isPortrait ? 0.17 : 0.14));

  ctx.shadowColor = isReveal ? 'rgba(52, 211, 153, 0.5)' : 'rgba(251, 191, 36, 0.45)';
  ctx.shadowBlur = Math.round(30 * s);
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, Math.round(28 * s));
  ctx.fillStyle = isReveal ? 'rgba(6, 78, 59, 0.94)' : 'rgba(13, 19, 28, 0.92)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.lineWidth = Math.max(3, Math.round(6 * s));
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isReveal ? '#d1fae5' : '#fef3c7';
  ctx.font = `900 ${Math.max(14, Math.round(21 * s))}px sans-serif`;
  ctx.fillText(hud.title.toUpperCase(), m.centerX, cardY + Math.round(cardH * 0.25), cardW - 36 * s);

  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${headFont}px sans-serif`;
  ctx.fillText(headline, m.centerX, cardY + Math.round(cardH * 0.68), cardW - 40 * s);

  // Glowing 3-2-1 countdown box
  if (!isReveal && (hud.countdown ?? 0) > 0) {
    const boxSz = Math.round((isPortrait ? 196 : 168) * s);
    const bx = m.centerX - boxSz / 2;
    const by = cardY + cardH + Math.round(22 * s);
    ctx.shadowColor = 'rgba(251, 191, 36, 0.65)';
    ctx.shadowBlur = Math.round(42 * s);
    drawRoundedRect(ctx, bx, by, boxSz, boxSz, Math.round(38 * s));
    ctx.fillStyle = 'rgba(13, 19, 28, 0.94)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(4, Math.round(8 * s));
    ctx.strokeStyle = accent;
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.font = `900 ${Math.round(boxSz * 0.62)}px sans-serif`;
    ctx.fillText(String(hud.countdown), m.centerX, by + boxSz / 2 + 2);
  }

  // Bottom choice chips for shadow_stop / sound_mystery
  if (isQuiz && hud.choices && hud.choices.length > 0) {
    const gap = Math.round(14 * s);
    const rowW = Math.min(m.contentMaxW, Math.round((isPortrait ? 880 : 840) * s));
    const itemW = (rowW - gap * (hud.choices.length - 1)) / hud.choices.length;
    const itemH = Math.round(86 * s);
    const startX = m.centerX - rowW / 2;
    const by = Math.round(h * (isPortrait ? 0.80 : 0.82));
    hud.choices.forEach((ch, idx) => {
      const win = isReveal && ch.isCorrect;
      const dim = isReveal && !ch.isCorrect;
      ctx.save();
      if (dim) ctx.globalAlpha = 0.42;
      const x = startX + idx * (itemW + gap);
      drawRoundedRect(ctx, x, by, itemW, itemH, Math.round(18 * s));
      ctx.fillStyle = win ? 'rgba(5, 150, 105, 0.95)' : 'rgba(13, 19, 28, 0.92)';
      ctx.fill();
      ctx.lineWidth = Math.max(2, Math.round((win ? 5 : 3) * s));
      ctx.strokeStyle = win ? '#a7f3d0' : ch.colorHex;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${Math.max(13, Math.round(22 * s))}px sans-serif`;
      const txt = `${ch.emoji ? `${ch.emoji} ` : ''}${hud.lang === 'id' ? ch.labelId : ch.labelEn}`;
      ctx.fillText(txt, x + itemW / 2, by + itemH / 2 + 1, itemW - 20 * s);
      ctx.restore();
    });
  }

  ctx.restore();
  return true;
}
