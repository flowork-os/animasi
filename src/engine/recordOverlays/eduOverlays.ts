import { drawCenteredPill, drawRoundedRect } from './canvasPrimitives.ts';
import type { OverlayLayoutMetrics, RecordOverlayState } from './types.ts';

export function drawEduOverlays(
  ctx: CanvasRenderingContext2D,
  state: RecordOverlayState,
  m: OverlayLayoutMetrics,
  hasSpelling: boolean,
): void {
  const s = m.scale;

  // 1. WordBuilderHUD (top-center)
  if (hasSpelling && state.spellingHud) {
    const hud = state.spellingHud;
    const isCeleb = hud.phase === 'celebrating';
    const n = hud.word.length;
    const boxPadX = Math.round(24 * s);
    const boxPadY = Math.round(18 * s);
    const rowW = n * m.wordTileW + Math.max(0, n - 1) * m.wordTileGap;
    const boxW = Math.min(m.contentMaxW, rowW + boxPadX * 2);
    const boxH = m.wordTileH + boxPadY * 2;
    const boxX = m.centerX - boxW / 2;
    const boxY = m.wordHudTopY;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = Math.round(20 * s);
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, Math.round(26 * s));
    if (isCeleb) {
      const grad = ctx.createLinearGradient(boxX, boxY, boxX + boxW, boxY);
      grad.addColorStop(0, '#fbbf24');
      grad.addColorStop(0.5, '#ec4899');
      grad.addColorStop(1, '#38bdf8');
      ctx.fillStyle = grad;
      ctx.fill();
      ctx.lineWidth = Math.max(2, Math.round(5 * s));
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    } else {
      ctx.fillStyle = 'rgba(12, 19, 31, 0.88)';
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, Math.round(3 * s));
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    const startX = m.centerX - rowW / 2;
    const tileFont = Math.max(16, Math.round(m.wordTileH * 0.56));
    for (let i = 0; i < n; i++) {
      const ch = hud.word[i];
      const hit = i < hud.hitCount;
      const isNext = !isCeleb && i === hud.nextLetterIndex;
      const tx = startX + i * (m.wordTileW + m.wordTileGap);
      const ty = boxY + boxPadY;
      const tileColor = hud.colors[i % Math.max(1, hud.colors.length)] ?? '#3b82f6';

      drawRoundedRect(ctx, tx, ty, m.wordTileW, m.wordTileH, Math.round(16 * s));
      ctx.fillStyle = hit ? tileColor : isNext ? 'rgba(30, 41, 59, 0.96)' : 'rgba(15, 23, 42, 0.78)';
      ctx.fill();
      ctx.lineWidth = Math.max(1.5, Math.round((hit || isNext ? 4 : 2.5) * s));
      ctx.strokeStyle = hit ? '#ffffff' : isNext ? '#fcd34d' : 'rgba(100,116,139,0.6)';
      ctx.stroke();

      ctx.fillStyle = hit || isNext ? '#ffffff' : '#64748b';
      ctx.font = `900 ${tileFont}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(ch, tx + m.wordTileW / 2, ty + m.wordTileH / 2 + 1);
    }

    const statusY = boxY + boxH + Math.round(14 * s);
    if (isCeleb) {
      drawCenteredPill(ctx, m.centerX, statusY, `★ ${hud.word}! ★`, m.contentMaxW, Math.round(28 * s), {
        fill: '#ffffff',
        textColor: '#0f172a',
        padX: Math.round(26 * s),
        padY: Math.round(8 * s),
        radius: Math.round(24 * s),
      });
    } else {
      const nextCh = hud.word[hud.nextLetterIndex] ?? '';
      const label = `${hud.wordIndex + 1}/${hud.totalWords} · NEXT ${nextCh} (${hud.secToNextLetter.toFixed(1)}S)`;
      drawCenteredPill(ctx, m.centerX, statusY, label, m.contentMaxW, Math.round(20 * s), {
        fill: 'rgba(12, 19, 31, 0.85)',
        stroke: 'rgba(148,163,184,0.45)',
        strokeW: Math.max(1, Math.round(2 * s)),
        textColor: '#f8fafc',
        padX: Math.round(22 * s),
        padY: Math.round(7 * s),
        radius: Math.round(20 * s),
      });
    }
    ctx.restore();
  }

  // 2. Birthday Banner
  if (state.birthdayActive && !state.birthdayFinale && state.birthdayBannerText) {
    ctx.save();
    const bannerHalf = m.birthdayBannerMaxW / 2;
    const bGrad = ctx.createLinearGradient(m.centerX - bannerHalf, m.birthdayBannerY, m.centerX + bannerHalf, m.birthdayBannerY);
    bGrad.addColorStop(0, '#ec4899');
    bGrad.addColorStop(0.5, '#fbbf24');
    bGrad.addColorStop(1, '#0ea5e9');
    drawCenteredPill(
      ctx,
      m.centerX,
      m.birthdayBannerY,
      state.birthdayBannerText,
      m.birthdayBannerMaxW,
      Math.round((state.isPortrait ? 44 : 38) * s),
      {
        fill: bGrad,
        stroke: '#ffffff',
        strokeW: Math.max(2, Math.round(7 * s)),
        textColor: '#ffffff',
        padX: Math.round(32 * s),
        padY: Math.round(14 * s),
        radius: Math.round(28 * s),
      },
    );
    ctx.restore();
  }

  // 3. Quiz HUD
  if (!hasSpelling && state.quizBanner) {
    const q = state.quizBanner;
    drawCenteredPill(
      ctx,
      m.centerX,
      m.wordHudTopY,
      `FIND IT! ${q.prompt}  [★ ${q.score}]`,
      m.contentMaxW,
      Math.round(30 * s),
      {
        fill: 'rgba(13, 19, 28, 0.92)',
        stroke: '#fbbf24',
        strokeW: Math.max(2, Math.round(4 * s)),
        textColor: '#ffffff',
        padX: Math.round(26 * s),
        padY: Math.round(14 * s),
        radius: Math.round(22 * s),
      },
    );
  }

  // 4. Edu Popup
  if (!hasSpelling && state.eduPopup) {
    const ep = state.eduPopup;
    drawCenteredPill(
      ctx,
      m.centerX,
      m.wordHudTopY + Math.round(80 * s),
      `${ep.big}  ·  ${ep.label}`,
      m.contentMaxW,
      Math.round(42 * s),
      {
        fill: ep.color || '#3b82f6',
        stroke: '#ffffff',
        strokeW: Math.max(2, Math.round(6 * s)),
        textColor: '#ffffff',
        padX: Math.round(34 * s),
        padY: Math.round(16 * s),
        radius: Math.round(26 * s),
      },
    );
  }
}
