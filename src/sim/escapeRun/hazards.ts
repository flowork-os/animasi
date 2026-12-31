import type {
  EscapeEvent,
  EscapeHazardSpec,
  EscapeHazardState,
  EscapeRacerState,
  EscapeRunPlan,
  EscapeRunState,
} from './types.ts';

function getRampHeight(spec: EscapeHazardSpec, z: number): number {
  const z0 = spec.z - spec.length * 0.5;
  const t = Math.max(0, Math.min(1, (z - z0) / spec.length));
  return spec.height * t * t;
}

export function stepKnockedHazards(hazardStates: EscapeHazardState[], gravity: number, simDt: number): void {
  for (const hs of hazardStates) {
    if (!hs.hit) continue;
    hs.vy -= gravity * simDt;
    hs.x += hs.vx * simDt;
    hs.y = Math.max(0, hs.y + hs.vy * simDt);
    hs.z += hs.vz * simDt;
    hs.rotX += 5.5 * simDt;
    hs.rotZ += 4.2 * simDt;
    if (hs.y <= 0 && hs.vy < 0) {
      hs.vy = -hs.vy * 0.25;
      hs.vx *= 0.8;
      hs.vz *= 0.8;
    }
  }
}

export function applyHazardInteractions(
  r: EscapeRacerState,
  next: EscapeRunState,
  specMap: Map<string, EscapeHazardSpec>,
  events: EscapeEvent[],
): { groundH: number; onWobbleBridge: boolean } {
  let onWobbleBridge = false;
  let groundH = 0;

  for (const hs of next.hazardStates) {
    const spec = specMap.get(hs.id);
    if (!spec) continue;
    const dz = Math.abs(r.z - spec.z);
    const dx = Math.abs(r.x - spec.laneOffset);

    if (spec.kind === 'wobble_bridge' && dz <= spec.length * 0.5) {
      onWobbleBridge = true;
      r.rollRad = Math.sin(next.elapsedSec * 14 + r.slotIndex) * 0.14;
    } else if (spec.kind === 'ramp' && dz <= spec.length * 0.5 && dx <= spec.width * 0.6) {
      groundH = Math.max(groundH, getRampHeight(spec, r.z));
      if (!hs.hit && r.z >= spec.z + spec.length * 0.3) {
        hs.hit = true;
        r.vy = Math.max(r.vy, 11.8);
        r.airborne = true;
        r.pitchRad = -0.26;
        events.push({ type: 'ramp_launch', slotIndex: r.slotIndex, kind: 'ramp' });
      }
    } else if (spec.kind === 'trampoline' && dz <= spec.length * 0.55 && dx <= spec.width * 0.65 && r.y < 1.2) {
      if (!hs.hit) {
        hs.hit = true;
        r.vy = 14.5;
        r.airborne = true;
        r.pitchRad = -0.32;
        events.push({ type: 'ramp_launch', slotIndex: r.slotIndex, kind: 'trampoline' });
      }
    } else if (spec.kind === 'ring_gate' && !hs.hit && dz <= 2.4 && dx <= spec.width * 0.72) {
      hs.hit = true;
      r.boostTimer = 2.4;
      next.calloutText = 'TURBO BOOST!';
      next.calloutColor = '#38bdf8';
      next.calloutTimer = 1.0;
      events.push({ type: 'ring_boost', slotIndex: r.slotIndex });
    } else if (spec.kind === 'barrel_pack' && !hs.hit && dz <= 2.1 && dx <= spec.width * 0.62 && r.y < 1.8) {
      hs.hit = true;
      hs.vx = (r.x >= spec.laneOffset ? -1 : 1) * 9.5;
      hs.vy = 8.5;
      hs.vz = r.speed * 0.85;
      r.speed *= 0.66;
      next.cameraShake = Math.max(next.cameraShake, 0.45);
      events.push({ type: 'barrel_hit', slotIndex: r.slotIndex });
    }
  }

  return { groundH, onWobbleBridge };
}

export function resolveChaserCrushedCallout(plan: EscapeRunPlan, label: string, isHero: boolean): string {
  if (plan.lang === 'id') {
    return isHero ? 'JAGOAN TERGILAS!' : `${label.toUpperCase()} TERGILAS!`;
  }
  return isHero ? 'HERO CRUSHED!' : `${label.toUpperCase()} CRUSHED!`;
}
