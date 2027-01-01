import { DEFAULT_VCLIP_DIRECTOR_SETTINGS } from '../../sim/vclip/director.ts';
import { resolveProjectVisualDna } from '../../sim/vclip/visualDna.ts';
import type { VClipOverlayContext } from './atmosphere.ts';
import { drawKineticLyricLines } from './kineticLyrics.ts';
import { drawExtraTitleCard, resolveExtraLyricStyle } from './typographyExtra.ts';

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = w; }
    else line = test;
  }
  if (line) lines.push(line);
  return lines.slice(0, 3);
}

/**
 * Editorial title cards & lyric typography supporting 8 distinct visual layouts:
 * cinema_serif, editorial_mag, jp_vertical, bold_chorus, film_yellow, neon_outline, typewriter, karaoke_minimal.
 */
export function drawEditorialTitleCard(ov: VClipOverlayContext): void {
  const { ctx, width, height, barH, isPortrait, config, frame } = ov;
  if (frame.titleCardAlpha <= 0.01 || !config.title.trim()) return;
  const typo = (config.director ?? DEFAULT_VCLIP_DIRECTOR_SETTINGS).typographyStyle;
  const dna = resolveProjectVisualDna(config);
  const title = config.title.trim();
  const artist = config.artist.trim().toUpperCase();
  const base = Math.round(Math.min(width, height) * (isPortrait ? 0.068 : 0.058));

  ctx.save();
  ctx.globalAlpha = frame.titleCardAlpha;
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = Math.round(base * 0.48);
  ctx.strokeStyle = 'rgba(5,7,12,0.55)';
  ctx.lineWidth = Math.max(2, Math.round(base * 0.08));
  ctx.lineJoin = 'round';

  if (typo === 'editorial_mag') {
    const x = Math.round(width * 0.075);
    const y = barH + Math.round(height * 0.14);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = '#f5c878';
    ctx.fillRect(x, y - 10, Math.round(base * 0.9), 3);
    ctx.font = `700 ${base}px "Inter", system-ui, sans-serif`;
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(title, x, y, width * 0.62);
    if (artist) {
      ctx.font = `500 ${Math.round(base * 0.3)}px "Inter", system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
      ctx.fillText(`OFFICIAL MV  ·  ${artist}`, x, y + base * 1.15, width * 0.56);
    }
  } else if (typo === 'jp_vertical' && !isPortrait) {
    const safeH = height - barH * 2 - 56;
    const words = title.split(/\s+/).filter(Boolean);
    const colSize = Math.max(14, Math.round(Math.min(base * 0.44, safeH / 10)));
    const step = Math.round(colSize * 1.18);
    const maxPerCol = Math.max(6, Math.floor(safeH / step));
    const cols: string[][] = [];
    let cur: string[] = [];
    for (const w of words) {
      const letters = Array.from(w);
      if (cur.length > 0 && cur.length + 1 + letters.length > maxPerCol) {
        cols.push(cur);
        cur = [];
      } else if (cur.length > 0) {
        cur.push(' ');
      }
      cur.push(...letters);
      if (cur.length >= maxPerCol) {
        cols.push(cur.slice(0, maxPerCol));
        cur = cur.slice(maxPerCol);
      }
    }
    if (cur.length > 0) cols.push(cur);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `600 ${colSize}px "Fraunces", "Georgia", serif`;
    ctx.fillStyle = '#fef9ef';
    cols.slice(0, 4).forEach((colChars, colIdx) => {
      const colX = Math.round(width * 0.935 - colIdx * (colSize * 1.55));
      colChars.forEach((ch, row) => {
        if (ch !== ' ') ctx.fillText(ch, colX, barH + 38 + row * step);
      });
    });
  } else if (drawExtraTitleCard({ ctx, typo, title, artist, width, height, base, isPortrait })) {
    // rendered by extra typography plugin
  } else if (dna?.titleLayout === 'bottom_left' && !isPortrait) {
    const x = Math.round(width * 0.065), y = height - barH - Math.round(height * 0.24);
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillStyle = dna.lyricAccentHex; ctx.fillRect(x, y - 10, Math.round(base * 0.85), 3);
    ctx.font = `700 ${base}px ${dna.lyricFontFamily}`; ctx.fillStyle = dna.lyricBaseHex;
    ctx.strokeText(title, x, y, width * 0.65); ctx.fillText(title, x, y, width * 0.65);
    if (artist) {
      ctx.font = `500 ${Math.round(base * 0.32)}px "Inter", system-ui, sans-serif`;
      ctx.fillStyle = dna.lyricAccentHex; ctx.fillText(artist, x, y + base * 1.12, width * 0.56);
    }
  } else {
    const cx = width * 0.5;
    const cy = dna?.titleLayout === 'clean_upper' ? (isPortrait ? height * 0.14 : height * 0.175) : (isPortrait ? height * 0.19 : height * 0.245);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const fontFamily = dna?.lyricFontFamily ?? (typo === 'bold_chorus' ? '"Inter", system-ui, sans-serif' : '"Fraunces", "Georgia", serif');
    ctx.font = `${typo === 'bold_chorus' ? 800 : 600} ${Math.round(base * (typo === 'bold_chorus' ? 1.12 : 1))}px ${fontFamily}`;
    ctx.fillStyle = dna?.lyricBaseHex ?? '#f8f5ef';
    ctx.strokeText(title, cx, cy, width * 0.82); ctx.fillText(title, cx, cy, width * 0.82);
    if (artist) {
      ctx.font = `500 ${Math.round(base * 0.34)}px "Inter", system-ui, sans-serif`;
      ctx.fillStyle = dna?.lyricAccentHex ?? 'rgba(245, 200, 120, 0.92)';
      ctx.fillText(artist, cx, cy + base * 0.9, width * 0.72);
    }
  }
  ctx.restore();
}

export function drawEditorialLyrics(ov: VClipOverlayContext): void {
  const { ctx, width, height, barH, isPortrait, config, frame } = ov;
  if (!frame.activeLyric || frame.activeLyric.alpha <= 0.01) return;
  const typo = (config.director ?? DEFAULT_VCLIP_DIRECTOR_SETTINGS).typographyStyle;
  const dna = resolveProjectVisualDna(config);
  const isChorus = frame.segment.sectionKind === 'chorus';

  ctx.save();
  ctx.globalAlpha = frame.activeLyric.alpha;
  const scaleMul = typo === 'bold_chorus' && isChorus ? 1.28 : 1.0;
  const baseSize = Math.round(Math.min(width, height) * (isPortrait ? 0.05 : 0.044) * scaleMul);
  const extraLyric = resolveExtraLyricStyle(typo, baseSize, isChorus);
  ctx.font = extraLyric?.font ?? `${isChorus ? 700 : 500} ${baseSize}px ${dna?.lyricFontFamily ?? '"Fraunces", "Georgia", serif'}`;
  ctx.fillStyle = extraLyric?.baseFill ?? (isChorus ? (dna?.lyricAccentHex ?? '#fde68a') : (dna?.lyricBaseHex ?? '#f8f5ef'));
  ctx.shadowColor = 'rgba(0,0,0,0.82)';
  ctx.shadowBlur = Math.round(baseSize * 0.45);
  ctx.shadowOffsetY = 2;

  const maxW = isPortrait ? width * 0.82 : width * 0.7;
  const lines = wrapLines(ctx, frame.activeLyric.text, maxW);
  const lineH = baseSize * 1.32;
  let x = width * 0.5;
  let y = height - barH - Math.round(height * (isPortrait ? 0.16 : 0.085)) - (lines.length - 1) * lineH;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

  if (config.lyricPosition === 'center_lyric_video' || (typo === 'bold_chorus' && isChorus)) {
    y = height * 0.5 - ((lines.length - 1) * lineH) * 0.5;
  } else if ((config.lyricPosition === 'left_editorial' || typo === 'editorial_mag') && !isPortrait) {
    x = Math.round(width * 0.08);
    y = height - barH - Math.round(height * 0.12) - (lines.length - 1) * lineH;
    ctx.textAlign = 'left';
  }
  if (config.kineticLyrics !== false && typeof frame.activeLyric.lineProgress01 === 'number') {
    drawKineticLyricLines({
      ctx,
      lines,
      x,
      y,
      lineH,
      maxW,
      textAlign: ctx.textAlign,
      lineProgress01: frame.activeLyric.lineProgress01,
      baseFill: extraLyric?.baseFill ?? (isChorus ? (dna?.lyricAccentHex ?? '#fde68a') : (dna?.lyricBaseHex ?? '#f8f5ef')),
      activeFill: extraLyric?.activeFill ?? (dna?.lyricAccentHex ?? '#fbbf24'),
      dimFill: extraLyric?.dimFill ?? (dna?.lyricDimRgba ?? 'rgba(248, 245, 239, 0.52)'),
    });
  } else {
    lines.forEach((ln, i) => ctx.fillText(ln, x, y + i * lineH, maxW));
  }
  ctx.restore();
}
