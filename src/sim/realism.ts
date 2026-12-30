import type { LightMode, TimeOfDay } from './types.ts';

export interface SlowMoState {
  active: boolean;
  scale: number;
  remainingSec: number;
  durationSec: number;
}

export interface LightningState {
  active: boolean;
  intensity: number;
  nextFlashInSec: number;
  flashRemainingSec: number;
}

export interface EmergencyCandidate {
  id: string;
  position: { x: number; y: number; z: number };
  x?: number;
  y?: number;
  z?: number;
  damage: number;
  stage?: 'intact' | 'smoking' | 'burning' | 'exploded';
  burning?: boolean;
}

export function createSlowMoState(): SlowMoState {
  return { active: false, scale: 1, remainingSec: 0, durationSec: 0 };
}

export function triggerSlowMo(state: SlowMoState, durationSec = 0.65, scale = 0.35): SlowMoState {
  return {
    active: true,
    scale: Math.max(0.15, Math.min(1, scale)),
    remainingSec: durationSec,
    durationSec,
  };
}

export function stepSlowMoState(state: SlowMoState, rawDt: number): SlowMoState {
  if (!state.active || state.remainingSec <= 0) {
    return { active: false, scale: 1, remainingSec: 0, durationSec: 0 };
  }
  const rem = Math.max(0, state.remainingSec - rawDt);
  if (rem <= 0) return { active: false, scale: 1, remainingSec: 0, durationSec: 0 };
  const t = 1 - rem / Math.max(0.01, state.durationSec);
  const scale = state.scale + (1 - state.scale) * Math.pow(t, 2);
  return { active: true, scale, remainingSec: rem, durationSec: state.durationSec };
}

export function stepLightningState(state: LightningState, dt: number, stormActive: boolean): LightningState {
  if (!stormActive) {
    return { active: false, intensity: 0, nextFlashInSec: 4, flashRemainingSec: 0 };
  }
  let { nextFlashInSec, flashRemainingSec } = state;
  if (flashRemainingSec > 0) {
    flashRemainingSec = Math.max(0, flashRemainingSec - dt);
    return { active: true, intensity: flashRemainingSec > 0.08 ? 1 : 0.4, nextFlashInSec, flashRemainingSec };
  }
  nextFlashInSec -= dt;
  if (nextFlashInSec <= 0) {
    return { active: true, intensity: 1, nextFlashInSec: 3.5 + Math.random() * 5.5, flashRemainingSec: 0.22 };
  }
  return { active: true, intensity: 0, nextFlashInSec, flashRemainingSec: 0 };
}

export function computeAutoVehicleLights(timeOfDay: TimeOfDay, userLight: LightMode): LightMode {
  if (userLight !== 'off') return userLight;
  if (timeOfDay === 'malam') return 'high';
  if (timeOfDay === 'senja' || timeOfDay === 'sore') return 'low';
  return 'off';
}

export function computeSirenState(clockSec: number, active: boolean): { leftOn: boolean; rightOn: boolean; phase: number } {
  if (!active) return { leftOn: false, rightOn: false, phase: 0 };
  const phase = (clockSec * 3.8) % 1;
  return { leftOn: phase < 0.5, rightOn: phase >= 0.5, phase };
}

export function computeTireSurfaceEffect(paintCode: number): 'asphalt' | 'dirt' | 'sand' | 'snow' | 'mud' | 'grass' {
  if (paintCode === 4) return 'asphalt';
  if (paintCode === 3) return 'sand';
  if (paintCode === 6) return 'snow';
  if (paintCode === 7) return 'mud';
  if (paintCode === 2 || paintCode === 5) return 'dirt';
  return 'grass';
}

export function getEmergencyRole(assetId: string): 'fire_truck' | 'ambulance' | 'police_car' | null {
  if (assetId === 'fire_truck') return 'fire_truck';
  if (assetId === 'ambulance') return 'ambulance';
  if (assetId === 'police_car') return 'police_car';
  return null;
}

export function findNearestBurningTarget(
  pos: { x: number; z: number },
  candidates: readonly EmergencyCandidate[],
  selfId = '',
  maxDist = 110,
): EmergencyCandidate | null {
  let best: EmergencyCandidate | null = null;
  let bestD = maxDist;
  for (const c of candidates) {
    if (c.id === selfId) continue;
    if (!c.burning && c.stage !== 'burning') continue;
    const cx = c.position?.x ?? c.x ?? 0;
    const cz = c.position?.z ?? c.z ?? 0;
    const d = Math.hypot(cx - pos.x, cz - pos.z);
    if (d < bestD) { bestD = d; best = c; }
  }
  return best;
}

export function findNearestDamagedTarget(
  pos: { x: number; z: number },
  candidates: readonly EmergencyCandidate[],
  selfId = '',
  maxDist = 110,
): EmergencyCandidate | null {
  let best: EmergencyCandidate | null = null;
  let bestD = maxDist;
  for (const c of candidates) {
    if (c.id === selfId) continue;
    if (c.damage <= 0.08) continue;
    const cx = c.position?.x ?? c.x ?? 0;
    const cz = c.position?.z ?? c.z ?? 0;
    const d = Math.hypot(cx - pos.x, cz - pos.z);
    if (d < bestD) { bestD = d; best = c; }
  }
  return best;
}

export function stepFireExtinguish(damage: number, dt: number, rate = 0.35): { damage: number; burning: boolean } {
  const next = Math.max(0, damage - rate * dt);
  return { damage: next, burning: next >= 0.72 };
}
