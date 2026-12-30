import type { AdBillboardSmashState } from './types.ts';

/**
 * Starts a dramatic break-off + topple-and-fall physics state for a hit reklame billboard.
 * Determines whether the billboard falls forward or backward relative to its facing direction
 * using the impact normal `(hitNx, hitNz)`.
 */
export function createAdBillboardSmash(
  homePos: { x: number; y: number; z: number },
  homeRotY: number,
  hitNx: number,
  hitNz: number,
  impactSpd: number,
  nowSec: number,
  thickness = 0.45,
  respawnDelaySec: number | null = null,
): AdBillboardSmashState {
  const len = Math.hypot(hitNx, hitNz) || 1;
  const ux = hitNx / len;
  const uz = hitNz / len;
  const boardFwdX = Math.sin(homeRotY);
  const boardFwdZ = Math.cos(homeRotY);
  const dot = ux * boardFwdX + uz * boardFwdZ;
  const tiltDir: 1 | -1 = dot >= 0 ? 1 : -1;

  const spd = Math.max(4, Math.min(26, impactSpd || 10));
  const launchSpd = Math.min(13, 3.2 + spd * 0.45);
  const sideBias = (ux * boardFwdZ - uz * boardFwdX) * 0.4;

  return {
    x: homePos.x,
    y: homePos.y + 0.08,
    z: homePos.z,
    vx: ux * launchSpd,
    vy: 3.4 + Math.min(5.2, spd * 0.24),
    vz: uz * launchSpd,
    tiltRad: 0,
    tiltDir,
    tiltVel: tiltDir * (2.6 + Math.min(3.4, spd * 0.16)),
    rollRad: 0,
    rollVel: sideBias * (1.2 + Math.min(1.6, spd * 0.06)),
    bounces: 0,
    settled: false,
    respawnAt: respawnDelaySec !== null && respawnDelaySec > 0 ? nowSec + respawnDelaySec : null,
    homeX: homePos.x,
    homeY: homePos.y,
    homeZ: homePos.z,
    homeRotY,
    thickness: Math.max(0.32, thickness),
  };
}

/**
 * Steps a falling/broken reklame billboard until it slams flat onto the ground and rests.
 * Returns `'falling' | 'fallen' | 'respawned'`.
 */
export function stepAdBillboardSmash(
  s: AdBillboardSmashState,
  dt: number,
  groundY: number,
  boundsHalf: number,
  nowSec: number,
): 'falling' | 'fallen' | 'respawned' {
  if (s.respawnAt !== null && nowSec >= s.respawnAt) {
    return 'respawned';
  }
  if (s.settled) {
    return 'fallen';
  }

  const safeDt = Math.min(0.05, Math.max(0, dt));
  const targetTilt = s.tiltDir * (Math.PI / 2);
  const limit = Math.max(10, boundsHalf - 4);

  const gravityTorque = Math.sin(Math.abs(s.tiltRad) + 0.22) * 8.4;
  s.tiltVel += s.tiltDir * gravityTorque * safeDt;
  s.tiltRad += s.tiltVel * safeDt;

  if (Math.abs(s.tiltRad) >= Math.PI / 2) {
    s.tiltRad = targetTilt;
    if (Math.abs(s.tiltVel) > 1.3 && s.bounces < 2) {
      s.tiltVel = -s.tiltVel * 0.22;
      s.bounces += 1;
    } else {
      s.tiltVel = 0;
    }
  }

  s.rollRad += s.rollVel * safeDt;
  s.rollRad = Math.max(-0.22, Math.min(0.22, s.rollRad));
  s.rollVel *= Math.max(0, 1 - 4.2 * safeDt);

  s.x = Math.max(-limit, Math.min(limit, s.x + s.vx * safeDt));
  s.z = Math.max(-limit, Math.min(limit, s.z + s.vz * safeDt));
  s.vy -= 22 * safeDt;
  s.y += s.vy * safeDt;

  const restY = groundY + s.thickness;
  if (s.y <= restY) {
    s.y = restY;
    if (Math.abs(s.vy) > 2.0 && s.bounces < 3) {
      s.vy = -s.vy * 0.28;
      s.vx *= 0.56;
      s.vz *= 0.56;
      s.bounces += 1;
    } else {
      s.vy = 0;
      s.vx *= Math.max(0, 1 - 7.5 * safeDt);
      s.vz *= Math.max(0, 1 - 7.5 * safeDt);
    }
  }

  const nearFlat = Math.abs(Math.abs(s.tiltRad) - Math.PI / 2) < 0.04;
  const nearStill = Math.hypot(s.vx, s.vz) < 0.22 && Math.abs(s.vy) < 0.15 && Math.abs(s.tiltVel) < 0.2;
  if (s.y <= restY + 0.02 && nearFlat && nearStill) {
    s.y = restY;
    s.tiltRad = targetTilt;
    s.tiltVel = 0;
    s.vx = 0;
    s.vy = 0;
    s.vz = 0;
    s.rollVel = 0;
    s.settled = true;
    return 'fallen';
  }
  return 'falling';
}
