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
  _minSpacing: number,
  rng: () => number,
): Array<{ x: number; z: number }> {
  const pts: Array<{ x: number; z: number }> = [];
  if (count <= 0) return pts;
  const limit = safeHalf * 0.86;
  const cornerSpan = Math.min(limit, safeHalf * 0.72);
  const edgeSpan = Math.min(limit, safeHalf * 0.74);

  // Explicit zone anchors: CENTER + 4 corners (NW, SE, NE, SW) + 4 edges (N, S, E, W)
  // Ordered to weave back and forth across the entire roadmap past reklame billboards
  const zoneAnchors: Array<[number, number]> = [
    [0, 0],                        // center
    [-cornerSpan, -cornerSpan],    // NW corner
    [cornerSpan, cornerSpan],      // SE corner
    [cornerSpan, -cornerSpan],     // NE corner
    [-cornerSpan, cornerSpan],     // SW corner
    [0, -edgeSpan],                // N edge
    [0, edgeSpan],                 // S edge
    [edgeSpan, 0],                 // E edge
    [-edgeSpan, 0],                // W edge
    [-cornerSpan * 0.55, -edgeSpan * 0.25],
    [cornerSpan * 0.55, edgeSpan * 0.25],
    [cornerSpan * 0.5, -cornerSpan * 0.45],
  ];

  const jitter = Math.min(24, safeHalf * 0.08);
  for (let idx = 0; idx < count; idx++) {
    const anchor = zoneAnchors[idx % zoneAnchors.length];
    const isCenter = idx === 0;
    const jx = isCenter ? randRange(-jitter * 0.35, jitter * 0.35, rng) : randRange(-jitter, jitter, rng);
    const jz = isCenter ? randRange(-jitter * 0.35, jitter * 0.35, rng) : randRange(-jitter, jitter, rng);
    let candX = Number(clampCoord(anchor[0] + jx, limit).toFixed(2));
    let candZ = Number(clampCoord(anchor[1] + jz, limit).toFixed(2));

    // Guarantee separation if count exceeds anchor templates
    if (pts.some((p) => Math.hypot(candX - p.x, candZ - p.z) < 42)) {
      const ang = (idx / Math.max(1, count)) * Math.PI * 2 + randRange(-0.2, 0.2, rng);
      const r = Math.min(limit, safeHalf * (idx % 2 === 0 ? 0.38 : 0.68));
      candX = Number(clampCoord(Math.cos(ang) * r, limit).toFixed(2));
      candZ = Number(clampCoord(Math.sin(ang) * r, limit).toFixed(2));
    }
    pts.push({ x: candX, z: candZ });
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
