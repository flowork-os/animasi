import type { VClipFabricPatternId } from '../../sim/vclip/director.ts';

/**
 * Renders the 5 extra Fase 7 procedural fabric patterns onto a 128x128 canvas:
 * polkadot, sakura_floral, tiedye_sunset, batik_geo, and herringbone.
 */
export function drawExtraFabricPattern(
  ctx: CanvasRenderingContext2D,
  pattern: VClipFabricPatternId,
  accentHex: string,
  shade: (hex: string, factor: number) => string,
): boolean {
  const accent = accentHex || '#94a3b8';
  if (pattern === 'polkadot') {
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.36;
    for (let y = 16; y < 128; y += 32) {
      const offset = ((y / 32) % 2) * 16;
      for (let x = 12; x < 128; x += 32) {
        ctx.beginPath();
        ctx.arc((x + offset) % 128, y, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return true;
  }
  if (pattern === 'sakura_floral') {
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.32;
    const centers: [number, number][] = [[28, 30], [88, 26], [60, 74], [24, 102], [100, 96]];
    for (const [cx, cy] of centers) {
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = shade('#ffffff', 0.9);
      ctx.beginPath();
      ctx.arc(cx, cy, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = accent;
    }
    return true;
  }
  if (pattern === 'tiedye_sunset') {
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 82);
    g.addColorStop(0, '#fff7ed');
    g.addColorStop(0.45, accent);
    g.addColorStop(1, shade('#ffffff', 0.58));
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    return true;
  }
  if (pattern === 'batik_geo') {
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.34;
    for (let y = 0; y < 128; y += 32) {
      for (let x = 0; x < 128; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x + 16, y + 2);
        ctx.lineTo(x + 30, y + 16);
        ctx.lineTo(x + 16, y + 30);
        ctx.lineTo(x + 2, y + 16);
        ctx.closePath();
        ctx.stroke();
        ctx.fillStyle = shade('#1f2937', 1);
        ctx.beginPath();
        ctx.arc(x + 16, y + 16, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    return true;
  }
  if (pattern === 'herringbone') {
    ctx.strokeStyle = shade('#ffffff', 0.76);
    ctx.lineWidth = 2.2;
    for (let y = 0; y < 128; y += 10) {
      for (let x = 0; x < 128; x += 24) {
        ctx.beginPath();
        ctx.moveTo(x, y + 8);
        ctx.lineTo(x + 12, y);
        ctx.lineTo(x + 24, y + 8);
        ctx.stroke();
      }
    }
    return true;
  }
  return false;
}
