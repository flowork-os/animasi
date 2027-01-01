import { evaluateDirectorFrame, type VClipActiveFrameState, type VClipProjectConfig } from '../../sim/vclip/index.ts';
import {
  drawColorWash,
  drawLetterbox,
  drawVignette,
  type VClipOverlayContext,
  type VClipOverlaySponsorInfo,
} from './atmosphere.ts';
import { drawAudioVisualizer } from './audioVisualizer.ts';
import { drawDuoInterludeVeil } from './duoInterludeVeil.ts';
import { drawShortsHookOutro } from './shortsHookOutro.ts';
import { drawSponsorEndSlate, drawSponsorLowerThird } from './sponsorOverlay.ts';
import { drawTransitionFX } from './transitions.ts';
import { drawEditorialLyrics, drawEditorialTitleCard } from './typography.ts';
import { drawHybridMediaOverlay } from './hybridMediaOverlay.ts';
import { drawVisualStyleFX } from './visualStyleOverlay.ts';

const OVERLAY_PIPELINE: readonly ((c: VClipOverlayContext) => void)[] = [
  drawColorWash,
  drawVisualStyleFX,
  drawVignette,
  drawLetterbox,
  drawDuoInterludeVeil,
  drawEditorialTitleCard,
  drawSponsorLowerThird,
  drawAudioVisualizer,
  drawEditorialLyrics,
  drawHybridMediaOverlay,
  drawSponsorEndSlate,
  drawShortsHookOutro,
  drawTransitionFX,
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
  const director = evaluateDirectorFrame(config, frame);
  const ovCtx: VClipOverlayContext = { ctx, width, height, barH, isPortrait, config, frame, sponsorInfo, director };
  for (const pass of OVERLAY_PIPELINE) pass(ovCtx);
  ctx.restore();
}
