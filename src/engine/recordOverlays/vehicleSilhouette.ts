/**
 * Canvas 2D side-profile vehicle artwork renderer matching VehicleChoiceIllustration.tsx
 * so recorded MP4 videos also show each contender's picture inside the LIKE/SUBSCRIBE/KOMEN hook.
 */
export function drawVehicleSilhouetteOnCanvas(
  ctx: CanvasRenderingContext2D,
  assetId: string,
  colorHex: string,
  x: number,
  y: number,
  w: number,
  h: number,
): void {
  const sx = w / 120;
  const sy = h / 60;
  const wheel = '#111827';
  const rim = '#cbd5e1';
  const glass = '#bae6fd';
  const dark = '#1e293b';

  const r = (rx: number, ry: number, rw: number, rh: number, fill: string, stroke?: string) => {
    ctx.fillStyle = fill;
    ctx.fillRect(x + rx * sx, y + ry * sy, rw * sx, rh * sy);
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = Math.max(1, 2 * Math.min(sx, sy));
      ctx.strokeRect(x + rx * sx, y + ry * sy, rw * sx, rh * sy);
    }
  };
  const circ = (cx: number, cy: number, rad: number, fill: string) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x + cx * sx, y + cy * sy, rad * Math.min(sx, sy), 0, Math.PI * 2);
    ctx.fill();
  };
  const poly = (pts: ReadonlyArray<readonly [number, number]>, fill: string, stroke?: string) => {
    ctx.beginPath();
    pts.forEach(([px, py], i) => {
      if (i === 0) ctx.moveTo(x + px * sx, y + py * sy);
      else ctx.lineTo(x + px * sx, y + py * sy);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = Math.max(1, 2 * Math.min(sx, sy));
      ctx.stroke();
    }
  };

  ctx.save();
  if (assetId === 'tank_mini') {
    r(46, 18, 38, 14, colorHex, dark);
    r(82, 21, 24, 5, dark);
    r(18, 30, 84, 16, colorHex, dark);
    r(16, 42, 88, 12, wheel);
    for (const cx of [28, 44, 60, 76, 92]) circ(cx, 48, 4, rim);
  } else if (assetId === 'monster_truck') {
    poly([[22, 28], [34, 14], [74, 14], [86, 26], [102, 28], [104, 38], [18, 38]], colorHex, dark);
    poly([[38, 16], [68, 16], [76, 26], [36, 26]], glass);
    r(30, 34, 60, 8, dark);
    circ(34, 45, 13, wheel); circ(34, 45, 5, rim);
    circ(86, 45, 13, wheel); circ(86, 45, 5, rim);
  } else if (assetId === 'city_bus') {
    r(10, 14, 100, 32, colorHex, dark);
    for (const wx of [16, 34, 52, 70, 88]) r(wx, 20, 14, 12, glass);
    circ(32, 48, 8.5, wheel); circ(32, 48, 3.5, rim);
    circ(88, 48, 8.5, wheel); circ(88, 48, 3.5, rim);
  } else if (assetId === 'cargo_truck') {
    r(10, 12, 66, 32, colorHex, dark);
    poly([[78, 22], [98, 22], [108, 32], [108, 44], [78, 44]], '#f8fafc', dark);
    poly([[82, 25], [96, 25], [103, 32], [82, 32]], glass);
    circ(30, 47, 8.5, wheel); circ(30, 47, 3.5, rim);
    circ(52, 47, 8.5, wheel); circ(52, 47, 3.5, rim);
    circ(94, 47, 8.5, wheel); circ(94, 47, 3.5, rim);
  } else if (assetId === 'pickup_raptor') {
    poly([[12, 31], [46, 31], [54, 18], [84, 18], [96, 30], [108, 32], [108, 44], [12, 44]], colorHex, dark);
    poly([[58, 21], [81, 21], [90, 30], [56, 30]], glass);
    circ(32, 46, 9.5, wheel); circ(32, 46, 4, rim);
    circ(90, 46, 9.5, wheel); circ(90, 46, 4, rim);
  } else if (assetId === 'suv_g63') {
    poly([[18, 18], [76, 18], [88, 30], [106, 32], [106, 44], [18, 44]], colorHex, dark);
    r(24, 22, 18, 10, glass);
    r(46, 22, 16, 10, glass);
    poly([[66, 22], [75, 22], [83, 31], [66, 31]], glass);
    r(11, 24, 7, 14, wheel);
    circ(34, 46, 9, wheel); circ(34, 46, 3.8, rim);
    circ(88, 46, 9, wheel); circ(88, 46, 3.8, rim);
  } else {
    poly([[10, 38], [22, 28], [48, 22], [76, 23], [106, 33], [110, 42], [10, 42]], colorHex, dark);
    poly([[40, 26], [70, 26], [82, 33], [38, 33]], glass);
    if (assetId === 'supercar_svj') poly([[12, 29], [18, 22], [28, 22], [24, 29]], dark);
    circ(30, 45, 8.5, wheel); circ(30, 45, 3.8, rim);
    circ(88, 45, 8.5, wheel); circ(88, 45, 3.8, rim);
  }
  ctx.restore();
}
