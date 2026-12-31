import type { VClipActiveFrameState, VClipProjectConfig } from '../../sim/vclip/types.ts';
import {
  drawColorWash,
  drawLetterbox,
  drawVignette,
  type VClipOverlayContext,
  type VClipOverlaySponsorInfo,
} from './atmosphere.ts';
import { drawSponsorEndSlate, drawSponsorLowerThird } from './sponsorOverlay.ts';
import { drawFadeBlack, drawLyrics, drawTitleCard } from './textAndFade.ts';

const OVERLAY_PIPELINE: readonly ((c: VClipOverlayContext) => void)[] = [
  drawColorWash,
  drawVignette,
  drawLetterbox,
  drawTitleCard,
  drawSponsorLowerThird,
  drawLyrics,
  drawSponsorEndSlate,
  drawFadeBlack,
];

export function drawVClipOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  config: VClipProjectConfig,
  frame: VClipActiveFrameState,
  sponsorInfo?: VClipOverlaySponsorInfo,
): void {
  ctx.save();
  ctx.clearRect(0, 0, width, height);
  const isPortrait = height > width;
  const barH = config.letterbox && !isPortrait ? Math.round(height * 0.11) : 0;
  const ovCtx: VClipOverlayContext = { ctx, width, height, barH, isPortrait, config, frame, sponsorInfo };
  for (const pass of OVERLAY_PIPELINE) pass(ovCtx);
  ctx.restore();
}
