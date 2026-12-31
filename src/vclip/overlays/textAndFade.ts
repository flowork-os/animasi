import type { VClipOverlayContext } from './atmosphere.ts';

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else line = test;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

export function drawTitleCard({ ctx, width, height, isPortrait, config, frame }: VClipOverlayContext): void {
  if (frame.titleCardAlpha <= 0.01 || !config.title.trim()) return;
  ctx.save();
  ctx.globalAlpha = frame.titleCardAlpha;
  const cx = width * 0.5;
  const cy = isPortrait ? height * 0.19 : height * 0.245;
  const titleSize = Math.round(Math.min(width, height) * (isPortrait ? 0.068 : 0.058));
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.68)';
  ctx.shadowBlur = Math.round(titleSize * 0.35);
  ctx.font = `600 ${titleSize}px "Fraunces", "Georgia", serif`;
  ctx.fillStyle = '#f8f5ef';
  ctx.fillText(config.title.trim(), cx, cy, width * 0.82);
  if (config.artist.trim()) {
    ctx.font = `500 ${Math.round(titleSize * 0.34)}px "Inter", system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(245, 200, 120, 0.92)';
    ctx.fillText(config.artist.trim().toUpperCase(), cx, cy + titleSize * 0.88, width * 0.72);
  }
  ctx.restore();
}

export function drawLyrics({ ctx, width, height, barH, isPortrait, config, frame }: VClipOverlayContext): void {
  if (!frame.activeLyric || frame.activeLyric.alpha <= 0.01) return;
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
  if (config.lyricPosition === 'center_lyric_video') y = height * 0.5 - ((lines.length - 1) * lineH) * 0.5;
  else if (config.lyricPosition === 'left_editorial' && !isPortrait) {
    x = Math.round(width * 0.08);
    y = height - barH - Math.round(height * 0.12) - (lines.length - 1) * lineH;
    ctx.textAlign = 'left';
  }
  for (let i = 0; i < lines.length; i++) ctx.fillText(lines[i], x, y + i * lineH, maxW);
  ctx.restore();
}

export function drawFadeBlack({ ctx, width, height, frame }: VClipOverlayContext): void {
  if (frame.fadeBlack01 <= 0.005) return;
  ctx.fillStyle = `rgba(4, 5, 8, ${frame.fadeBlack01.toFixed(3)})`;
  ctx.fillRect(0, 0, width, height);
}
