import type { FactoryHookOverlayState } from '../../sim/videoGen/seriesFactory.ts';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const ACTION_BG = {
  like: '#2563eb',
  subscribe: '#dc2626',
  comment: '#d97706',
} as const;

const ACTION_EMOJI = {
  like: '👍',
  subscribe: '🔔',
  comment: '💬',
} as const;

/**
 * Draws the high-retention 2-second opening hook banner directly onto the export canvas:
 * bold pulsing headline, highlight flash frame, progress bar, and Like/Subscribe/Comment strip.
 */
export function drawVideoGenHookOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hook: FactoryHookOverlayState,
  isPortrait: boolean,
): void {
  const s = Math.min(w, h) / 720;
  ctx.save();

  // Punchy red/yellow impact vignette frame during the opening 2 seconds
  if (hook.flash01 > 0.01) {
    ctx.fillStyle = `rgba(255, 255, 255, ${hook.flash01 * 0.34})`;
    ctx.fillRect(0, 0, w, h);
  }
  const borderPad = 8 * s;
  ctx.strokeStyle = 'rgba(250, 204, 21, 0.92)';
  ctx.lineWidth = Math.max(4, 10 * s);
  ctx.strokeRect(borderPad, borderPad, w - borderPad * 2, h - borderPad * 2);

  // Subtle top scrim for strong contrast
  const topGrad = ctx.createLinearGradient(0, 0, 0, h * 0.42);
  topGrad.addColorStop(0, 'rgba(6, 10, 20, 0.84)');
  topGrad.addColorStop(1, 'rgba(6, 10, 20, 0)');
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, w, h * 0.42);

  // Hook card anchored cleanly near upper-center so vehicle action remains clear underneath
  const cardW = Math.min(w * 0.92, (isPortrait ? 520 : 680) * s);
  const choiceCount = Math.max(1, hook.prompt.choices.length);
  const cardH = (isPortrait ? 148 : 138) * s;
  const cardX = (w - cardW) * 0.5;
  const cardY = h * (isPortrait ? 0.11 : 0.08);
  const pulse = 1 + Math.sin(hook.progress01 * Math.PI * 6) * 0.018;

  ctx.translate(w * 0.5, cardY + cardH * 0.5);
  ctx.scale(pulse, pulse);
  ctx.translate(-w * 0.5, -(cardY + cardH * 0.5));

  ctx.fillStyle = 'rgba(10, 14, 24, 0.92)';
  roundRect(ctx, cardX, cardY, cardW, cardH, 18 * s);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = Math.max(2, 3.5 * s);
  ctx.stroke();

  // Red badge strip
  const badgeW = Math.min(cardW - 36 * s, 290 * s);
  const badgeH = 26 * s;
  const badgeX = (w - badgeW) * 0.5;
  const badgeY = cardY - badgeH * 0.45;
  ctx.fillStyle = '#dc2626';
  roundRect(ctx, badgeX, badgeY, badgeW, badgeH, 13 * s);
  ctx.fill();
  ctx.strokeStyle = '#fde047';
  ctx.lineWidth = Math.max(1.5, 2 * s);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${Math.round(12 * s)}px system-ui, sans-serif`;
  ctx.fillText(hook.badgeText, w * 0.5, badgeY + badgeH * 0.52, badgeW - 14 * s);

  // Main headline
  ctx.fillStyle = '#fde047';
  ctx.font = `900 ${Math.round((isPortrait ? 24 : 28) * s)}px system-ui, sans-serif`;
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.lineWidth = Math.max(3, 6 * s);
  ctx.strokeText(hook.title, w * 0.5, cardY + 42 * s, cardW - 28 * s);
  ctx.fillText(hook.title, w * 0.5, cardY + 42 * s, cardW - 28 * s);

  // Subtitle
  ctx.fillStyle = '#e2e8f0';
  ctx.font = `800 ${Math.round((isPortrait ? 13 : 14) * s)}px system-ui, sans-serif`;
  ctx.fillText(hook.subtitle, w * 0.5, cardY + 69 * s, cardW - 28 * s);

  // Action pills (2 for VS / 3 for multi-contender)
  const gap = 10 * s;
  const padX = 16 * s;
  const chipW = (cardW - padX * 2 - gap * (choiceCount - 1)) / choiceCount;
  const chipH = 38 * s;
  const chipY = cardY + cardH - chipH - 18 * s;
  hook.prompt.choices.forEach((choice, i) => {
    const cx = cardX + padX + i * (chipW + gap);
    ctx.fillStyle = ACTION_BG[choice.action];
    roundRect(ctx, cx, chipY, chipW, chipH, 10 * s);
    ctx.fill();
    ctx.strokeStyle = choice.colorHex;
    ctx.lineWidth = Math.max(1.5, 2.5 * s);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.font = `900 ${Math.round((choiceCount >= 3 ? 12.5 : 14) * s)}px system-ui, sans-serif`;
    ctx.fillText(`${ACTION_EMOJI[choice.action]} ${choice.badgeText}`, cx + chipW * 0.5, chipY + chipH * 0.52, chipW - 10 * s);
  });

  // 2-second urgency progress bar along bottom edge of card
  const barX = cardX + 18 * s;
  const barW = cardW - 36 * s;
  const barH = 5 * s;
  const barY = cardY + cardH - 10 * s;
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  roundRect(ctx, barX, barY, barW, barH, 3 * s);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  const fillW = Math.max(4 * s, barW * (1 - hook.progress01));
  roundRect(ctx, barX, barY, fillW, barH, 3 * s);
  ctx.fill();

  ctx.restore();
}
