import type { Waypoint } from '../types.ts';

export function clampCoord(val: number, limit: number): number {
  return Math.max(-limit, Math.min(limit, val));
}

export function randRange(min: number, max: number, rng: () => number): number {
  return min + (max - min) * Math.max(0, Math.min(0.9999, rng()));
}

export function shuffleInPlace<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.max(0, Math.min(0.9999, rng())) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function rotationYFromForward(fx: number, fz: number): number {
  return Math.atan2(-fx, -fz);
}

export function generateSpreadBoothPoints(
  count: number,
  safeHalf: number,
  minSpacing: number,
  rng: () => number,
): Array<{ x: number; z: number }> {
  const pts: Array<{ x: number; z: number }> = [];
  if (count <= 0) return pts;
  const startAngle = randRange(0, Math.PI * 2, rng);
  const limit = safeHalf * 0.90;
  const effectiveMinSep = Math.max(46, Math.min(minSpacing * 0.65, (safeHalf * 1.4) / Math.max(2, Math.sqrt(count))));
  // Mix inner/mid/outer zone bands so the car weaves across the entire roadmap past reklame billboards
  const zoneBands: Array<[number, number]> = [
    [0.26, 0.48], // inner-mid (near central roadmap & billboards)
    [0.54, 0.78], // mid-outer
    [0.72, 0.94], // wide outer edge
  ];

  for (let idx = 0; idx < count; idx++) {
    const sector = (idx / count) * Math.PI * 2;
    const band = zoneBands[idx % zoneBands.length];
    let chosen: { x: number; z: number } | null = null;
    for (let attempt = 0; attempt < 28; attempt++) {
      const jitterSpan = attempt < 12 ? 0.34 : 0.62;
      const ang = startAngle + sector + randRange(-jitterSpan, jitterSpan, rng);
      const rFrac = attempt < 14
        ? randRange(band[0], band[1], rng)
        : randRange(0.28, 0.92, rng);
      const r = Math.min(limit, safeHalf * rFrac);
      const candX = Number(clampCoord(Math.cos(ang) * r, limit).toFixed(2));
      const candZ = Number(clampCoord(Math.sin(ang) * r, limit).toFixed(2));
      const clear = pts.every((p) => Math.hypot(candX - p.x, candZ - p.z) >= (attempt < 18 ? effectiveMinSep : 44));
      if (clear) {
        chosen = { x: candX, z: candZ };
        break;
      }
    }
    if (!chosen) {
      const fallbackAng = startAngle + sector;
      const fallbackR = Math.min(limit, safeHalf * (idx % 3 === 0 ? 0.42 : 0.78));
      chosen = {
        x: Number(clampCoord(Math.cos(fallbackAng) * fallbackR, limit).toFixed(2)),
        z: Number(clampCoord(Math.sin(fallbackAng) * fallbackR, limit).toFixed(2)),
      };
    }
    pts.push(chosen);
  }
  return pts;
}

export function orderBoothsOrganically(
  pts: ReadonlyArray<{ x: number; z: number }>,
  _rng: () => number,
): Array<{ x: number; z: number }> {
  if (pts.length <= 2) return [...pts];
  // Polar-angle order around centroid guarantees a smooth, non-self-intersecting loop
  let cx = 0;
  let cz = 0;
  for (const p of pts) {
    cx += p.x;
    cz += p.z;
  }
  cx /= pts.length;
  cz /= pts.length;
  return [...pts]
    .map((p) => ({ x: p.x, z: p.z, ang: Math.atan2(p.z - cz, p.x - cx) }))
    .sort((a, b) => a.ang - b.ang)
    .map(({ x, z }) => ({ x, z }));
}

export function smoothClosedWaypointsCatmullRom(
  controlPts: ReadonlyArray<{ x: number; z: number }>,
  sampleY: (x: number, z: number) => number,
  targetSpacing = 4.5,
): Waypoint[] {
  const n = controlPts.length;
  if (n < 3) return controlPts.map((p) => ({ x: p.x, y: sampleY(p.x, p.z), z: p.z }));
  const out: Waypoint[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = controlPts[(i - 1 + n) % n];
    const p1 = controlPts[i];
    const p2 = controlPts[(i + 1) % n];
    const p3 = controlPts[(i + 2) % n];
    const steps = Math.max(2, Math.min(28, Math.ceil(Math.hypot(p2.x - p1.x, p2.z - p1.z) / Math.max(2, targetSpacing))));
    for (let s = 0; s < steps; s++) {
      const t = s / steps, t2 = t * t, t3 = t2 * t;
      const x = 0.5 * (2 * p1.x + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const z = 0.5 * (2 * p1.z + (-p0.z + p2.z) * t + (2 * p0.z - 5 * p1.z + 4 * p2.z - p3.z) * t2 + (-p0.z + 3 * p1.z - 3 * p2.z + p3.z) * t3);
      out.push({ x, y: sampleY(x, z), z });
    }
  }
  return out;
}

export function sampleStraightCorridor(
  t: { x: number; z: number; rotationY: number },
  approachDist: number,
  exitDist: number,
  stepMeters = 4.2,
): Array<{ x: number; z: number }> {
  const fx = -Math.sin(t.rotationY), fz = -Math.cos(t.rotationY);
  const total = approachDist + exitDist;
  const steps = Math.max(4, Math.ceil(total / stepMeters));
  const pts: Array<{ x: number; z: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const dist = -approachDist + (total * i) / steps;
    pts.push({ x: t.x + fx * dist, z: t.z + fz * dist });
  }
  return pts;
}

export function sampleCubicBezier(
  p0: { x: number; z: number },
  p1: { x: number; z: number },
  p2: { x: number; z: number },
  p3: { x: number; z: number },
  targetSpacing = 4.2,
): Array<{ x: number; z: number }> {
  const approxLen = Math.hypot(p1.x - p0.x, p1.z - p0.z) + Math.hypot(p2.x - p1.x, p2.z - p1.z) + Math.hypot(p3.x - p2.x, p3.z - p2.z);
  const steps = Math.max(6, Math.min(48, Math.ceil(approxLen / Math.max(2.5, targetSpacing))));
  const out: Array<{ x: number; z: number }> = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, u = 1 - t;
    out.push({
      x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
      z: u * u * u * p0.z + 3 * u * u * t * p1.z + 3 * u * t * t * p2.z + t * t * t * p3.z,
    });
  }
  return out;
}
