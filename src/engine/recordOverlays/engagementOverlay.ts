import type { EndCtaText, EngageAction, ShowGuessPrompt } from '../../sim/showEngagement.ts';
import { drawVehicleSilhouetteOnCanvas } from './vehicleSilhouette.ts';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

const ACTION_BG: Record<EngageAction, string> = {
  like: '#2563eb',
  subscribe: '#dc2626',
  comment: '#d97706',
};

const ACTION_ICON: Record<EngageAction, string> = {
  like: '👍',
  subscribe: '🔔',
  comment: '💬',
};

function shortLabel(text: string, maxLen: number): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

export function drawGuessPromptOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  prompt: ShowGuessPrompt,
  isPortrait: boolean,
): void {
  const s = Math.min(w, h) / 720;
  ctx.save();

  const cardW = Math.min(w * 0.92, (isPortrait ? 500 : 600) * s);
  const choiceCount = Math.max(1, prompt.choices.length);
  const stackVertical = isPortrait && choiceCount >= 3;
  const hasPics = prompt.choices.some((c) => Boolean(c.assetId));
  const chipH = (stackVertical ? (hasPics ? 56 : 44) : hasPics ? 104 : 56) * s;
  const headerH = (isPortrait ? 72 : 76) * s;
  const pad = 14 * s;
  const gap = 10 * s;
  const bodyH = stackVertical ? choiceCount * chipH + (choiceCount - 1) * gap : chipH;
  const cardH = headerH + bodyH + pad * 2;
  const cardX = (w - cardW) * 0.5;
  const cardY = hasPics ? (h - cardH) * 0.44 : h * (isPortrait ? 0.12 : 0.11);

  ctx.fillStyle = 'rgba(10, 14, 24, 0.86)';
  roundRect(ctx, cardX, cardY, cardW, cardH, 18 * s);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = Math.max(2, 3 * s);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#facc15';
  ctx.font = `900 ${Math.round((isPortrait ? 22 : 25) * s)}px system-ui, sans-serif`;
  ctx.fillText(prompt.title, w * 0.5, cardY + pad + 18 * s, cardW - 24 * s);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = `800 ${Math.round((isPortrait ? 13 : 14) * s)}px system-ui, sans-serif`;
  ctx.fillText(prompt.subtitle, w * 0.5, cardY + pad + 44 * s, cardW - 24 * s);

  const rowTop = cardY + headerH;
  if (stackVertical) {
    prompt.choices.forEach((choice, i) => {
      const cy = rowTop + i * (chipH + gap);
      ctx.fillStyle = ACTION_BG[choice.action];
      roundRect(ctx, cardX + pad, cy, cardW - pad * 2, chipH, 12 * s);
      ctx.fill();
      ctx.strokeStyle = choice.colorHex;
      ctx.lineWidth = Math.max(2, 2.5 * s);
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round(15 * s)}px system-ui, sans-serif`;
      ctx.fillText(`${ACTION_ICON[choice.action]} ${choice.badgeText}`, cardX + pad + 14 * s, cy + chipH * 0.5);

      if (choice.assetId) {
        drawVehicleSilhouetteOnCanvas(ctx, choice.assetId, choice.colorHex, cardX + cardW * 0.43, cy + 6 * s, 88 * s, chipH - 12 * s);
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = '#fef9c3';
      ctx.font = `800 ${Math.round(14 * s)}px system-ui, sans-serif`;
      ctx.fillText(shortLabel(choice.vehicleLabel, 15), cardX + cardW - pad - 14 * s, cy + chipH * 0.5);
    });
  } else {
    const chipW = (cardW - pad * 2 - gap * (choiceCount - 1)) / choiceCount;
    prompt.choices.forEach((choice, i) => {
      const cx = cardX + pad + i * (chipW + gap);
      ctx.fillStyle = ACTION_BG[choice.action];
      roundRect(ctx, cx, rowTop, chipW, chipH, 14 * s);
      ctx.fill();
      ctx.strokeStyle = choice.colorHex;
      ctx.lineWidth = Math.max(2, 3 * s);
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.font = `900 ${Math.round((choiceCount >= 3 ? 13.5 : 16) * s)}px system-ui, sans-serif`;
      ctx.fillText(`${ACTION_ICON[choice.action]} ${choice.badgeText}`, cx + chipW * 0.5, rowTop + (hasPics ? 18 : 21) * s, chipW - 14 * s);

      if (choice.assetId) {
        const picW = Math.min(chipW - 22 * s, 112 * s);
        const picH = 48 * s;
        drawVehicleSilhouetteOnCanvas(ctx, choice.assetId, choice.colorHex, cx + (chipW - picW) * 0.5, rowTop + 30 * s, picW, picH);
      }

      ctx.fillStyle = '#fef9c3';
      ctx.font = `800 ${Math.round((choiceCount >= 3 ? 13.5 : 17) * s)}px system-ui, sans-serif`;
      ctx.fillText(shortLabel(choice.vehicleLabel, choiceCount >= 3 ? 16 : 22), cx + chipW * 0.5, rowTop + (hasPics ? 88 : 46) * s, chipW - 14 * s);
    });
  }

  ctx.restore();
}

export function drawEndCtaOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  cta: EndCtaText,
  isPortrait: boolean,
): void {
  const s = Math.min(w, h) / 720;
  ctx.save();

  const cardW = Math.min(w * 0.92, (isPortrait ? 490 : 700) * s);
  const cardH = (isPortrait ? 96 : 102) * s;
  const cardX = (w - cardW) * 0.5;
  const cardY = h - cardH - (isPortrait ? 132 : 112) * s;

  ctx.fillStyle = 'rgba(6, 78, 59, 0.92)';
  roundRect(ctx, cardX, cardY, cardW, cardH, 18 * s);
  ctx.fill();
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = Math.max(2, 3.5 * s);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fde047';
  ctx.font = `900 ${Math.round((isPortrait ? 26 : 32) * s)}px system-ui, sans-serif`;
  ctx.fillText(`🎉 ${cta.headline}`, w * 0.5, cardY + 32 * s, cardW - 28 * s);

  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${Math.round((isPortrait ? 15 : 19) * s)}px system-ui, sans-serif`;
  ctx.fillText(cta.subline, w * 0.5, cardY + 69 * s, cardW - 28 * s);

  ctx.restore();
}
