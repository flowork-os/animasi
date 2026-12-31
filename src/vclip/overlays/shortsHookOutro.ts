import type { VClipOverlayContext } from './atmosphere.ts';

/**
 * Baked opening 1.5s lyric teaser hook & closing 2.2s full-MV CTA bridge
 * for VC-15 Multi-Shorts vertical 9:16 exports.
 */
export function drawShortsHookOutro({
  ctx,
  width,
  height,
  isPortrait,
  config,
  frame,
}: VClipOverlayContext): void {
  const s = config.activeShortOverlay;
  if (!s) return;

  const elapsed = frame.timeSec - s.startSec;
  const remaining = s.endSec - frame.timeSec;
  if (elapsed < 0 || remaining < 0) return;

  const base = Math.min(width, height);

  // 1) Opening 1.6s lyric teaser hook
  if (elapsed <= 1.6 && s.teaserText.trim()) {
    const a = elapsed < 0.25 ? elapsed / 0.25 : elapsed > 1.2 ? (1.6 - elapsed) / 0.4 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.fillStyle = 'rgba(7, 10, 16, 0.56)';
    ctx.fillRect(0, 0, width, height);

    const eyeFs = Math.max(11, Math.round(base * (isPortrait ? 0.032 : 0.024)));
    const mainFs = Math.max(18, Math.round(base * (isPortrait ? 0.068 : 0.056)));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `700 ${eyeFs}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = '#fbbf24';
    ctx.fillText('LYRIC TEASER', width * 0.5, height * 0.42);
    ctx.font = `italic 600 ${mainFs}px Georgia, serif`;
    ctx.fillStyle = '#f8fafc';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 14;
    ctx.fillText(`“${s.teaserText.trim()}”`, width * 0.5, height * 0.5, width * 0.84);
    ctx.restore();
  }

  // 2) Closing 2.2s outro CTA bridge back to Full MV
  if (remaining <= 2.2 && s.ctaText.trim()) {
    const a = remaining < 0.35 ? 1 : Math.min(1, (2.2 - remaining) / 0.45);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.fillStyle = 'rgba(7, 10, 16, 0.62)';
    ctx.fillRect(0, height * 0.68, width, height * 0.32);

    const titleFs = Math.max(14, Math.round(base * (isPortrait ? 0.048 : 0.036)));
    const subFs = Math.max(11, Math.round(base * (isPortrait ? 0.03 : 0.024)));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(width * 0.38, height * 0.77, width * 0.24, 2.5);
    ctx.font = `700 ${titleFs}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = '#fef3c7';
    ctx.fillText(s.ctaText.trim(), width * 0.5, height * 0.83, width * 0.86);
    ctx.font = `500 ${subFs}px system-ui, -apple-system, sans-serif`;
    ctx.fillStyle = 'rgba(226, 232, 240, 0.86)';
    ctx.fillText(config.title.trim().slice(0, 42), width * 0.5, height * 0.89, width * 0.82);
    ctx.restore();
  }
}
