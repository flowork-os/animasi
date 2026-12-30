export function computeDerbyRingRadius(
  elapsedSec: number,
  initialRadius = 64,
  minRadius = 22,
  shrinkDurationSec = 42,
): number {
  const safeElapsed = Math.max(0, elapsedSec);
  const t = Math.max(0, Math.min(1, safeElapsed / Math.max(1, shrinkDurationSec)));
  const eased = t * t * (3 - 2 * t);
  return Number((initialRadius + (minRadius - initialRadius) * eased).toFixed(2));
}

export function isOutsideDerbyRing(
  pos: { x: number; z: number },
  anchor: { x: number; z: number },
  ringRadius: number,
): boolean {
  return Math.hypot(pos.x - anchor.x, pos.z - anchor.z) > ringRadius;
}

export function computeDerbyRamImpact(
  aPos: { x: number; z: number },
  bPos: { x: number; z: number },
  aSpeed: number,
  bSpeed: number,
): { hit: boolean; nx: number; nz: number; damageToA: number; damageToB: number; knockback: number } {
  const dx = bPos.x - aPos.x;
  const dz = bPos.z - aPos.z;
  const dist = Math.hypot(dx, dz);
  if (dist > 4.2 || dist < 0.001) {
    return { hit: false, nx: 0, nz: 0, damageToA: 0, damageToB: 0, knockback: 0 };
  }
  const nx = dx / dist;
  const nz = dz / dist;
  const combined = Math.max(0, aSpeed) + Math.max(0, bSpeed);
  if (combined < 5) {
    return { hit: false, nx, nz, damageToA: 0, damageToB: 0, knockback: 0 };
  }
  const aAdvantage = Math.max(0.25, aSpeed / Math.max(1, combined));
  const bAdvantage = Math.max(0.25, bSpeed / Math.max(1, combined));
  const baseDmg = Math.min(0.45, combined * 0.012);
  return {
    hit: true,
    nx,
    nz,
    damageToA: Number((baseDmg * bAdvantage).toFixed(3)),
    damageToB: Number((baseDmg * aAdvantage).toFixed(3)),
    knockback: Math.min(24, 9 + combined * 0.45),
  };
}

export type KothZoneStatus = 'idle' | 'capturing' | 'contested' | 'captured';

export interface KothZoneState {
  x: number;
  z: number;
  radius: number;
  progressPct: number;
  status: KothZoneStatus;
  capturesCount: number;
  zoneIndex: number;
}

export function createKothZoneState(x: number, z: number, radius = 13): KothZoneState {
  return { x, z, radius, progressPct: 0, status: 'idle', capturesCount: 0, zoneIndex: 0 };
}

export function pickNextKothAnchor(
  arenaLimit: number,
  seed: number,
  prevIndex: number,
): { x: number; z: number; zoneIndex: number } {
  const lim = Math.max(24, arenaLimit * 0.56);
  const spots = [
    { x: 0, z: 0 },
    { x: -lim, z: -lim * 0.65 },
    { x: lim, z: -lim * 0.65 },
    { x: lim, z: lim * 0.65 },
    { x: -lim, z: lim * 0.65 },
    { x: 0, z: -lim * 0.8 },
    { x: 0, z: lim * 0.8 },
  ];
  const shift = 1 + (Math.abs(Math.floor(Math.sin(seed * 27.13) * 1000)) % (spots.length - 1));
  const nextIdx = (prevIndex + shift) % spots.length;
  return { x: spots[nextIdx].x, z: spots[nextIdx].z, zoneIndex: nextIdx };
}

export function stepKothZone(
  state: KothZoneState,
  heroPos: { x: number; z: number } | null,
  enemyPositions: readonly { x: number; z: number }[],
  dt: number,
): { next: KothZoneState; justCaptured: boolean } {
  if (state.status === 'captured') return { next: state, justCaptured: false };
  const safeDt = Math.max(0, Math.min(0.25, dt));
  const heroInside = heroPos ? Math.hypot(heroPos.x - state.x, heroPos.z - state.z) <= state.radius : false;
  const enemyInside = enemyPositions.some((e) => Math.hypot(e.x - state.x, e.z - state.z) <= state.radius);

  let nextProgress = state.progressPct;
  let status: KothZoneStatus = 'idle';

  if (heroInside && enemyInside) status = 'contested';
  else if (heroInside) {
    status = 'capturing';
    nextProgress = Math.min(100, nextProgress + safeDt * 24);
  } else {
    status = 'idle';
    nextProgress = Math.max(0, nextProgress - safeDt * 6);
  }

  if (nextProgress >= 100) {
    return {
      next: { ...state, progressPct: 100, status: 'captured', capturesCount: state.capturesCount + 1 },
      justCaptured: true,
    };
  }
  return { next: { ...state, progressPct: Math.round(nextProgress * 10) / 10, status }, justCaptured: false };
}
