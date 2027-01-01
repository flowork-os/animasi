import type { VClipTypographyStyleId } from '../../sim/vclip/director.ts';

interface ExtraTitleArgs {
  ctx: CanvasRenderingContext2D;
  typo: VClipTypographyStyleId;
  title: string;
  artist: string;
  width: number;
  height: number;
  base: number;
  isPortrait: boolean;
}

/**
 * Renders the 4 extra Fase 7 editorial title card layouts:
 * film_yellow, neon_outline, typewriter, and karaoke_minimal.
 */
export function drawExtraTitleCard({ ctx, typo, title, artist, width, height, base, isPortrait }: ExtraTitleArgs): boolean {
  const cx = width * 0.5;
  const cy = isPortrait ? height * 0.2 : height * 0.245;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (typo === 'film_yellow') {
    ctx.font = `italic 600 ${Math.round(base * 0.92)}px "Georgia", serif`;
    ctx.fillStyle = '#fde047';
    ctx.strokeStyle = 'rgba(0,0,0,0.88)';
    ctx.lineWidth = Math.max(2, Math.round(base * 0.1));
    ctx.strokeText(title, cx, cy, width * 0.8);
    ctx.fillText(title, cx, cy, width * 0.8);
    if (artist) {
      ctx.font = `500 ${Math.round(base * 0.28)}px "Inter", system-ui, sans-serif`;
      ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
      ctx.fillText(artist, cx, cy + base * 0.86, width * 0.68);
    }
    return true;
  }
  if (typo === 'neon_outline') {
    ctx.font = `700 ${Math.round(base * 1.06)}px "Inter", system-ui, sans-serif`;
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = Math.round(base * 0.55);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = Math.max(2, Math.round(base * 0.055));
    ctx.strokeText(title, cx, cy, width * 0.82);
    ctx.fillStyle = 'rgba(240, 249, 255, 0.92)';
    ctx.fillText(title, cx, cy, width * 0.82);
    if (artist) {
      ctx.shadowColor = '#f472b6';
      ctx.font = `600 ${Math.round(base * 0.28)}px "Inter", system-ui, sans-serif`;
      ctx.fillStyle = '#fbcfe8';
      ctx.fillText(artist, cx, cy + base * 0.88, width * 0.7);
    }
    return true;
  }
  if (typo === 'typewriter') {
    ctx.font = `500 ${Math.round(base * 0.82)}px "JetBrains Mono", "Courier New", monospace`;
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`[ ${title} ]`, cx, cy, width * 0.82);
    if (artist) {
      ctx.font = `400 ${Math.round(base * 0.26)}px "JetBrains Mono", "Courier New", monospace`;
      ctx.fillStyle = 'rgba(226, 232, 240, 0.82)';
      ctx.fillText(`// ${artist}`, cx, cy + base * 0.82, width * 0.7);
    }
    return true;
  }
  if (typo === 'karaoke_minimal') {
    const padX = Math.round(base * 0.55);
    ctx.font = `600 ${Math.round(base * 0.78)}px "Inter", system-ui, sans-serif`;
    const tw = Math.min(width * 0.78, ctx.measureText(title).width);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.62)';
    ctx.fillRect(cx - tw * 0.5 - padX, cy - base * 0.56, tw + padX * 2, base * 1.12);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(title, cx, cy, width * 0.76);
    if (artist) {
      ctx.font = `500 ${Math.round(base * 0.26)}px "Inter", system-ui, sans-serif`;
      ctx.fillStyle = '#38bdf8';
      ctx.fillText(artist, cx, cy + base * 0.88, width * 0.66);
    }
    return true;
  }
  return false;
}

export function resolveExtraLyricStyle(typo: VClipTypographyStyleId, baseSize: number, isChorus: boolean) {
  if (typo === 'film_yellow') {
    return {
      font: `italic 600 ${baseSize}px "Georgia", serif`,
      baseFill: '#fde047',
      activeFill: '#fef08a',
      dimFill: 'rgba(253, 224, 71, 0.52)',
    };
  }
  if (typo === 'neon_outline') {
    return {
      font: `${isChorus ? 700 : 600} ${baseSize}px "Inter", system-ui, sans-serif`,
      baseFill: '#e0f2fe',
      activeFill: '#38bdf8',
      dimFill: 'rgba(186, 230, 253, 0.5)',
    };
  }
  if (typo === 'typewriter') {
    return {
      font: `500 ${Math.round(baseSize * 0.88)}px "JetBrains Mono", "Courier New", monospace`,
      baseFill: '#f1f5f9',
      activeFill: '#f59e0b',
      dimFill: 'rgba(226, 232, 240, 0.48)',
    };
  }
  if (typo === 'karaoke_minimal') {
    return {
      font: `600 ${baseSize}px "Inter", system-ui, sans-serif`,
      baseFill: '#f8fafc',
      activeFill: '#22d3ee',
      dimFill: 'rgba(248, 250, 252, 0.46)',
    };
  }
  return null;
}
