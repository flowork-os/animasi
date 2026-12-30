export interface CameraVec3 {
  x: number;
  y: number;
  z: number;
}

export interface CameraObstacleCylinder {
  x: number;
  y: number;
  z: number;
  radius: number;
  height: number;
}

export interface ResolveBattleCameraParams {
  heroPos: CameraVec3;
  desiredPos: CameraVec3;
  terrainSamples: readonly number[];
  obstacles: readonly CameraObstacleCylinder[];
  minGroundClearance?: number;
  minDist?: number;
  maxLift?: number;
  heroEyeOffset?: number;
}

export interface ResolvedBattleCamera {
  x: number;
  y: number;
  z: number;
  obstructed: boolean;
}

/**
 * Only hard-snap the Battle camera on first frame initialization or explicit zone teleport.
 * Preset/angle switches during combat must always interpolate smoothly.
 */
export function shouldSnapBattleCamera(camInit: boolean, zoneChanged = false): boolean {
  return !camInit || zoneChanged;
}

/**
 * Computes minimum Y for the camera endpoint so neither terrain at the camera
 * nor intermediate terrain ridges along the hero->camera segment occlude the hero.
 */
export function computeSegmentGroundFloor(
  terrainSamples: readonly number[],
  heroY: number,
  minClearance = 2.4,
  heroEyeOffset = 1.8,
): number {
  const n = terrainSamples.length;
  if (n === 0) return heroY + minClearance;
  let requiredY = terrainSamples[n - 1] + minClearance;
  const eyeY = heroY + heroEyeOffset;
  if (n >= 2) {
    for (let i = 1; i < n - 1; i++) {
      const t = i / (n - 1);
      if (t <= 0.08) continue;
      const ridgeY = terrainSamples[i] + 1.15;
      // Line from eyeY (t=0) to camY (t=1): eyeY + (camY - eyeY) * t >= ridgeY
      const neededCamY = eyeY + (ridgeY - eyeY) / t;
      if (neededCamY > requiredY) requiredY = neededCamY;
    }
  }
  return requiredY;
}

/**
 * Pure line-of-sight clearance resolver for Battle mode cameras.
 * Lifts camera smoothly above low obstacles or terrain ridges, and pulls forward
 * in front of tall solid structures (buildings, tunnels, billboards, trees, vehicles)
 * so the camera never sits inside or directly behind an obstructing object.
 */
export function resolveObstructedBattleCamera(
  params: ResolveBattleCameraParams,
): ResolvedBattleCamera {
  const {
    heroPos,
    desiredPos,
    terrainSamples,
    obstacles,
    minGroundClearance = 2.4,
    minDist = 5.2,
    maxLift = 11.5,
    heroEyeOffset = 1.8,
  } = params;

  const dx = desiredPos.x - heroPos.x;
  const dz = desiredPos.z - heroPos.z;
  const horizDist = Math.hypot(dx, dz);
  const eyeY = heroPos.y + heroEyeOffset;

  let targetY = Math.max(
    desiredPos.y,
    computeSegmentGroundFloor(terrainSamples, heroPos.y, minGroundClearance, heroEyeOffset),
  );
  let obstructed = targetY > desiredPos.y + 0.05;

  if (horizDist < 0.001) {
    return { x: desiredPos.x, y: targetY, z: desiredPos.z, obstructed };
  }

  const invLenSq = 1 / (horizDist * horizDist);
  const dirX = dx / horizDist;
  const dirZ = dz / horizDist;
  let bestT = 1.0;

  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const pad = obs.radius + 1.55;
    const relX = obs.x - heroPos.x;
    const relZ = obs.z - heroPos.z;
    const proj = (relX * dx + relZ * dz) * invLenSq;
    if (proj < -0.05 || proj > 1.15) continue;

    const clampedT = Math.max(0, Math.min(1, proj));
    const closestX = heroPos.x + dx * clampedT;
    const closestZ = heroPos.z + dz * clampedT;
    const perpDist = Math.hypot(obs.x - closestX, obs.z - closestZ);
    if (perpDist >= pad) continue;

    const obsTop = obs.y + obs.height;
    const lineY = eyeY + (targetY - eyeY) * Math.max(0.08, clampedT);
    if (obsTop + 0.4 <= lineY) continue;

    obstructed = true;
    const liftNeeded = obsTop + 1.9 - targetY;
    const totalLift = obsTop + 1.9 - desiredPos.y;
    if (totalLift <= maxLift) {
      if (liftNeeded > 0) targetY += liftNeeded;
      continue;
    }

    // Too tall to clear comfortably via lift — pull camera safely in front of obstacle.
    const chordHalf = Math.sqrt(Math.max(0, pad * pad - perpDist * perpDist));
    const tFront = Math.max(0, proj - (chordHalf + 0.8) / horizDist);
    const minT = Math.min(1, minDist / horizDist);
    if (tFront >= minT) {
      if (tFront < bestT) bestT = tFront;
    } else {
      // Obstacle is right next to the hero; lift camera above eye-level to keep hero visible.
      const fallbackLift = Math.min(desiredPos.y + maxLift, obsTop + 1.8);
      if (fallbackLift > targetY) targetY = fallbackLift;
    }
  }

  let rx = heroPos.x + dx * bestT;
  let rz = heroPos.z + dz * bestT;
  let ry = targetY;

  // Final endpoint de-penetration pass so camera never rests inside any obstacle cylinder.
  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const pad = obs.radius + 1.65;
    const ox = rx - obs.x;
    const oz = rz - obs.z;
    const dist = Math.hypot(ox, oz);
    const obsTop = obs.y + obs.height;
    if (dist < pad && ry < obsTop + 1.4 && ry > obs.y - 1.5) {
      obstructed = true;
      const pushX = dist > 0.01 ? ox / dist : dirX;
      const pushZ = dist > 0.01 ? oz / dist : dirZ;
      if (obsTop + 1.8 - ry <= maxLift * 0.75) {
        ry = obsTop + 1.8;
      } else {
        rx = obs.x + pushX * pad;
        rz = obs.z + pushZ * pad;
      }
    }
  }

  return { x: rx, y: ry, z: rz, obstructed };
}
