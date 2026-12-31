import type { ShadowQuizHudSnapshot } from '../../sim/shadowQuiz/index.ts';
import { drawRoundedRect } from './canvasPrimitives.ts';
import { drawCheckCircleIcon, drawCtaVectorIcon } from './ctaIcons.ts';
import { wrapTextLines } from './layout.ts';
import type { OverlayLayoutMetrics } from './types.ts';

const CTA_COLORS = {
  LIKE: '#38bdf8',
  COMMENT: '#fb7185',
  SHARE: '#fcd34d',
} as const;

/**
 * Draws the 9:16-safe & 16:9-safe burned-in canvas HUD for E7 3D Shadow Quiz
 * so exported Shorts and landscape videos match the live preview cleanly.
 */
export function drawShadowQuizOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hud: ShadowQuizHudSnapshot,
  m: OverlayLayoutMetrics,
  isPortrait: boolean,
): void {
  if (!hud.active && hud.phase !== 'DONE') return;
  const s = m.scale;
  const isId = hud.lang !== 'en';
  const showCountdown = hud.phase === 'COUNTDOWN' && hud.countdown > 0;

  ctx.save();

  // 1. Top badge & progress bar
  const badgeX = m.safePadX;
  const badgeY = isPortrait ? Math.round(108 * s) : Math.round(92 * s);
  const badgeW = Math.min(Math.round(520 * s), w - m.safePadX * 2);
  const badgeH = Math.round(76 * s);
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, Math.round(18 * s));
  ctx.fillStyle = 'rgba(13, 19, 28, 0.92)';
  ctx.fill();
  ctx.lineWidth = Math.max(2, Math.round(3 * s));
  ctx.strokeStyle = hud.revealed ? '#34d399' : '#fbbf24';
  ctx.stroke();

  const headerTxt = `${isId ? 'TEBAK BAYANGAN 3D' : '3D SHADOW QUIZ'}  ${hud.round}/${hud.total}`;
  ctx.fillStyle = '#fef3c7';
  ctx.font = `900 ${Math.max(14, Math.round(24 * s))}px sans-serif`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(headerTxt, badgeX + Math.round(18 * s), badgeY + Math.round(29 * s), badgeW - Math.round(36 * s));

  const barX = badgeX + Math.round(18 * s);
  const barY = badgeY + Math.round(52 * s);
  const barW = badgeW - Math.round(36 * s);
  const barH = Math.max(6, Math.round(10 * s));
  drawRoundedRect(ctx, barX, barY, barW, barH, barH / 2);
  ctx.fillStyle = '#1e293b';
  ctx.fill();
  drawRoundedRect(ctx, barX, barY, barW * Math.max(0.05, Math.min(1, hud.progress01)), barH, barH / 2);
  ctx.fillStyle = hud.revealed ? '#34d399' : '#fbbf24';
  ctx.fill();

  // 2. BIG center headline + glowing countdown 3-2-1 (burned directly into recording canvas!)
  if (hud.stoppedAtStage && !hud.revealed) {
    const headline = isId ? 'TEBAK BAYANGAN APA INI?' : 'WHAT SHADOW IS THIS?';
    const maxCardW = Math.min(m.contentMaxW, Math.round((isPortrait ? 920 : 980) * s));
    const headFont = Math.max(22, Math.round((isPortrait ? 52 : 50) * s));
    ctx.font = `900 ${headFont}px sans-serif`;
    const headW = Math.min(maxCardW, ctx.measureText(headline).width + Math.round(74 * s));
    const headH = Math.round((isPortrait ? 108 : 100) * s);
    const headCenterY = Math.round(h * (isPortrait ? 0.24 : 0.21));
    const headX = m.centerX - headW / 2;
    const headY = headCenterY - headH / 2;

    ctx.shadowColor = 'rgba(251, 191, 36, 0.5)';
    ctx.shadowBlur = Math.round(30 * s);
    drawRoundedRect(ctx, headX, headY, headW, headH, Math.round(28 * s));
    ctx.fillStyle = 'rgba(13, 19, 28, 0.90)';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(3, Math.round(6 * s));
    ctx.strokeStyle = '#fbbf24';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fde68a';
    ctx.font = `900 ${headFont}px sans-serif`;
    ctx.fillText(headline, m.centerX, headY + Math.round(headH * 0.40), headW - Math.round(40 * s));
    ctx.fillStyle = '#f8fafc';
    ctx.font = `700 ${Math.max(13, Math.round((isPortrait ? 23 : 21) * s))}px sans-serif`;
    ctx.fillText(hud.hintText, m.centerX, headY + Math.round(headH * 0.77), headW - Math.round(40 * s));

    if (showCountdown) {
      const boxSz = Math.round((isPortrait ? 196 : 172) * s);
      const bx = m.centerX - boxSz / 2;
      const by = headY + headH + Math.round(22 * s);
      ctx.shadowColor = 'rgba(251, 191, 36, 0.65)';
      ctx.shadowBlur = Math.round(44 * s);
      drawRoundedRect(ctx, bx, by, boxSz, boxSz, Math.round(38 * s));
      ctx.fillStyle = 'rgba(13, 19, 28, 0.94)';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.lineWidth = Math.max(4, Math.round(9 * s));
      ctx.strokeStyle = '#fcd34d';
      ctx.stroke();
      ctx.fillStyle = '#fcd34d';
      ctx.font = `900 ${Math.round(boxSz * 0.64)}px sans-serif`;
      ctx.fillText(String(hud.countdown), m.centerX, by + boxSz / 2 + Math.round(4 * s));
    }
  }

  // 3. Reveal praise banner
  if (hud.revealed && hud.praiseText) {
    const cardW = Math.min(m.contentMaxW, Math.round((isPortrait ? 860 : 860) * s));
    const fontSz = Math.max(20, Math.round(42 * s));
    ctx.font = `900 ${fontSz}px sans-serif`;
    const lines = wrapTextLines(hud.praiseText.toUpperCase(), cardW - Math.round(56 * s), (t) => ctx.measureText(t).width, 2);
    const lineH = Math.round(fontSz * 1.18);
    const cardH = Math.round(48 * s) + lines.length * lineH;
    const cx = m.centerX;
    const cardX = cx - cardW / 2;
    const cardY = Math.round(h * (isPortrait ? 0.19 : 0.16));

    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, Math.round(28 * s));
    ctx.fillStyle = 'rgba(6, 78, 59, 0.94)';
    ctx.fill();
    ctx.lineWidth = Math.max(3, Math.round(5 * s));
    ctx.strokeStyle = '#6ee7b7';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffffff';
    lines.forEach((line, i) => {
      ctx.fillText(line, cx, cardY + Math.round(24 * s) + lineH * (i + 0.5), cardW - Math.round(48 * s));
    });
  }

  // 4. Bottom 3-option LIKE / COMMENT / SHARE cards + prompt strip
  const bottomLimitY = isPortrait ? Math.round(h * 0.87) : Math.round(h * 0.95);
  const stackW = Math.min(m.contentMaxW, Math.round((isPortrait ? 920 : 1060) * s));
  const stackLeft = m.centerX - stackW / 2;
  const cardGap = Math.round(16 * s);
  const cardW = (stackW - cardGap * 2) / 3;
  const cardH = Math.round(104 * s);
  const cardsY = bottomLimitY - cardH;

  hud.options.forEach((opt, idx) => {
    const isWin = hud.revealed && opt.isWinner;
    const isDim = hud.revealed && !opt.isWinner;
    const x = stackLeft + idx * (cardW + cardGap);
    const badgeColor = CTA_COLORS[opt.cta] ?? '#fcd34d';

    ctx.save();
    if (isDim) ctx.globalAlpha = 0.45;
    drawRoundedRect(ctx, x, cardsY, cardW, cardH, Math.round(20 * s));
    ctx.fillStyle = isWin ? 'rgba(5, 150, 105, 0.96)' : 'rgba(13, 19, 28, 0.92)';
    ctx.fill();
    ctx.lineWidth = Math.max(2, Math.round((isWin ? 5 : 3) * s));
    ctx.strokeStyle = isWin ? '#a7f3d0' : badgeColor;
    ctx.stroke();

    const ctaH = Math.round(34 * s);
    ctx.font = `900 ${Math.max(11, Math.round(17 * s))}px sans-serif`;
    const iconSz = Math.round(20 * s);
    const ctaW = Math.min(cardW - Math.round(14 * s), ctx.measureText(opt.cta).width + iconSz + Math.round(28 * s));
    const ctaX = x + (cardW - ctaW) / 2;
    const ctaY = cardsY + Math.round(14 * s);
    drawRoundedRect(ctx, ctaX, ctaY, ctaW, ctaH, Math.round(9 * s));
    ctx.fillStyle = isWin ? '#a7f3d0' : badgeColor;
    ctx.fill();

    drawCtaVectorIcon(
      ctx,
      opt.cta === 'LIKE' ? 'like' : opt.cta === 'COMMENT' ? 'comment' : 'share',
      ctaX + Math.round(16 * s),
      ctaY + ctaH / 2,
      iconSz,
      '#0f172a',
    );
    ctx.fillStyle = '#0f172a';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(opt.cta, ctaX + Math.round(30 * s), ctaY + ctaH / 2 + 1, ctaW - Math.round(36 * s));

    ctx.fillStyle = '#ffffff';
    ctx.font = `800 ${Math.max(12, Math.round(20 * s))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(opt.label, x + cardW / 2, cardsY + Math.round(74 * s), cardW - Math.round(16 * s));
    if (isWin) drawCheckCircleIcon(ctx, x + cardW - Math.round(18 * s), cardsY + Math.round(18 * s), Math.round(24 * s));
    ctx.restore();
  });

  if (!hud.revealed) {
    const promptH = Math.round(48 * s);
    const promptY = cardsY - promptH - Math.round(14 * s);
    ctx.font = `900 ${Math.max(14, Math.round(24 * s))}px sans-serif`;
    const promptTxt = `${hud.promptText}  ·  ${hud.hintText}`;
    const promptW = Math.min(stackW, ctx.measureText(promptTxt).width + Math.round(52 * s));
    drawRoundedRect(ctx, m.centerX - promptW / 2, promptY, promptW, promptH, Math.round(14 * s));
    ctx.fillStyle = 'rgba(13, 19, 28, 0.9)';
    ctx.fill();
    ctx.lineWidth = Math.max(2, Math.round(2.5 * s));
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.78)';
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(promptTxt, m.centerX, promptY + promptH / 2 + 1, promptW - Math.round(28 * s));
  }

  ctx.restore();
}
