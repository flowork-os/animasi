import { buildVisualizerBars, sampleAudioBands } from '../../sim/vclip/audioBands.ts';
import type { VClipOverlayContext } from './atmosphere.ts';

function resolveBands(ov: VClipOverlayContext) {
  if (ov.frame.audioBands) return ov.frame.audioBands;
  return sampleAudioBands(
    ov.config.multiBand,
    ov.frame.beatPulse01,
    ov.frame.timeSec,
    ov.config.bpm,
    ov.frame.segment.energy01,
  );
}

/**
 * Minimalist MV audio visualizer overlay (`bars` or `ring`).
 * Respects letterbox safe areas and portrait 9:16 vs landscape 16:9 framing.
 */
export function drawAudioVisualizer(ov: VClipOverlayContext): void {
  const style = ov.config.visualizerStyle ?? 'bars';
  if (style === 'none' || ov.config.audioReactive === false) return;
  const { ctx, width, height, barH, isPortrait, frame } = ov;
  const bands = resolveBands(ov);
  const fadeMul = Math.max(0, 1 - frame.fadeBlack01 * 0.85);
  if (fadeMul <= 0.05) return;

  ctx.save();
  ctx.globalAlpha = fadeMul;

  if (style === 'bars') {
    const count = isPortrait ? 20 : 28;
    const heights = buildVisualizerBars(bands, frame.timeSec, count);
    const totalW = Math.round(width * (isPortrait ? 0.62 : 0.34));
    const startX = Math.round((width - totalW) * 0.5);
    const baseY = height - barH - Math.round(height * (isPortrait ? 0.055 : 0.028));
    const maxH = Math.round(Math.min(width, height) * (isPortrait ? 0.062 : 0.058));
    const step = totalW / count;
    const bw = Math.max(3, Math.floor(step * 0.56));

    const grad = ctx.createLinearGradient(0, baseY - maxH, 0, baseY);
    grad.addColorStop(0, 'rgba(253, 230, 138, 0.92)');
    grad.addColorStop(1, 'rgba(248, 250, 252, 0.28)');
    ctx.fillStyle = grad;

    for (let i = 0; i < count; i++) {
      const h = Math.max(3, Math.round(heights[i] * maxH));
      const x = Math.round(startX + i * step + (step - bw) * 0.5);
      const y = baseY - h;
      ctx.beginPath();
      ctx.roundRect(x, y, bw, h, Math.min(3, bw * 0.5));
      ctx.fill();
    }
  } else if (style === 'ring') {
    const count = 36;
    const heights = buildVisualizerBars(bands, frame.timeSec, count);
    const cx = isPortrait ? width * 0.5 : width - Math.round(width * 0.11);
    const cy = isPortrait ? barH + Math.round(height * 0.115) : barH + Math.round(height * 0.16);
    const baseR = Math.round(Math.min(width, height) * (isPortrait ? 0.046 : 0.048));
    const maxSpoke = Math.round(baseR * 0.62);

    ctx.strokeStyle = 'rgba(253, 230, 138, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, baseR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(253, 230, 138, 0.88)';
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 - Math.PI * 0.5;
      const len = 3 + heights[i] * maxSpoke;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * (baseR + 2), cy + Math.sin(ang) * (baseR + 2));
      ctx.lineTo(cx + Math.cos(ang) * (baseR + 2 + len), cy + Math.sin(ang) * (baseR + 2 + len));
      ctx.stroke();
    }
  }

  ctx.restore();
}
