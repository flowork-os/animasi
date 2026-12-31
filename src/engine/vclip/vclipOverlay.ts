import type { VClipActiveFrameState, VClipProjectConfig } from '../../sim/vclip/index.ts';
import { getColorGradeSpec } from '../../sim/vclip/index.ts';

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

/**
 * Draws the cinema post-layer over both live preview and offline MP4 export frames:
 * color-grade wash, vignette, 21:9 letterbox, dip-to-black crossfade, opening title card,
 * and smooth fade lyric typography.
 */
export function drawVClipOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: VClipProjectConfig,
  frame: VClipActiveFrameState,
): void {
  ctx.save();
  ctx.clearRect(0, 0, width, height);

  const grade = getColorGradeSpec(frame.segment.colorGrade);
  const isPortrait = height > width;

  // 1) Color-grade atmosphere wash
  ctx.fillStyle = grade.overlayTint;
  ctx.fillRect(0, 0, width, height);

  // 2) Subtle cinema vignette
  const rad = Math.max(width, height) * 0.72;
  const vig = ctx.createRadialGradient(width * 0.5, height * 0.48, rad * 0.3, width * 0.5, height * 0.5, rad);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(5,7,12,0.58)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  // 3) Optional 21:9 cinema letterbox bars (only in landscape)
  const barH = config.letterbox && !isPortrait ? Math.round(height * 0.11) : 0;
  if (barH > 0) {
    ctx.fillStyle = '#050608';
    ctx.fillRect(0, 0, width, barH);
    ctx.fillRect(0, height - barH, width, barH);
  }

  // 4) Opening Title & Artist Card (first ~5s)
  if (frame.titleCardAlpha > 0.01 && config.title.trim()) {
    ctx.save();
    ctx.globalAlpha = frame.titleCardAlpha;
    const cx = width * 0.5;
    const cy = isPortrait ? height * 0.19 : height * 0.245;
    const titleSize = Math.round(Math.min(width, height) * (isPortrait ? 0.068 : 0.058));
    const artistSize = Math.round(titleSize * 0.34);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0,0,0,0.68)';
    ctx.shadowBlur = Math.round(titleSize * 0.35);

    ctx.font = `600 ${titleSize}px "Fraunces", "Georgia", serif`;
    ctx.fillStyle = '#f8f5ef';
    ctx.fillText(config.title.trim(), cx, cy, width * 0.82);

    if (config.artist.trim()) {
      ctx.font = `500 ${artistSize}px "Inter", system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(245, 200, 120, 0.92)';
      ctx.fillText(config.artist.trim().toUpperCase(), cx, cy + titleSize * 0.88, width * 0.72);
    }
    ctx.restore();
  }

  // 5) Active lyric line typography
  if (frame.activeLyric && frame.activeLyric.alpha > 0.01) {
    ctx.save();
    ctx.globalAlpha = frame.activeLyric.alpha;
    const baseSize = Math.round(Math.min(width, height) * (isPortrait ? 0.05 : 0.044));
    ctx.font = `500 ${baseSize}px "Fraunces", "Georgia", serif`;
    ctx.fillStyle = '#f8f5ef';
    ctx.shadowColor = 'rgba(0,0,0,0.82)';
    ctx.shadowBlur = Math.round(baseSize * 0.45);
    ctx.shadowOffsetY = 2;

    const maxW = isPortrait ? width * 0.82 : width * 0.7;
    const lines = wrapLines(ctx, frame.activeLyric.text, maxW);
    const lineH = baseSize * 1.32;

    let x = width * 0.5;
    let y = height - barH - Math.round(height * (isPortrait ? 0.16 : 0.085)) - (lines.length - 1) * lineH;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (config.lyricPosition === 'center_lyric_video') {
      y = height * 0.5 - ((lines.length - 1) * lineH) * 0.5;
    } else if (config.lyricPosition === 'left_editorial' && !isPortrait) {
      x = Math.round(width * 0.08);
      y = height - barH - Math.round(height * 0.12) - (lines.length - 1) * lineH;
      ctx.textAlign = 'left';
    }

    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], x, y + i * lineH, maxW);
    }
    ctx.restore();
  }

  // 6) Dip-to-black crossfade between segments / intro / outro
  if (frame.fadeBlack01 > 0.005) {
    ctx.fillStyle = `rgba(4, 5, 8, ${frame.fadeBlack01.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
}
