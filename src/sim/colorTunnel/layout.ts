import type {
  ColorTunnelLayoutResult,
  ColorTunnelPlacement,
  ColorTunnelSettings,
  TunnelPassComputation,
} from './types.ts';
import {
  clampIntervalRange,
  clampIntervalSec,
  clampTunnelSpeed,
  formatPaintTunnelDecal,
  pickLegDurationSec,
  resolveActiveColorList,
} from './helpers.ts';
import {
  clampCoord,
  generateSpreadBoothPoints,
  orderBoothsOrganically,
  randRange,
  rotationYFromForward,
  sampleCubicBezier,
  sampleStraightCorridor,
  shuffleInPlace,
  smoothClosedWaypointsCatmullRom,
} from './splines.ts';

export { smoothClosedWaypointsCatmullRom };

export function buildColorTunnelLayout(
  settings: ColorTunnelSettings,
  terrainSize: number,
  sampleY: (x: number, z: number) => number,
  rng: () => number = Math.random,
): ColorTunnelLayoutResult {
  if (settings.layoutMode === 'single') {
    const safeHalfSingle = Math.max(52, terrainSize * 0.38);
    return buildSingleBoothLayout(settings, terrainSize, sampleY, randRange(-safeHalfSingle * 0.45, safeHalfSingle * 0.45, rng), randRange(-safeHalfSingle * 0.45, safeHalfSingle * 0.45, rng), rng);
  }
  const baseColors = resolveActiveColorList(settings);
  const colors = settings.order === 'random' ? shuffleInPlace([...baseColors], rng) : baseColors;
  const safeHalf = Math.max(52, terrainSize * 0.40);
  const avgSec = settings.randomInterval
    ? (clampIntervalRange(settings.intervalMinSec, settings.intervalMaxSec).min + clampIntervalRange(settings.intervalMinSec, settings.intervalMaxSec).max) * 0.5
    : clampIntervalSec(settings.intervalSec);
  const targetSpacing = Math.max(54, Math.min(safeHalf * 0.95, avgSec * clampTunnelSpeed(settings.speed) * 0.72));
  const orderedPoints = orderBoothsOrganically(generateSpreadBoothPoints(colors.length, safeHalf, targetSpacing, rng), rng);

  const tunnels: ColorTunnelPlacement[] = orderedPoints.map((pt, i) => {
    const prev = orderedPoints[(i - 1 + orderedPoints.length) % orderedPoints.length];
    const next = orderedPoints[(i + 1) % orderedPoints.length];
    let fx = next.x - prev.x, fz = next.z - prev.z;
    if (Math.hypot(fx, fz) < 0.01) { fx = 0; fz = -1; }
    const len = Math.hypot(fx, fz);
    const colorOpt = colors[i % colors.length];
    return { x: pt.x, y: sampleY(pt.x, pt.z), z: pt.z, rotationY: rotationYFromForward(fx / len, fz / len), colorOpt, decalText: formatPaintTunnelDecal(colorOpt) };
  });

  const approachDist = 14, exitDist = 13;
  const smoothPts: Array<{ x: number; z: number }> = [];
  const legDurationsSec: number[] = [];

  for (let i = 0; i < tunnels.length; i++) {
    const t = tunnels[i], fx = -Math.sin(t.rotationY), fz = -Math.cos(t.rotationY);
    const corridor = sampleStraightCorridor(t, approachDist, exitDist, 4.2);
    smoothPts.push(...corridor);

    const nextT = tunnels[(i + 1) % tunnels.length], nfx = -Math.sin(nextT.rotationY), nfz = -Math.cos(nextT.rotationY);
    const exitPt = corridor[corridor.length - 1];
    const nextApproach = { x: clampCoord(nextT.x - nfx * approachDist, safeHalf * 0.96), z: clampCoord(nextT.z - nfz * approachDist, safeHalf * 0.96) };
    legDurationsSec.push(pickLegDurationSec(settings, rng));
    const handleLen = Math.min(safeHalf * 0.28, Math.max(16, Math.hypot(nextApproach.x - exitPt.x, nextApproach.z - exitPt.z) * 0.26));
    const curvePts = sampleCubicBezier(exitPt, { x: exitPt.x + fx * handleLen, z: exitPt.z + fz * handleLen }, { x: nextApproach.x - nfx * handleLen, z: nextApproach.z - nfz * handleLen }, nextApproach, 4.2);
    if (curvePts.length > 2) smoothPts.push(...curvePts.slice(1, curvePts.length - 1));
  }

  const first = tunnels[0];
  const startX = clampCoord(first.x + Math.sin(first.rotationY) * approachDist, safeHalf * 0.96);
  const startZ = clampCoord(first.z + Math.cos(first.rotationY) * approachDist, safeHalf * 0.96);
  return {
    layoutMode: 'spread',
    booth: first,
    tunnels,
    waypoints: smoothPts.map((p) => ({ x: p.x, y: sampleY(p.x, p.z), z: p.z })),
    startPos: { x: startX, y: sampleY(startX, startZ), z: startZ, rotationY: first.rotationY },
    legDurationsSec,
    spreadRadius: Math.round(safeHalf),
  };
}

