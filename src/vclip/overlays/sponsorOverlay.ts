import type { VClipOverlayContext } from './atmosphere.ts';

/**
 * Subtle editorial lower-third partner tag baked into both live preview and MP4 exports.
 * Positioned neatly inside the safe zone clear of lyrics and letterbox bars.
 */
export function drawSponsorLowerThird({
  ctx,
  width,
  height,
  barH,
  isPortrait,
  frame,
  sponsorInfo,
}: VClipOverlayContext): void {
  const alpha = frame.sponsorLowerThirdAlpha ?? 0;
  if (alpha <= 0.01 || !sponsorInfo) return;
  const label = sponsorInfo.label.trim();
  if (!label) return;

  ctx.save();
  ctx.globalAlpha = alpha * 0.92;
  const scaleBase = Math.min(width, height);
  const padX = Math.round(width * (isPortrait ? 0.06 : 0.045));
  const y = barH + Math.round(scaleBase * (isPortrait ? 0.08 : 0.055));
  const tagSize = Math.max(11, Math.round(scaleBase * 0.018));
  const titleSize = Math.max(14, Math.round(scaleBase * 0.028));

  const barW = Math.max(3, Math.round(scaleBase * 0.0045));
  const textX = padX + barW + Math.round(scaleBase * 0.016);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(padX, y - tagSize * 0.65, barW, tagSize * 1.15 + titleSize * 1.05);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 10;

  ctx.font = `600 ${tagSize}px "Inter", system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(245, 198, 108, 0.94)';
  ctx.fillText(sponsorInfo.isExclusive ? 'EXCLUSIVE PARTNER' : 'PRESENTED BY', textX, y - tagSize * 0.65);

  ctx.font = `600 ${titleSize}px "Fraunces", "Georgia", serif`;
  ctx.fillStyle = '#f8f5ef';
  ctx.fillText(label.slice(0, 42), textX, y + tagSize * 0.55, width * 0.56);
  ctx.restore();
}

/** Clean closing sponsor end-slate appearing over the final seconds of the MV outro. */
export function drawSponsorEndSlate({
  ctx,
  width,
  height,
  isPortrait,
  frame,
  sponsorInfo,
}: VClipOverlayContext): void {
  const alpha = frame.sponsorEndSlateAlpha ?? 0;
  if (alpha <= 0.01 || !sponsorInfo) return;
  const label = sponsorInfo.label.trim();
  if (!label) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(7, 10, 16, 0.66)';
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.5;
  const base = Math.min(width, height);
  const eyeSize = Math.max(12, Math.round(base * (isPortrait ? 0.028 : 0.022)));
  const titleSize = Math.max(22, Math.round(base * (isPortrait ? 0.064 : 0.056)));
  const subSize = Math.max(13, Math.round(base * (isPortrait ? 0.032 : 0.024)));

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Minimal gold hairline rule
  const ruleW = Math.round(Math.min(width, height) * 0.14);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(cx - ruleW * 0.5, cy - titleSize * 1.15, ruleW, 2);

  ctx.font = `600 ${eyeSize}px "Inter", system-ui, sans-serif`;
  ctx.fillStyle = 'rgba(245, 198, 108, 0.92)';
  ctx.fillText(sponsorInfo.isExclusive ? 'EXCLUSIVE SPONSOR' : 'SUPPORTED BY', cx, cy - titleSize * 0.72);

  ctx.font = `600 ${titleSize}px "Fraunces", "Georgia", serif`;
  ctx.fillStyle = '#f8f5ef';
  ctx.fillText(label.slice(0, 44), cx, cy, width * 0.8);

  if (sponsorInfo.subtext.trim()) {
    ctx.font = `400 ${subSize}px "Inter", system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.86)';
    ctx.fillText(sponsorInfo.subtext.trim().slice(0, 72), cx, cy + titleSize * 0.82, width * 0.78);
  }
  ctx.restore();
}
