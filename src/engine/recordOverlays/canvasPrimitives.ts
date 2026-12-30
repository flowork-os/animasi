export function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.max(0, radius));
}

export function drawChamferRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rw: number,
  rh: number,
  ch: number,
): void {
  const c = Math.min(ch, rw / 4, rh / 4);
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + rw - c, y);
  ctx.lineTo(x + rw, y + c);
  ctx.lineTo(x + rw, y + rh - c);
  ctx.lineTo(x + rw - c, y + rh);
  ctx.lineTo(x + c, y + rh);
  ctx.lineTo(x, y + rh - c);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

export function drawCenteredPill(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  text: string,
  maxW: number,
  fontSize: number,
  opts: {
    fill: string | CanvasGradient;
    stroke?: string;
    strokeW?: number;
    textColor: string;
    padX: number;
    padY: number;
    radius: number;
  },
): number {
  ctx.save();
  let fSz = fontSize;
  ctx.font = `900 ${fSz}px sans-serif`;
  const innerMax = Math.max(40, maxW - opts.padX * 2);
  while (fSz > 12 && ctx.measureText(text).width > innerMax) {
    fSz -= 2;
    ctx.font = `900 ${fSz}px sans-serif`;
  }
  const tw = Math.min(innerMax, ctx.measureText(text).width);
  const pillW = Math.min(maxW, tw + opts.padX * 2);
  const pillH = fSz + opts.padY * 2;
  const x = centerX - pillW / 2;

  ctx.shadowColor = 'rgba(0,0,0,0.42)';
  ctx.shadowBlur = Math.max(6, fSz * 0.35);
  ctx.shadowOffsetY = Math.max(2, fSz * 0.12);
  drawRoundedRect(ctx, x, topY, pillW, pillH, opts.radius);
  ctx.fillStyle = opts.fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  if (opts.stroke && (opts.strokeW ?? 0) > 0) {
    ctx.lineWidth = opts.strokeW!;
    ctx.strokeStyle = opts.stroke;
    ctx.stroke();
  }

  ctx.fillStyle = opts.textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, centerX, topY + pillH / 2 + 1, innerMax);
  ctx.restore();
  return pillH;
}
