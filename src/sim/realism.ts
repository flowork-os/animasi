import type { LightMode, TimeOfDay } from './types.ts';

export interface SlowMoState {
  active: boolean;
  scale: number;
  timeScale: number;
  remainingSec: number;
  durationSec: number;
  targetPos?: { x: number; y: number; z: number } | null;
}

export interface LightningState {
  active: boolean;
  intensity: number;
  flashIntensity: number;
  nextFlashInSec: number;
  nextBoltAt: number;
  flashRemainingSec: number;
  justStruck: boolean;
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

export interface AutoLightsOutput {
  brakeIntensity: number;
  reverseIntensity: number;
  hazardLeftOn: boolean;
  hazardRightOn: boolean;
}

export interface TireSurfaceFx {
  kind: 'none' | 'dust' | 'smoke' | 'splash' | 'snow' | 'mud';
  color: string;
  leaveSkid: boolean;
}

export function createSlowMoState(): SlowMoState {
  return { active: false, scale: 1, timeScale: 1, remainingSec: 0, durationSec: 0, targetPos: null };
}

export function triggerSlowMo(
  stateOrTarget: SlowMoState | { x: number; y: number; z: number },
  durationSec = 0.65,
  scale = 0.35,
): SlowMoState {
  const s = Math.max(0.15, Math.min(1, scale));
  const targetPos = 'x' in stateOrTarget ? { x: stateOrTarget.x, y: stateOrTarget.y, z: stateOrTarget.z } : null;
  return { active: true, scale: s, timeScale: s, remainingSec: durationSec, durationSec, targetPos };
}

export function stepSlowMoState(state: SlowMoState, rawDt: number): SlowMoState {
  if ((!state.active && state.remainingSec <= 0) || state.remainingSec <= 0) {
    return { active: false, scale: 1, timeScale: 1, remainingSec: 0, durationSec: 0, targetPos: null };
  }
  const rem = Math.max(0, state.remainingSec - rawDt);
  if (rem <= 0) return { active: false, scale: 1, timeScale: 1, remainingSec: 0, durationSec: 0, targetPos: null };
  const t = 1 - rem / Math.max(0.01, state.durationSec);
  const base = state.scale ?? state.timeScale ?? 0.35;
  const scale = base + (1 - base) * Math.pow(t, 2);
  return { active: true, scale, timeScale: scale, remainingSec: rem, durationSec: state.durationSec, targetPos: state.targetPos ?? null };
}

export function stepLightningState(state: LightningState, dt: number, stormActive: boolean | number, _clockSec: number | boolean = 0): LightningState {
  const activeFlag = typeof stormActive === 'boolean' ? stormActive : Boolean(_clockSec);
  if (!activeFlag) {
    return { active: false, intensity: 0, flashIntensity: 0, nextFlashInSec: 4, nextBoltAt: 4, flashRemainingSec: 0, justStruck: false };
  }
  let nextFlashInSec = state.nextFlashInSec ?? state.nextBoltAt ?? 4;
  let flashRemainingSec = state.flashRemainingSec ?? 0;
  if (flashRemainingSec > 0) {
    flashRemainingSec = Math.max(0, flashRemainingSec - dt);
    const inten = flashRemainingSec > 0.08 ? 1 : 0.4;
    return { active: true, intensity: inten, flashIntensity: inten, nextFlashInSec, nextBoltAt: nextFlashInSec, flashRemainingSec, justStruck: false };
  }
  nextFlashInSec -= dt;
  if (nextFlashInSec <= 0) {
    const nb = 3.5 + Math.random() * 5.5;
    return { active: true, intensity: 1, flashIntensity: 1, nextFlashInSec: nb, nextBoltAt: nb, flashRemainingSec: 0.22, justStruck: true };
  }
  return { active: true, intensity: 0, flashIntensity: 0, nextFlashInSec, nextBoltAt: nextFlashInSec, flashRemainingSec: 0, justStruck: false };
}

export function computeAutoVehicleLights(
  input: { speed?: number; throttle?: number; brake?: boolean; damage?: number; clockSec?: number; manualSignal?: string },
): AutoLightsOutput {
  const braking = Boolean(input.brake || ((input.speed ?? 0) > 1.5 && (input.throttle ?? 0) < -0.1));
  const reversing = (input.speed ?? 0) < -0.3;
  const blink = Math.floor((input.clockSec ?? 0) * 2.4) % 2 === 0;
  const damaged = (input.damage ?? 0) >= 0.45;
  const sig = input.manualSignal ?? 'none';
  return {
    brakeIntensity: braking ? 2.6 : 0.5,
    reverseIntensity: reversing ? 2.2 : 0,
    hazardLeftOn: blink && (damaged || sig === 'hazard' || sig === 'left'),
    hazardRightOn: blink && (damaged || sig === 'hazard' || sig === 'right'),
  };
}

export function computeSirenState(
  clockSec: number,
  activeOrRole: boolean | string,
): { leftOn: boolean; rightOn: boolean; phase: number; redIntensity: number; blueIntensity: number } {
  const active = typeof activeOrRole === 'boolean' ? activeOrRole : Boolean(activeOrRole);
  if (!active) return { leftOn: false, rightOn: false, phase: 0, redIntensity: 0, blueIntensity: 0 };
  const phase = (clockSec * 3.8) % 1;
  const leftOn = phase < 0.5;
  const rightOn = phase >= 0.5;
  return { leftOn, rightOn, phase, redIntensity: leftOn ? 2.8 : 0.15, blueIntensity: rightOn ? 2.8 : 0.15 };
}

export function computeTireSurfaceEffect(
  presetIdOrCode: string | number,
  speedAbs = 0,
  drifting = false,
): TireSurfaceFx {
  const p = String(presetIdOrCode);
  if (speedAbs < 1.2 && !drifting) return { kind: 'none', color: '#cbd5e1', leaveSkid: false };
  if (p === 'salju' || p === '6') return { kind: 'snow', color: '#f1f5f9', leaveSkid: drifting };
  if (p === 'laut' || p === 'pesisir' || p === 'teluk_aurora') return { kind: 'splash', color: '#e0f2fe', leaveSkid: false };
  if (p === 'gurun_ngarai' || p === '3') return { kind: 'dust', color: '#fde68a', leaveSkid: drifting };
  if (p === 'sirkuit' || p === 'kota_cyberpunk' || p === '4') return { kind: drifting ? 'smoke' : 'none', color: '#cbd5e1', leaveSkid: drifting };
  return { kind: speedAbs > 6 || drifting ? 'dust' : 'none', color: '#d6d3d1', leaveSkid: drifting };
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

export function stepFireExtinguish(
  damage: number,
  dt: number,
  rate = 0.35,
): { damage: number; nextDamage: number; burning: boolean; extinguished: boolean } {
  const prevBurning = damage >= 0.72;
  const next = Math.max(0, damage - rate * dt);
  const burning = next >= 0.72;
  return { damage: next, nextDamage: next, burning, extinguished: prevBurning && !burning };
}
