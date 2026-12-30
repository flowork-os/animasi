import type { OverlayLayoutMetrics } from './types.ts';

/**
 * Pure layout calculator for recorded video overlays (both 9:16 Shorts and 16:9).
 * Guarantees dead-center X alignment, zero vertical overlap between WordBuilderHUD
 * and Birthday Banner, and Shorts-safe bottom margins.
 */
export function computeOverlayLayout(
  w: number,
  h: number,
  hasSpellingHud: boolean,
  letterCount: number,
): OverlayLayoutMetrics {
  const isPortrait = h > w;
  const scale = isPortrait
    ? Math.max(0.45, Math.min(2.0, w / 1080))
    : Math.max(0.45, Math.min(2.0, h / 1080));
  const safePadX = isPortrait ? Math.round(w * 0.06) : Math.round(w * 0.05);
  const contentMaxW = Math.max(120, w - safePadX * 2);
  const centerX = w / 2;

  const wordHudTopY = isPortrait ? Math.round(h * 0.085) : Math.round(h * 0.06);
  const nLetters = Math.max(1, letterCount);
  const idealGap = Math.round(14 * scale);
  const idealTileW = Math.round((isPortrait ? 92 : 76) * scale);
  const maxInnerW = contentMaxW - Math.round(52 * scale);
  const fitTileW = Math.floor((maxInnerW - idealGap * (nLetters - 1)) / nLetters);
  const wordTileW = Math.max(24, Math.min(idealTileW, fitTileW));
  const wordTileH = Math.round(wordTileW * 1.12);
  const wordTileGap = Math.max(4, Math.min(idealGap, Math.floor(wordTileW * 0.16)));

  const wordHudBottomY = hasSpellingHud
    ? wordHudTopY + wordTileH + Math.round(92 * scale)
    : Math.round(h * 0.08);
  const birthdayBannerY = hasSpellingHud
    ? Math.max(wordHudBottomY, wordHudTopY + wordTileH + Math.round(88 * scale))
    : wordHudTopY;
  const birthdayBannerMaxW = contentMaxW;

  const finaleCenterY = isPortrait ? Math.round(h * 0.43) : Math.round(h * 0.46);
  const finaleCardW = Math.min(contentMaxW, Math.round((isPortrait ? 920 : 880) * scale));

  // Stay cleanly above YouTube Shorts bottom title/audio bar in 9:16
  const ctaBottomY = isPortrait ? Math.round(h * 0.815) : Math.round(h * 0.885);
  const ctaMaxW = Math.min(contentMaxW, Math.round((isPortrait ? 920 : 1080) * scale));

  return {
    scale,
    safePadX,
    contentMaxW,
    centerX,
    wordHudTopY,
    wordTileW,
    wordTileH,
    wordTileGap,
    birthdayBannerY,
    birthdayBannerMaxW,
    finaleCenterY,
    finaleCardW,
    ctaBottomY,
    ctaMaxW,
  };
}

/**
 * Splits text into wrapped lines that fit inside maxWidth using a pluggable width measurer.
 */
export function wrapTextLines(
  text: string,
  maxWidth: number,
  measureWidth: (s: string) => number,
  maxLines = 4,
): string[] {
  const clean = text.trim().replace(/\s+/g, ' ');
  if (!clean) return [];
  const words = clean.split(' ');
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (measureWidth(candidate) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
      if (lines.length === maxLines - 1) {
        const rest = words.slice(i).join(' ');
        current = rest;
        break;
      }
    }
  }
  lines.push(current);
  return lines.slice(0, maxLines);
}
