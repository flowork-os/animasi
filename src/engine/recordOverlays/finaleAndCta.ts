import { drawCenteredPill, drawRoundedRect } from './canvasPrimitives.ts';
import { wrapTextLines } from './layout.ts';
import type { OverlayLayoutMetrics, RecordOverlayState } from './types.ts';

export function drawFinaleAndCtaOverlays(
  ctx: CanvasRenderingContext2D,
  state: RecordOverlayState,
  m: OverlayLayoutMetrics,
): void {
  const s = m.scale;

  // 5. Grand Fireworks Birthday Finale Card (dead-center!)
  if (state.birthdayFinale) {
    const f = state.birthdayFinale;
    const cardW = m.finaleCardW;
    const innerW = cardW - Math.round(64 * s);
    ctx.save();

    let nameFont = Math.round((state.isPortrait ? 116 : 96) * s);
    const nameText = `${f.name.toUpperCase()}!`;
    ctx.font = `900 ${nameFont}px sans-serif`;
    while (nameFont > 24 && ctx.measureText(nameText).width > innerW) {
      nameFont -= 4;
      ctx.font = `900 ${nameFont}px sans-serif`;
    }

    const msgFont = Math.round((state.isPortrait ? 30 : 26) * s);
    ctx.font = `800 ${msgFont}px sans-serif`;
    const msgLines = wrapTextLines(f.message.toUpperCase(), innerW, (t) => ctx.measureText(t).width, 2);

    const wishFont = Math.round((state.isPortrait ? 26 : 22) * s);
    ctx.font = `700 ${wishFont}px sans-serif`;
    const wishLines = wrapTextLines(f.wishLine, innerW - Math.round(28 * s), (t) => ctx.measureText(t).width, 2);

    const padV = Math.round(36 * s);
    const gap1 = Math.round(14 * s);
    const gap2 = Math.round(22 * s);
    const msgH = msgLines.length * (msgFont * 1.24);
    const nameH = nameFont * 1.08;
    const wishBoxH = wishLines.length * (wishFont * 1.26) + Math.round(20 * s);
    const cardH = padV * 2 + msgH + gap1 + nameH + gap2 + wishBoxH;
    const cardX = m.centerX - cardW / 2;
    const cardY = m.finaleCenterY - cardH / 2;

    ctx.shadowColor = 'rgba(250, 204, 21, 0.75)';
    ctx.shadowBlur = Math.round(44 * s);
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, Math.round(36 * s));
    const fg = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY + cardH);
    fg.addColorStop(0, 'rgba(219, 39, 119, 0.96)');
    fg.addColorStop(0.5, 'rgba(245, 158, 11, 0.96)');
    fg.addColorStop(1, 'rgba(147, 51, 234, 0.96)');
    ctx.fillStyle = fg;
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(3, Math.round(8 * s));
    ctx.strokeStyle = '#fef08a';
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    let cy = cardY + padV;

    ctx.fillStyle = '#fef08a';
    ctx.font = `800 ${msgFont}px sans-serif`;
    for (const line of msgLines) {
      ctx.fillText(line, m.centerX, cy + msgFont * 0.62, innerW);
      cy += msgFont * 1.24;
    }
    cy += gap1;

    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = Math.round(12 * s);
    ctx.shadowOffsetY = Math.round(4 * s);
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${nameFont}px sans-serif`;
    ctx.fillText(nameText, m.centerX, cy + nameH * 0.5, innerW);
    ctx.shadowBlur = 0;
    ctx.shadowOffsetY = 0;
    cy += nameH + gap2;

    const wishW = Math.min(innerW, Math.max(Math.round(280 * s), cardW - Math.round(84 * s)));
    drawRoundedRect(ctx, m.centerX - wishW / 2, cy, wishW, wishBoxH, Math.round(20 * s));
    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.fill();
    ctx.fillStyle = '#fef08a';
    ctx.font = `700 ${wishFont}px sans-serif`;
    let wy = cy + Math.round(10 * s);
    for (const line of wishLines) {
      ctx.fillText(line, m.centerX, wy + wishFont * 0.63, wishW - Math.round(20 * s));
      wy += wishFont * 1.26;
    }
    ctx.restore();
  }

  // 6. Driver Speech Bubble CTA
  if (state.driverCtaMsg) {
    ctx.save();
    const maxW = m.ctaMaxW;
    const badgeSz = Math.round(52 * s);
    const padX = Math.round(24 * s);
    const padY = Math.round(18 * s);
    const gap = Math.round(16 * s);
    const textMaxW = Math.max(80, maxW - padX * 2 - badgeSz - gap);
    const fontSz = Math.round((state.isPortrait ? 30 : 24) * s);
    ctx.font = `800 ${fontSz}px sans-serif`;
    const lines = wrapTextLines(state.driverCtaMsg, textMaxW, (t) => ctx.measureText(t).width, 3);
    const maxLineW = lines.reduce((acc, l) => Math.max(acc, ctx.measureText(l).width), 0);
    const bubbleW = Math.min(maxW, padX * 2 + badgeSz + gap + maxLineW);
    const textH = lines.length * (fontSz * 1.26);
    const bubbleH = Math.max(badgeSz + padY * 1.4, textH + padY * 2);
    const bx = m.centerX - bubbleW / 2;
    const by = m.ctaBottomY - bubbleH;

    ctx.shadowColor = 'rgba(0,0,0,0.4)';
    ctx.shadowBlur = Math.round(22 * s);
    drawRoundedRect(ctx, bx, by, bubbleW, bubbleH, Math.round(24 * s));
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = Math.max(2, Math.round(6 * s));
    ctx.strokeStyle = '#fbbf24';
    ctx.stroke();

    const cx = bx + padX + badgeSz / 2;
    const cy = by + bubbleH / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, badgeSz / 2, 0, Math.PI * 2);
    ctx.fillStyle = '#f43f5e';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round(fontSz * 1.05)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('!', cx, cy + 1);

    ctx.fillStyle = '#0f172a';
    ctx.font = `800 ${fontSz}px sans-serif`;
    ctx.textAlign = 'left';
    const tx = bx + padX + badgeSz + gap;
    let ty = by + (bubbleH - textH) / 2;
    for (const line of lines) {
      ctx.fillText(line, tx, ty + fontSz * 0.63, textMaxW);
      ty += fontSz * 1.26;
    }
    ctx.restore();
  }

  // 7. Rescue Story Subtitle
  if (!state.driverCtaMsg && state.rescueSubtitle) {
    drawCenteredPill(
      ctx,
      m.centerX,
      m.ctaBottomY - Math.round(62 * s),
      state.rescueSubtitle,
      m.ctaMaxW,
      Math.round(24 * s),
      {
        fill: 'rgba(2, 6, 23, 0.92)',
        stroke: '#fbbf24',
        strokeW: Math.max(2, Math.round(3 * s)),
        textColor: '#fde68a',
        padX: Math.round(26 * s),
        padY: Math.round(12 * s),
        radius: Math.round(18 * s),
      },
    );
  }
}
