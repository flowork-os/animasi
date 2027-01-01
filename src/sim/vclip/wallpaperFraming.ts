/**
 * Pure math for Wallpaper-First framing (Rule #1: 66% ground / 34% wallpaper).
 * Guarantees native aspect-ratio cover-crop (zero stretch/squish across 21:9,
 * 16:9, 9:16, or custom sizes) plus clamped overscan margins so camera motion,
 * parallax, and zoom never reveal black gaps or torn edges.
 */

export const WALLPAPER_GROUND_RATIO = 0.66;
export const WALLPAPER_SKY_RATIO = 0.34;

export interface WallpaperUvCrop {
  repeatX: number;
  repeatY: number;
  offsetX: number;
  offsetY: number;
  maxPanX: number;
  maxPanY: number;
  /** Resulting displayed source-aspect vs dst-aspect ratio error (should be ~0). */
  effectiveAspect: number;
}

export interface WallpaperBandLayout {
  /** Fraction of viewport height covered by the upper wallpaper band (0.34). */
  wallpaperFraction: number;
  /** Fraction of viewport height covered by the lower ground band (0.66). */
  groundFraction: number;
  /** Camera pitch (radians, negative = looking down) locking horizon at 34% from top. */
  horizonPitchRad: number;
  /** Safe min/max camera pitch offsets around horizon so wallpaper stays intact. */
  minPitchRad: number;
  maxPitchRad: number;
}

function hashUnit(seed: number, salt: number): number {
  let h = (seed ^ Math.imul(salt + 1, 0x9e3779b1) ^ 0x85ebca6b) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return (h >>> 0) / 0xffffffff;
}

/**
 * Computes UV repeat/offset for a pure `cover` crop matching `srcAspect`
 * inside a target band of aspect `dstAspect`, with optional overscan zoom
 * reserved for smooth motion parallax without ever exceeding `[0, 1]`.
 */
export function computeAspectLockedCoverUv(params: {
  srcWidth: number;
  srcHeight: number;
  dstWidth: number;
  dstHeight: number;
  seed?: number;
  slotIndex?: number;
  /** Fractional parallax shift in [-1, 1] along X/Y within safe overscan margin. */
  parallaxX?: number;
  parallaxY?: number;
  /** Extra zoom reserved for motion-safe overscan (e.g. 0.14 = 14% headroom). */
  overscanFrac?: number;
  /** Anchor vertical bias in [0, 1] (0 = bottom, 0.5 = center, 1 = top). */
  anchorY?: number;
}): WallpaperUvCrop {
  const srcW = Math.max(1, params.srcWidth);
  const srcH = Math.max(1, params.srcHeight);
  const dstW = Math.max(1, params.dstWidth);
  const dstH = Math.max(1, params.dstHeight);
  const srcAspect = srcW / srcH;
  const dstAspect = dstW / dstH;

  // Base cover crop: never stretch — always trim the excess dimension.
  let repeatX = 1;
  let repeatY = 1;
  if (srcAspect > dstAspect) {
    repeatX = dstAspect / srcAspect;
  } else {
    repeatY = srcAspect / dstAspect;
  }

  // Apply gentle overscan zoom so camera pans/curves always have real pixels to slide into.
  const overscan = Math.max(0, Math.min(0.35, params.overscanFrac ?? 0.12));
  const zoomScale = 1 / (1 + overscan);
  repeatX = Math.max(0.05, Math.min(1, repeatX * zoomScale));
  repeatY = Math.max(0.05, Math.min(1, repeatY * zoomScale));

  const slackX = Math.max(0, 1 - repeatX);
  const slackY = Math.max(0, 1 - repeatY);

  // Seeded horizontal crop center so 21:9 -> 9:16 cuts pick unique vistas per video/slot.
  const hasSeed = params.seed !== undefined || params.slotIndex !== undefined;
  const baseCenterX = hasSeed
    ? 0.2 + 0.6 * hashUnit((params.seed ?? 0) >>> 0, (params.slotIndex ?? 0) * 17 + 3)
    : 0.5;
  const anchorY = Math.max(0, Math.min(1, params.anchorY ?? 0.42));

  const panX = Math.max(-1, Math.min(1, params.parallaxX ?? 0));
  const panY = Math.max(-1, Math.min(1, params.parallaxY ?? 0));

  const maxPanX = slackX * 0.5;
  const maxPanY = slackY * 0.5;

  const rawOffsetX = slackX * baseCenterX + panX * Math.min(maxPanX, overscan * 0.48 + maxPanX * 0.5);
  const rawOffsetY = slackY * anchorY + panY * Math.min(maxPanY, overscan * 0.32 + maxPanY * 0.4);

  const offsetX = Math.max(0, Math.min(slackX, rawOffsetX));
  const offsetY = Math.max(0, Math.min(slackY, rawOffsetY));

  const effectiveAspect = (repeatX / repeatY) * srcAspect;
  return { repeatX, repeatY, offsetX, offsetY, maxPanX, maxPanY, effectiveAspect };
}