export function buildSingleBoothLayout(
  settings: ColorTunnelSettings,
  terrainSize: number,
  sampleY: (x: number, z: number) => number,
  centerX = 0,
  centerZ = 0,
  rng: () => number = Math.random,
): ColorTunnelLayoutResult {
  const colors = resolveActiveColorList(settings);
  const firstColor = settings.order === 'random' ? colors[Math.floor(Math.max(0, Math.min(0.9999, rng())) * colors.length)] : colors[0];
  const safeHalf = Math.max(52, terrainSize * 0.39);
  const legSec = pickLegDurationSec(settings, rng);
  const radius = Math.max(Math.min(safeHalf * 0.62, 58), Math.min(safeHalf * 0.88, Math.max(180, legSec * clampTunnelSpeed(settings.speed)) / (Math.PI * 1.65)));

  const booth: ColorTunnelPlacement = { x: centerX, y: sampleY(centerX, centerZ), z: centerZ, rotationY: 0, colorOpt: firstColor, decalText: formatPaintTunnelDecal(firstColor) };
  const approachDist = 15, exitDist = 14;
  const corridor = sampleStraightCorridor(booth, approachDist, exitDist, 4.2);
  const side = rng() < 0.5 ? 1 : -1;
  const loopWidth = Math.min(safeHalf * 1.15, Math.max(58, radius * 1.32)) * side;
  const northReach = Math.min(safeHalf * 0.78, Math.max(46, radius * 0.78));
  const southReach = Math.min(safeHalf * 0.78, Math.max(48, radius * 0.82));
  const exitPt = corridor[corridor.length - 1], enterPt = corridor[0];
  const farSidePt = { x: clampCoord(centerX + loopWidth, safeHalf * 0.94), z: centerZ };
  const arc1 = sampleCubicBezier(
    exitPt,
    { x: exitPt.x, z: clampCoord(exitPt.z - northReach * 0.85, safeHalf * 0.95) },
    { x: farSidePt.x, z: clampCoord(centerZ - northReach, safeHalf * 0.95) },
    farSidePt,
    4.2,
  );
  const arc2 = sampleCubicBezier(
    farSidePt,
    { x: farSidePt.x, z: clampCoord(centerZ + southReach, safeHalf * 0.95) },
    { x: enterPt.x, z: clampCoord(enterPt.z + southReach * 0.85, safeHalf * 0.95) },
    enterPt,
    4.2,
  );
  const combinedPts = [...corridor, ...arc1.slice(1, arc1.length - 1), farSidePt, ...arc2.slice(1, arc2.length - 1)];
  const startZ = centerZ + approachDist;
  return {
    layoutMode: 'single',
    booth,
    tunnels: [booth],
    waypoints: combinedPts.map((p) => ({ x: p.x, y: sampleY(p.x, p.z), z: p.z })),
    startPos: { x: centerX, y: sampleY(centerX, startZ), z: startZ, rotationY: 0 },
    legDurationsSec: [legSec],
    spreadRadius: Math.round(radius),
  };
}

export function computeTunnelSprayProgress(
  actorX: number,
  actorZ: number,
  tunnelX: number,
  tunnelZ: number,
  tunnelRotY: number,
  halfWidth = 4.3,
  halfLength = 5.2,
): TunnelPassComputation {
  const dx = actorX - tunnelX, dz = actorZ - tunnelZ;
  const cos = Math.cos(-tunnelRotY), sin = Math.sin(-tunnelRotY);
  const localX = dx * cos + dz * sin;
  const localZ = -dx * sin + dz * cos;
  return { localX, localZ, inside: Math.abs(localX) <= halfWidth && Math.abs(localZ) <= halfLength, depthProgress: Math.max(0, Math.min(1, (halfLength - localZ) / (halfLength * 2))) };
}
