import { evaluateStoryArcFrame } from '../../sim/vclip/storyArc.ts';
import type { VClipOverlayContext } from './atmosphere.ts';

function fmtTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function drawClippedLine(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxW: number,
): void {
  let out = text.trim();
  while (out.length > 4 && ctx.measureText(out).width > maxW) {
    out = `${out.slice(0, -2)}…`;
  }
  ctx.fillText(out, x, y);
}

/**
 * Editorial split-screen memory inset card shown on chorus/bridge peaks when a
 * Story Arc Template is active. Scales cleanly for 16:9 and 9:16 and avoids
 * double "MEMORI" labeling when the Director flashback border is active.
 */
export function drawSplitScreenMemory({
  ctx,
  width,
  height,
  barH,
  isPortrait,
  config,
  frame,
  director,
}: VClipOverlayContext): void {
  const arc = evaluateStoryArcFrame(config.storyArcId, frame.segment, frame.segmentProgress01);
  if (arc.splitScreenAlpha <= 0.02) return;

  const rampLabel = arc.speedRampMul < 0.9 ? 'SLOW-MO' : arc.speedRampMul > 1.05 ? 'BURST' : 'NORMAL';
  const alpha = arc.splitScreenAlpha;
  const top = barH;
  const availH = height - barH * 2;
  const pad = Math.round(Math.min(width, availH) * 0.04);

  // If Director flashback already draws the outer "MEMORI" frame, show only a compact speed-ramp badge
  if (director?.isFlashback) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const tagFs = Math.max(10, Math.round((isPortrait ? width : height) * 0.019));
    ctx.font = `600 ${tagFs}px ui-monospace, monospace`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(253, 230, 138, 0.92)';
    ctx.fillText(`${rampLabel} · ${arc.speedRampMul.toFixed(2)}×`, width - pad - 12, height - barH - pad - 10);
    ctx.restore();
    return;
  }

  const panelW = isPortrait ? Math.round(width * 0.72) : Math.round(width * 0.26);
  const minH = Math.round(Math.max(86, panelW * (isPortrait ? 0.44 : 0.38)));
  const panelH = Math.max(minH, Math.round(availH * (isPortrait ? 0.22 : 0.28)));
  const x = width - panelW - pad;
  const y = top + pad + (isPortrait ? Math.round(availH * 0.02) : Math.round(availH * 0.04));
  const innerPad = Math.max(10, Math.round(panelW * 0.05));
  const innerW = panelW - innerPad * 2;

  ctx.save();
  ctx.globalAlpha = alpha;

  const grad = ctx.createLinearGradient(x, y, x + panelW, y + panelH);
  grad.addColorStop(0, 'rgba(22, 18, 16, 0.78)');
  grad.addColorStop(1, 'rgba(42, 30, 22, 0.74)');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, panelW, panelH);

  // Golden divider bar + crisp border
  ctx.strokeStyle = 'rgba(245, 194, 107, 0.76)';
  ctx.lineWidth = Math.max(1.2, width * 0.0014);
  ctx.strokeRect(x, y, panelW, panelH);
  ctx.fillStyle = 'rgba(245, 194, 107, 0.95)';
  ctx.fillRect(x - 3, y, 3, panelH);

  // Header row: caption + live timecode
  const headFs = Math.max(9, Math.min(13, Math.round(panelW * 0.048)));
  ctx.font = `700 ${headFs}px system-ui, -apple-system, sans-serif`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#fde68a';
  ctx.fillText(arc.memoryCaption, x + innerPad, y + 9);
  ctx.textAlign = 'right';
  ctx.font = `500 ${Math.max(8, headFs - 1)}px ui-monospace, monospace`;
  ctx.fillStyle = 'rgba(241, 245, 249, 0.72)';
  ctx.fillText(fmtTime(frame.timeSec), x + panelW - innerPad, y + 9);

  // Subtle horizontal pulse filmstrip driven by audio bands
  const bands = frame.audioBands ?? { bass: frame.beatPulse01, mid: frame.beatPulse01, treble: frame.beatPulse01 };
  const barCount = 16;
  const midY = y + Math.round(panelH * 0.43);
  const maxBarH = Math.max(7, Math.round(panelH * 0.14));
  const stepX = innerW / barCount;
  ctx.fillStyle = 'rgba(253, 230, 138, 0.42)';
  for (let i = 0; i < barCount; i++) {
    const energy = i % 3 === 0 ? bands.bass : i % 3 === 1 ? bands.mid : bands.treble;
    const wave = 0.25 + 0.75 * Math.abs(Math.sin(frame.timeSec * 3.1 + i * 0.65));
    const bh = Math.max(2, Math.round(maxBarH * (0.28 + energy * 0.72) * wave));
    ctx.fillRect(x + innerPad + i * stepX, midY - bh * 0.5, Math.max(2, stepX * 0.55), bh);
  }

  // Active lyric excerpt or segment name inside card (anchored cleanly above footer)
  const footFs = Math.max(8, Math.min(11, Math.round(panelW * 0.042)));
  const bodyFs = Math.max(9, Math.min(13, Math.round(panelW * 0.048)));
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.font = `italic ${bodyFs}px Georgia, serif`;
  ctx.fillStyle = 'rgba(248, 250, 252, 0.9)';
  const quote = frame.activeLyric?.text ? `“${frame.activeLyric.text}”` : frame.segment.label;
  drawClippedLine(ctx, quote, x + innerPad, y + panelH - footFs - 14, innerW);

  // Footer: segment label + speed ramp readout
  ctx.font = `500 ${footFs}px system-ui, -apple-system, sans-serif`;
  ctx.fillStyle = 'rgba(203, 213, 225, 0.78)';
  ctx.fillText(frame.segment.label, x + innerPad, y + panelH - 8);
  ctx.textAlign = 'right';
  ctx.font = `600 ${footFs}px ui-monospace, monospace`;
  ctx.fillStyle = 'rgba(253, 230, 138, 0.92)';
  ctx.fillText(`${rampLabel} · ${arc.speedRampMul.toFixed(2)}×`, x + panelW - innerPad, y + panelH - 8);

  ctx.restore();
}
