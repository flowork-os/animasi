import { buildVisualizerBars, sampleAudioBands } from '../../sim/vclip/audioBands.ts';
import { hexToRgba, resolveProjectVisualDna } from '../../sim/vclip/visualDna.ts';
import type { VClipOverlayContext } from './atmosphere.ts';

function resolveBands(ov: VClipOverlayContext) {
  if (ov.frame.audioBands) return ov.frame.audioBands;
  return sampleAudioBands(ov.config.multiBand, ov.frame.beatPulse01, ov.frame.timeSec, ov.config.bpm, ov.frame.segment.energy01);
}

export function drawAudioVisualizer(ov: VClipOverlayContext): void {
  const style = ov.config.visualizerStyle ?? 'bars';
  if (style === 'none' || ov.config.audioReactive === false) return;
  const { ctx, width, height, barH, isPortrait, frame, config } = ov;
  const bands = resolveBands(ov);
  const fadeMul = Math.max(0, 1 - frame.fadeBlack01 * 0.85);
  if (fadeMul <= 0.05) return;

  const dna = resolveProjectVisualDna(config);
  const accentHex = dna?.lyricAccentHex ?? '#fde68a';
  const opacityMul = dna?.eqOpacity01 ?? 0.92;
  const heightScale = dna?.eqHeightScale ?? 1.0;

  ctx.save(); ctx.globalAlpha = fadeMul;
  if (style === 'bars') {
    const rawCount = dna ? dna.eqBarCount : (isPortrait ? 20 : 28);
    const count = isPortrait ? Math.max(12, Math.round(rawCount * 0.78)) : rawCount;
    const heights = buildVisualizerBars(bands, frame.timeSec, count);
    const totalW = Math.round(width * (isPortrait ? 0.62 : 0.34));
    const startX = Math.round((width - totalW) * 0.5);
    const baseY = height - barH - Math.round(height * (isPortrait ? 0.055 : 0.028));
    const maxH = Math.round(Math.min(width, height) * (isPortrait ? 0.062 : 0.058) * heightScale);
    const step = totalW / count;
    const bw = Math.max(3, Math.floor(step * 0.56));
    const grad = ctx.createLinearGradient(0, baseY - maxH, 0, baseY);
    grad.addColorStop(0, hexToRgba(accentHex, opacityMul));
    grad.addColorStop(1, hexToRgba('#f8fafc', Math.max(0.16, opacityMul * 0.34)));
    ctx.fillStyle = grad;
    for (let i = 0; i < count; i++) {
      const h = Math.max(3, Math.round(heights[i] * maxH));
      ctx.beginPath(); ctx.roundRect(Math.round(startX + i * step + (step - bw) * 0.5), baseY - h, bw, h, Math.min(3, bw * 0.5)); ctx.fill();
    }
  } else if (style === 'ring') {
    const count = dna ? Math.max(20, Math.min(48, dna.eqBarCount + 12)) : 36;
    const heights = buildVisualizerBars(bands, frame.timeSec, count);
    const cx = isPortrait ? width * 0.5 : width - Math.round(width * 0.11);
    const cy = isPortrait ? barH + Math.round(height * 0.115) : barH + Math.round(height * 0.16);
    const baseR = Math.round(Math.min(width, height) * (isPortrait ? 0.046 : 0.048));
    const maxSpoke = Math.round(baseR * 0.62 * heightScale);
    ctx.strokeStyle = hexToRgba(accentHex, Math.max(0.18, opacityMul * 0.32)); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(cx, cy, baseR, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = hexToRgba(accentHex, opacityMul); ctx.lineWidth = 2; ctx.lineCap = 'round';
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 - Math.PI * 0.5, len = 3 + heights[i] * maxSpoke;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(ang) * (baseR + 2), cy + Math.sin(ang) * (baseR + 2));
      ctx.lineTo(cx + Math.cos(ang) * (baseR + 2 + len), cy + Math.sin(ang) * (baseR + 2 + len)); ctx.stroke();
    }
  }
  ctx.restore();
}