/**
 * Computes exact camera pitch & safe clamp bounds so the horizon sits at 34%
 * from the top edge (leaving 66% below for textured ground + curved road).
 */
export function computeWallpaperBandLayout(fovDeg: number): WallpaperBandLayout {
  const halfFovRad = (Math.max(20, Math.min(85, fovDeg)) * 0.5 * Math.PI) / 180;
  // NDC y of the horizon line when top 34% is wallpaper and bottom 66% is ground:
  // top = +1, bottom = -1 -> y_horizon = 1 - 2 * 0.34 = +0.32.
  const yHorizonNdc = 1 - 2 * WALLPAPER_SKY_RATIO;
  const tanHalf = Math.tan(halfFovRad);
  // Camera pitched down by theta shifts the horizontal plane upward on screen to +tan(theta)/tan(halfFov).
  const horizonPitchRad = -Math.atan(yHorizonNdc * tanHalf);
  const marginRad = (4.5 * Math.PI) / 180;
  return {
    wallpaperFraction: WALLPAPER_SKY_RATIO,
    groundFraction: WALLPAPER_GROUND_RATIO,
    horizonPitchRad,
    minPitchRad: horizonPitchRad - marginRad,
    maxPitchRad: horizonPitchRad + marginRad,
  };
}

/**
 * Computes the world-space horizontal plane dimensions of a camera-aligned
 * wallpaper backdrop spanning strictly the upper band (top 34% + overscan bleed).
 */
export function computeBackdropQuadSize(params: {
  fovDeg: number;
  viewportAspect: number;
  distance: number;
  /** Extra fraction added vertically below horizon & above top edge so seams never appear. */
  verticalBleedFrac?: number;
  /** Extra fraction added horizontally for yaw/parallax safety. */
  horizontalBleedFrac?: number;
}): { width: number; height: number; centerYOffsetFrac: number; bandAspect: number } {
  const dist = Math.max(10, params.distance);
  const halfFovRad = (Math.max(20, Math.min(85, params.fovDeg)) * 0.5 * Math.PI) / 180;
  const viewH = 2 * dist * Math.tan(halfFovRad);
  const viewW = viewH * Math.max(0.25, params.viewportAspect);

  const vBleed = Math.max(0, params.verticalBleedFrac ?? 0.08);
  const hBleed = Math.max(0, params.horizontalBleedFrac ?? 0.14);

  const bandFrac = WALLPAPER_SKY_RATIO + vBleed;
  const width = viewW * (1 + hBleed * 2);
  const height = viewH * bandFrac;
  // Screen top = +0.5*viewH; bottom of band = (0.5 - bandFrac)*viewH (just tucked behind horizon fog).
  const centerYOffsetFrac = 0.5 - bandFrac * 0.5 + 0.02;
  return { width, height, centerYOffsetFrac, bandAspect: width / Math.max(1e-4, height) };
}

/**
 * Clamps a looping video playback timestamp deterministically so preview and
 * MP4 export read the exact same video frame for any `timeSec`.
 */
export function wrapWallpaperVideoTime(timeSec: number, startOffsetSec: number, durationSec: number): number {
  if (!Number.isFinite(durationSec) || durationSec <= 0.1) return 0;
  const raw = timeSec + startOffsetSec;
  return ((raw % durationSec) + durationSec) % durationSec;
}
