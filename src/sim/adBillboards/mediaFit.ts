import { AD_STYLE_DIMS } from './constants.ts';
import type { AdBillboardCollider, AdFrameStyle } from './types.ts';

/**
 * Evaluates how well an uploaded image/video's pixel aspect ratio matches the chosen frame style.
 */
export function evaluateMediaFit(
  mediaWidth: number | undefined,
  mediaHeight: number | undefined,
  style: AdFrameStyle,
): {
  status: 'ideal' | 'ok' | 'mismatch';
  suggestedStyle: AdFrameStyle;
  ratioLabel: string;
  message: string;
} {
  if (!mediaWidth || !mediaHeight || mediaWidth <= 0 || mediaHeight <= 0) {
    return {
      status: 'ok',
      suggestedStyle: style,
      ratioLabel: AD_STYLE_DIMS[style].ratioLabel,
      message: `Ideal: ${AD_STYLE_DIMS[style].recommendedPx}`,
    };
  }
  const actual = mediaWidth / mediaHeight;
  const dims = AD_STYLE_DIMS[style];
  const target = dims.boardW / dims.boardH;
  const relDiff = Math.abs(Math.log(actual / target));

  let suggestedStyle: AdFrameStyle = 'videotron';
  if (actual < 0.85) suggestedStyle = 'totem';
  else if (actual >= 2.05) suggestedStyle = 'billboard';
  else suggestedStyle = 'videotron';

  const ratioLabel =
    actual >= 1
      ? `${actual.toFixed(2)}:1`
      : `1:${(1 / actual).toFixed(2)}`;

  if (relDiff <= 0.25) {
    return {
      status: 'ideal',
      suggestedStyle,
      ratioLabel,
      message: `${mediaWidth}×${mediaHeight} px · Pas di ${dims.label}`,
    };
  }
  if (relDiff <= 0.55) {
    return {
      status: 'ok',
      suggestedStyle,
      ratioLabel,
      message: `${mediaWidth}×${mediaHeight} px · Cukup pas (pilih Utuh jika terpotong)`,
    };
  }
  return {
    status: 'mismatch',
    suggestedStyle,
    ratioLabel,
    message: `${mediaWidth}×${mediaHeight} px · Lebih pas di ${AD_STYLE_DIMS[suggestedStyle].label}`,
  };
}

/**
 * Computes inner media plane scale (0..1) so `'contain'` shows the ENTIRE image/video with zero stretch.
 */
export function computeMediaContainScale(
  mediaWidth: number,
  mediaHeight: number,
  panelW: number,
  panelH: number,
): { sx: number; sy: number } {
  if (mediaWidth <= 0 || mediaHeight <= 0 || panelW <= 0 || panelH <= 0) {
    return { sx: 1, sy: 1 };
  }
  const mAspect = mediaWidth / mediaHeight;
  const pAspect = panelW / panelH;
  if (mAspect > pAspect) {
    return { sx: 1, sy: Math.max(0.1, Math.min(1, pAspect / mAspect)) };
  }
  return { sx: Math.max(0.1, Math.min(1, mAspect / pAspect)), sy: 1 };
}

/**
 * Computes centered UV repeat/offset so `'cover'` fills the entire panel with zero distortion.
 */
export function computeMediaCoverUv(
  mediaWidth: number,
  mediaHeight: number,
  panelW: number,
  panelH: number,
): { repeatX: number; repeatY: number; offsetX: number; offsetY: number } {
  if (mediaWidth <= 0 || mediaHeight <= 0 || panelW <= 0 || panelH <= 0) {
    return { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 };
  }
  const mAspect = mediaWidth / mediaHeight;
  const pAspect = panelW / panelH;
  if (mAspect > pAspect) {
    const repeatX = Math.max(0.1, Math.min(1, pAspect / mAspect));
    return { repeatX, repeatY: 1, offsetX: (1 - repeatX) * 0.5, offsetY: 0 };
  }
  const repeatY = Math.max(0.1, Math.min(1, mAspect / pAspect));
  return { repeatX: 1, repeatY, offsetX: 0, offsetY: (1 - repeatY) * 0.5 };
}

export function getAdBillboardCollider(style: AdFrameStyle, scale = 1): AdBillboardCollider {
  const sc = Math.max(0.65, Math.min(1.65, scale || 1));
  const d = AD_STYLE_DIMS[style] ?? AD_STYLE_DIMS.billboard;
  const boardW = d.boardW * sc;
  const boardH = d.boardH * sc;
  const boardCenterY = (d.elevationY + d.boardH * 0.5) * sc;
  return {
    halfW: (d.boardW * 0.5 + 0.45) * sc,
    halfD: Math.max(0.85, (d.depth * 0.5 + 0.45) * sc),
    boardCenterY,
    boardW,
    boardH,
    maxY: (d.elevationY + d.boardH + 0.55) * sc,
    thickness: Math.max(0.45, d.depth * 0.58 * sc),
  };
}
