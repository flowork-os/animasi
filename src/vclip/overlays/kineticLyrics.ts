import { computeKineticWordProgress } from '../../sim/vclip/audioBands.ts';

export interface KineticLyricDrawOptions {
  ctx: CanvasRenderingContext2D;
  lines: readonly string[];
  x: number;
  y: number;
  lineH: number;
  maxW: number;
  textAlign: CanvasTextAlign;
  lineProgress01: number;
  baseFill: string;
  activeFill: string;
  dimFill: string;
}

/**
 * Draws word-by-word karaoke highlight lyrics smoothly along the active cue.
 * Already-sung words glow warmly, the active word sweeps left-to-right,
 * and upcoming words stay subtly dimmed for clear editorial legibility.
 */
export function drawKineticLyricLines(opts: KineticLyricDrawOptions): void {
  const { ctx, lines, x, y, lineH, maxW, textAlign, lineProgress01, baseFill, activeFill, dimFill } = opts;
  const lineWords = lines.map((ln) => ln.split(/\s+/).filter(Boolean));
  const totalWords = lineWords.reduce((acc, w) => acc + w.length, 0);
  if (totalWords === 0) return;

  const { activeWordIdx, wordFill01 } = computeKineticWordProgress(lineProgress01, totalWords);
  const spaceW = ctx.measureText(' ').width;
  let globalIdx = 0;

  ctx.save();
  ctx.textAlign = 'left';
  ctx.strokeStyle = 'rgba(5,7,12,0.72)';
  ctx.lineWidth = Math.max(2, Math.round(lineH * 0.08));
  ctx.lineJoin = 'round';

  for (let row = 0; row < lineWords.length; row++) {
    const words = lineWords[row];
    const rowY = y + row * lineH;
    const widths = words.map((w) => ctx.measureText(w).width);
    const totalRowW = widths.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, words.length - 1);
    const fitScale = totalRowW > maxW && totalRowW > 0 ? maxW / totalRowW : 1;
    const scaledRowW = totalRowW * fitScale;

    let cursorX = textAlign === 'left' ? x : textAlign === 'right' ? x - scaledRowW : x - scaledRowW * 0.5;

    for (let wi = 0; wi < words.length; wi++) {
      const word = words[wi];
      const wScaled = widths[wi] * fitScale;
      const isPast = globalIdx < activeWordIdx;
      const isActive = globalIdx === activeWordIdx;

      // Soft dark outline for strong contrast over daylight/white vehicles & neon scenes
      ctx.strokeText(word, cursorX, rowY, wScaled + 2);

      if (isPast) {
        ctx.fillStyle = baseFill;
        ctx.fillText(word, cursorX, rowY, wScaled + 2);
      } else if (isActive) {
        // Draw dim base, then clip left-to-right sweep with golden active highlight
        ctx.fillStyle = dimFill;
        ctx.fillText(word, cursorX, rowY, wScaled + 2);
        const fillW = Math.max(2, wScaled * (0.18 + wordFill01 * 0.82));
        ctx.save();
        ctx.beginPath();
        ctx.rect(cursorX - 2, rowY - lineH * 0.72, fillW + 2, lineH * 1.44);
        ctx.clip();
        ctx.fillStyle = activeFill;
        ctx.fillText(word, cursorX, rowY, wScaled + 2);
        ctx.restore();
      } else {
        ctx.fillStyle = dimFill;
        ctx.fillText(word, cursorX, rowY, wScaled + 2);
      }

      cursorX += wScaled + spaceW * fitScale;
      globalIdx++;
    }
  }
  ctx.restore();
}
