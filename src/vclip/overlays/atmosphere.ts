import type { VClipActiveFrameState, VClipProjectConfig } from '../../sim/vclip/types.ts';
import type { VClipDirectorFrameState } from '../../sim/vclip/director.ts';
import { getColorGradeSpec } from '../../sim/vclip/presets.ts';

export interface VClipOverlaySponsorInfo {
  label: string;
  subtext: string;
  isFallback: boolean;
  isExclusive: boolean;
}

export interface VClipOverlayContext {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  barH: number;
  isPortrait: boolean;
  config: VClipProjectConfig;
  frame: VClipActiveFrameState;
  sponsorInfo?: VClipOverlaySponsorInfo;
  director?: VClipDirectorFrameState;
}

export function drawColorWash({ ctx, width, height, frame }: VClipOverlayContext): void {
  const grade = getColorGradeSpec(frame.segment.colorGrade);
  ctx.fillStyle = grade.overlayTint;
  ctx.fillRect(0, 0, width, height);
}

export function drawVignette({ ctx, width, height }: VClipOverlayContext): void {
  const rad = Math.max(width, height) * 0.72;
  const vig = ctx.createRadialGradient(width * 0.5, height * 0.48, rad * 0.3, width * 0.5, height * 0.5, rad);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(5,7,12,0.58)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);
}

export function drawLetterbox({ ctx, width, height, barH }: VClipOverlayContext): void {
  if (barH <= 0) return;
  ctx.fillStyle = '#050608';
  ctx.fillRect(0, 0, width, barH);
  ctx.fillRect(0, height - barH, width, barH);
}
