import { applyCrashDamage } from './damageAndHud.ts';
import type {
  CrashEvent,
  CrashHazardRuntime,
  CrashRacePlan,
  CrashRaceState,
  CrashRacerState,
} from './types.ts';

const GRAVITY = 26;

export function dampAngle(curr: number, target: number, k: number, dt: number): number {
  const diff = Math.atan2(Math.sin(target - curr), Math.cos(target - curr));
  return curr + diff * (1 - Math.exp(-k * dt));
}

export function dampValue(curr: number, target: number, k: number, dt: number): number {
  return curr + (target - curr) * (1 - Math.exp(-k * dt));
}

export function stepFlyingHazards(hazardStates: CrashHazardRuntime[], simDt: number): void {
  for (const hs of hazardStates) {
    if (!hs.hit) continue;
    hs.hitTimeSec += simDt;
    hs.vy -= GRAVITY * simDt;
    hs.x += hs.vx * simDt;
    hs.y += hs.vy * simDt;
    hs.z += hs.vz * simDt;
    hs.rotX += hs.spinX * simDt;
    hs.rotZ += hs.spinZ * simDt;
    if (hs.y < 0) {
      hs.y = 0;
      hs.vy = Math.abs(hs.vy) * 0.35;
      hs.vx *= 0.65;
      hs.vz *= 0.65;
      hs.spinX *= 0.6;
      hs.spinZ *= 0.6;
    }
  }
}

export function resolveRacerHazardHits(
  next: CrashRaceState,
  r: CrashRacerState,
  plan: CrashRacePlan,
  events: CrashEvent[],
): void {
  for (let hi = 0; hi < plan.hazards.length; hi++) {
    const hz = plan.hazards[hi];
    if (hz.kind === 'ramp' || hz.kind === 'bridge_jump' || hz.kind === 'oil_slick') continue;
    const hs = next.hazardStates[hi];
    if (!hs || hs.hit) continue;
    if (Math.abs(r.z - hz.z) > 2.2 || Math.abs(r.x - hz.laneX) > hz.width * 0.55 + 1.0) continue;
    if (hz.propId === 'swing_gate' || hz.propId === 'color_tunnel') continue;
    if (hz.propId === 'mud_puddle') {
      r.vz *= 0.92;
      continue;
    }
    if (hz.propId === 'trampoline' && !r.airborne) {
      r.airborne = true;
      r.y = Math.max(r.y, 0.8);
      r.vy = 18.5;
      r.pitchVel = 1.4;
      next.cameraShake = Math.max(next.cameraShake, 0.25);
      events.push({ type: 'hazard_hit', slotIndex: r.slotIndex, label: r.label, hazardId: hz.id, propId: 'trampoline' });
      continue;
    }
    if (!hz.knockable) continue;
    hs.hit = true;
    const side = r.x <= hz.laneX ? 1 : -1;
    hs.vx = side * (8.5 + (r.slotIndex % 3) * 2.5);
    hs.vy = 10.5 + (hz.heavy ? 2.5 : 4.5);
    hs.vz = r.vz * 1.15;
    hs.spinX = 8.5;
    hs.spinZ = side * 12.0;
    next.cameraShake = Math.max(next.cameraShake, hz.heavy ? 0.48 : 0.22);
    events.push({ type: 'hazard_hit', slotIndex: r.slotIndex, label: r.label, hazardId: hz.id, propId: hz.propId });
    if (hz.heavy || hz.kind === 'barrel_pack') {
      applyCrashDamage(next, r, hz.kind === 'barrel_pack' ? 0.22 : 0.14, plan, events);
      r.impactFlash = 0.7;
    }
  }
}

/** Pure state interpolation between fixed-step snapshots for silky-smooth rendering. */
export function interpolateCrashRaceState(
  prev: CrashRaceState,
  curr: CrashRaceState,
  alphaRaw: number,
): CrashRaceState {
  const a = Math.max(0, Math.min(1, alphaRaw));
  if (prev.racers.length !== curr.racers.length) return curr;
  const lerp = (u: number, v: number) => u + (v - u) * a;
  return {
    ...curr,
    racers: curr.racers.map((cr, i) => {
      const pr = prev.racers[i];
      return {
        ...cr,
        x: lerp(pr.x, cr.x),
        y: lerp(pr.y, cr.y),
        z: lerp(pr.z, cr.z),
        pitchRad: lerp(pr.pitchRad, cr.pitchRad),
        rollRad: lerp(pr.rollRad, cr.rollRad),
        yawRad: pr.yawRad + Math.atan2(Math.sin(cr.yawRad - pr.yawRad), Math.cos(cr.yawRad - pr.yawRad)) * a,
      };
    }),
    hazardStates: curr.hazardStates.map((ch, i) => {
      const ph = prev.hazardStates[i];
      if (!ph || !ch.hit) return ch;
      return {
        ...ch,
        x: lerp(ph.x, ch.x),
        y: lerp(ph.y, ch.y),
        z: lerp(ph.z, ch.z),
        rotX: lerp(ph.rotX, ch.rotX),
        rotZ: lerp(ph.rotZ, ch.rotZ),
      };
    }),
  };
}
