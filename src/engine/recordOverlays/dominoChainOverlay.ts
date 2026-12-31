import type { DominoHudSnapshot } from '../../sim/dominoChain/index.ts';

export function drawDominoChainOverlay(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  hud: DominoHudSnapshot,
  isPortrait: boolean,
): void {
  const scale = Math.max(0.65, Math.min(1.6, (isPortrait ? w : h) / 720));
  const barW = Math.min(w - 40, (isPortrait ? 320 : 420) * scale);
  const barH = 14 * scale;
  const x = (w - barW) * 0.5;
  const y = 26 * scale;

  ctx.save();
  ctx.fillStyle = 'rgba(13, 19, 28, 0.88)';
  ctx.beginPath();
  ctx.roundRect(x - 14 * scale, y - 10 * scale, barW + 28 * scale, 54 * scale, 12 * scale);
  ctx.fill();

  ctx.font = `900 ${Math.round(14 * scale)}px sans-serif`;
  ctx.fillStyle = '#f472b6';
  ctx.textAlign = 'left';
  ctx.fillText(hud.lang === 'id' ? 'DOMINO EKSTREM' : 'DOMINO CHAIN', x, y + 6 * scale);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(`${hud.fallenCount}/${hud.totalCount}`, x + barW, y + 6 * scale);

  const trackY = y + 18 * scale;
  ctx.fillStyle = 'rgba(51, 65, 85, 0.9)';
  ctx.beginPath();
  ctx.roundRect(x, trackY, barW, barH, barH * 0.5);
  ctx.fill();

  const fillW = Math.max(barH, barW * hud.progress01);
  const grad = ctx.createLinearGradient(x, 0, x + barW, 0);
  grad.addColorStop(0, '#f43f5e');
  grad.addColorStop(0.5, '#facc15');
  grad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, trackY, fillW, barH, barH * 0.5);
  ctx.fill();

  if (hud.countdownValue > 0 || hud.calloutText) {
    const label = hud.countdownValue > 0 ? String(hud.countdownValue) : (hud.calloutText ?? '');
    ctx.font = `900 ${Math.round((hud.countdownValue > 0 ? 84 : 42) * scale)}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.round(6 * scale);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.92)';
    ctx.strokeText(label, w * 0.5, h * 0.44);
    ctx.fillStyle = hud.calloutColor || '#facc15';
    ctx.fillText(label, w * 0.5, h * 0.44);
  }
  ctx.restore();
}
