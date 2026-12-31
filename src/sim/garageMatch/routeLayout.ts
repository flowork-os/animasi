import { sampleHermiteSegment, type Vec2XZ } from '../colorMode/index.ts';
import type { GarageMatchEpisodePlan, GarageMatchRound } from './catalog.ts';

export interface GarageStopPlacement {
  bayX: number;
  bayZ: number;
  /** Facing angle of the garage front opening (in Three.js Y-rotation radians). */
  headingRad: number;
  /** Point in front of the garage where the vehicle approaches along the road. */
  entryX: number;
  entryZ: number;
  /** Spot in front of the garage where the vehicle pauses to ask LIKE/COMMENT/SHARE. */
  inspectX: number;
  inspectZ: number;
  /** Spot inside the garage bay where the vehicle parks. */
  parkX: number;
  parkZ: number;
  /** Approach heading facing the garage doorway. */
  approachHeadingRad: number;
}

export interface GarageRoundRoute {
  startX: number;
  startZ: number;
  startHeadingRad: number;
  stops: GarageStopPlacement[];
  zoneAngleRad: number;
}

/**
 * Places 3 freestanding garages around distinct quadrants of the map so every
 * round feels like a real scenic adventure (never a rigid side-by-side row).
 */
export function buildGarageRoundRoute(opts: {
  roundIndex: number;
  seed: number;
  terrainSize: number;
  rng: () => number;
}): GarageRoundRoute {
  const terrainSize = Math.max(110, Math.min(420, opts.terrainSize));
  const rx = Math.max(30, Math.min(62, terrainSize * 0.25));
  const rz = Math.max(28, Math.min(56, terrainSize * 0.23));
  const dir: 1 | -1 = (opts.roundIndex % 2 === 0 ? 1 : -1) * (opts.seed % 2 === 0 ? 1 : -1) as 1 | -1;

  // Shift each round into a distinct starting quadrant around the map
  const zoneAngleRad =
    opts.rng() * Math.PI * 2 * 0.2 + (opts.roundIndex * (Math.PI * 2)) / 3 + (opts.seed & 0xff) * 0.024;
  const arcStep = (Math.PI * 2) / 3;

  const stops: GarageStopPlacement[] = [];
  for (let i = 0; i < 3; i++) {
    const jitter = (opts.rng() - 0.5) * 0.24;
    const theta = zoneAngleRad + dir * (i * arcStep + jitter);
    const radiusScale = 0.86 + opts.rng() * 0.22;
    const bayX = Math.cos(theta) * rx * radiusScale;
    const bayZ = Math.sin(theta) * rz * radiusScale;

    // Orient each freestanding garage to face slightly inward toward the adventure loop
    // so the vehicle curves smoothly into its doorway and the camera sees the front + ad roof
    const inwardX = -bayX;
    const inwardZ = -bayZ;
    const inwardAngle = Math.atan2(inwardX, inwardZ);
    const tangX = -dir * Math.sin(theta) * rx;
    const tangZ = dir * Math.cos(theta) * rz;
    const tangAngle = Math.atan2(tangX, tangZ);
    const blend = 0.35 + (opts.rng() - 0.5) * 0.16;
    const dx = Math.sin(inwardAngle) * (1 - blend) - Math.sin(tangAngle) * blend;
    const dz = Math.cos(inwardAngle) * (1 - blend) - Math.cos(tangAngle) * blend;
    // Garage local +Z points out of the doorway, so rotationY = atan2(outX, outZ)
    const headingRad = Math.atan2(dx, dz);
    const outX = Math.sin(headingRad);
    const outZ = Math.cos(headingRad);
    // Vehicle local -Z is forward, so facing into the garage means heading = atan2(outX, outZ)
    const approachHeadingRad = headingRad;

    stops.push({
      bayX,
      bayZ,
      headingRad,
      entryX: bayX + outX * 15.5,
      entryZ: bayZ + outZ * 15.5,
      inspectX: bayX + outX * 9.8,
      inspectZ: bayZ + outZ * 9.8,
      parkX: bayX + outX * 0.8,
      parkZ: bayZ + outZ * 0.8,
      approachHeadingRad,
    });
  }

  // Vehicle starts along the scenic approach curve ahead of Stop 0 (LIKE)
  const s0 = stops[0];
  const out0X = Math.sin(s0.headingRad);
  const out0Z = Math.cos(s0.headingRad);
  const startAngle = zoneAngleRad - dir * 0.58;
  const startX = Math.cos(startAngle) * rx * 0.62 + out0X * 4.5;
  const startZ = Math.sin(startAngle) * rz * 0.62 + out0Z * 4.5;
  const startHeadingRad = Math.atan2(-(s0.entryX - startX), -(s0.entryZ - startZ));

  return {
    startX,
    startZ,
    startHeadingRad,
    stops,
    zoneAngleRad,
  };
}

/**
 * Computes the minimum Euclidean spacing between the 3 garages in a round.
 * Useful for anti-cluster checks and unit tests.
 */
export function minGarageBayDistance(round: GarageMatchRound): number {
  let best = Infinity;
  for (let i = 0; i < round.bays.length; i++) {
    for (let j = i + 1; j < round.bays.length; j++) {
      const a = round.bays[i];
      const b = round.bays[j];
      const d = Math.hypot(a.bayX - b.bayX, a.bayZ - b.bayZ);
      if (d < best) best = d;
    }
  }
  return best;
}

/**
 * Samples the adventure road centerline of the active round so overlapping
 * background props can be cleanly cleared while the garages are active.
 */
export function sampleGarageAdventureCenterline(
  plan: GarageMatchEpisodePlan,
  roundIndex = 0,
): Vec2XZ[] {
  const round = plan.rounds[Math.max(0, Math.min(plan.rounds.length - 1, roundIndex))];
  if (!round) return [];
  const pts: Vec2XZ[] = [];
  const segments: Array<{ from: Vec2XZ; hFrom: number; to: Vec2XZ; hTo: number }> = [
    {
      from: { x: round.startX, z: round.startZ },
      hFrom: round.startHeadingRad,
      to: { x: round.bays[0].inspectX, z: round.bays[0].inspectZ },
      hTo: round.bays[0].approachHeadingRad,
    },
    {
      from: { x: round.bays[0].entryX, z: round.bays[0].entryZ },
      hFrom: round.bays[0].approachHeadingRad + Math.PI,
      to: { x: round.bays[1].inspectX, z: round.bays[1].inspectZ },
      hTo: round.bays[1].approachHeadingRad,
    },
    {
      from: { x: round.bays[1].entryX, z: round.bays[1].entryZ },
      hFrom: round.bays[1].approachHeadingRad + Math.PI,
      to: { x: round.bays[2].inspectX, z: round.bays[2].inspectZ },
      hTo: round.bays[2].approachHeadingRad,
    },
    {
      from: { x: round.bays[2].entryX, z: round.bays[2].entryZ },
      hFrom: round.bays[2].approachHeadingRad + Math.PI,
      to: { x: round.bays[0].entryX, z: round.bays[0].entryZ },
      hTo: round.bays[0].approachHeadingRad,
    },
  ];
  for (const seg of segments) {
    for (let s = 0; s <= 8; s++) {
      const p = sampleHermiteSegment(seg.from, seg.hFrom, seg.to, seg.hTo, s / 8);
      pts.push({ x: p.x, z: p.z });
    }
  }
  for (const b of round.bays) {
    pts.push({ x: b.bayX, z: b.bayZ }, { x: b.entryX, z: b.entryZ });
  }
  return pts;
}
