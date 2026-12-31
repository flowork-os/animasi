/**
 * Vector icon primitives drawn directly onto the 2D recording canvas so
 * LIKE / COMMENT / SHARE and checkmark icons render sharply on every OS/browser
 * without relying on emoji fonts.
 */
export function drawThumbsUpIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  const r = size * 0.48;
  ctx.save();
  ctx.fillStyle = color;
  ctx.fillRect(cx - r * 0.95, cy - r * 0.15, r * 0.42, r * 0.88);
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.38, cy - r * 0.08);
  ctx.lineTo(cx - r * 0.05, cy - r * 0.92);
  ctx.quadraticCurveTo(cx + r * 0.25, cy - r * 0.92, cx + r * 0.22, cy - r * 0.42);
  ctx.lineTo(cx + r * 0.2, cy - r * 0.18);
  ctx.lineTo(cx + r * 0.82, cy - r * 0.18);
  ctx.quadraticCurveTo(cx + r * 1.0, cy - r * 0.18, cx + r * 0.96, cy + r * 0.06);
  ctx.lineTo(cx + r * 0.82, cy + r * 0.62);
  ctx.quadraticCurveTo(cx + r * 0.76, cy + r * 0.76, cx + r * 0.56, cy + r * 0.76);
  ctx.lineTo(cx - r * 0.38, cy + r * 0.76);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawCommentIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  const r = size * 0.46;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.08, r * 0.86, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.32, cy + r * 0.55);
  ctx.lineTo(cx - r * 0.82, cy + r * 0.95);
  ctx.lineTo(cx - r * 0.62, cy + r * 0.28);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  const dr = Math.max(1.2, size * 0.09);
  for (const dx of [-r * 0.34, 0, r * 0.34]) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy - r * 0.08, dr, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawShareIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number, color: string): void {
  const r = size * 0.46;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(1.8, size * 0.14);
  const pts: Array<[number, number]> = [
    [cx - r * 0.68, cy],
    [cx + r * 0.62, cy - r * 0.62],
    [cx + r * 0.62, cy + r * 0.62],
  ];
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  ctx.lineTo(pts[1][0], pts[1][1]);
  ctx.moveTo(pts[0][0], pts[0][1]);
  ctx.lineTo(pts[2][0], pts[2][1]);
  ctx.stroke();
  for (const [px, py] of pts) {
    ctx.beginPath();
    ctx.arc(px, py, Math.max(2.2, size * 0.16), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawCheckCircleIcon(ctx: CanvasRenderingContext2D, cx: number, cy: number, size: number): void {
  const r = size * 0.46;
  ctx.save();
  ctx.fillStyle = '#d1fae5';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#065f46';
  ctx.lineWidth = Math.max(2, size * 0.18);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.42, cy + r * 0.04);
  ctx.lineTo(cx - r * 0.1, cy + r * 0.36);
  ctx.lineTo(cx + r * 0.46, cy - r * 0.28);
  ctx.stroke();
  ctx.restore();
}

export function drawCtaVectorIcon(
  ctx: CanvasRenderingContext2D,
  key: 'like' | 'comment' | 'share',
  cx: number,
  cy: number,
  size: number,
  color: string,
): void {
  if (key === 'like') drawThumbsUpIcon(ctx, cx, cy, size, color);
  else if (key === 'comment') drawCommentIcon(ctx, cx, cy, size, color);
  else drawShareIcon(ctx, cx, cy, size, color);
}
