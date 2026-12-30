import type { SceneObject } from './types.ts';
import { createSceneObjectFromCatalog } from './catalog.ts';

const PLAYGROUND_ASSETS = new Set([
  'domino_block',
  'trampoline',
  'wobble_bridge',
  'swing_gate',
  'physics_ball',
  'ring_gate',
  'hot_air_balloon',
]);

export function isPlaygroundAsset(assetId: string): boolean {
  return PLAYGROUND_ASSETS.has(assetId);
}

export function computeTrampolineBounce(elapsedSec: number): {
  active: boolean;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
} {
  const dur = 0.65;
  if (elapsedSec < 0 || elapsedSec >= dur) {
    return { active: false, scaleX: 1, scaleY: 1, scaleZ: 1 };
  }
  const damp = Math.exp(-elapsedSec * 5.2);
  const osc = Math.sin(elapsedSec * 24) * damp;
  return {
    active: true,
    scaleX: 1 - osc * 0.14,
    scaleY: 1 + osc * 0.32,
    scaleZ: 1 - osc * 0.14,
  };
}

export function computeDominoFallAngle(
  elapsedSec: number,
  fallDir: 1 | -1 = 1,
): { tiltRad: number; shouldTriggerNext: boolean; settled: boolean } {
  const dur = 0.55;
  const t = Math.max(0, Math.min(1, elapsedSec / dur));
  const eased = 1 - Math.pow(1 - t, 3);
  return {
    tiltRad: eased * (Math.PI * 0.44) * fallDir,
    shouldTriggerNext: t >= 0.38 && t < 0.95,
    settled: t >= 1,
  };
}

export function findNextChainDomino(
  from: { id: string; x: number; z: number; rotY: number },
  candidates: readonly { id: string; x: number; z: number; fallen: boolean }[],
  dir: 1 | -1 = 1,
  maxDist = 4.6,
): string | null {
  const fx = -Math.sin(from.rotY) * dir;
  const fz = -Math.cos(from.rotY) * dir;
  let bestId: string | null = null;
  let bestD = maxDist;
  for (const d of candidates) {
    if (d.id === from.id || d.fallen) continue;
    const dx = d.x - from.x;
    const dz = d.z - from.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= 0.1 || dist >= bestD) continue;
    const dot = (dx * fx + dz * fz) / dist;
    if (dot < 0.35) continue;
    bestD = dist;
    bestId = d.id;
  }
  return bestId;
}

export function computeWobbleBridgeState(
  elapsedSec: number,
  intensity = 1,
): { active: boolean; pitchRad: number; rollRad: number; dipY: number } {
  const dur = 1.6;
  if (elapsedSec < 0 || elapsedSec >= dur) {
    return { active: false, pitchRad: 0, rollRad: 0, dipY: 0 };
  }
  const env = Math.exp(-elapsedSec * 2.4) * Math.min(1.5, Math.max(0.2, intensity));
  return {
    active: true,
    pitchRad: Math.sin(elapsedSec * 12) * 0.08 * env,
    rollRad: Math.cos(elapsedSec * 10) * 0.09 * env,
    dipY: -Math.abs(Math.sin(elapsedSec * 9)) * 0.22 * env,
  };
}

export function stepSwingGateSpring(
  angle: number,
  angVel: number,
  dt: number,
  stiffness = 18,
  damping = 3.2,
): { angle: number; angVel: number; angularVel: number; settled: boolean } {
  const safeDt = Math.min(0.05, Math.max(0, dt));
  const acc = -angle * stiffness - angVel * damping;
  const nextVel = angVel + acc * safeDt;
  const nextAngle = Math.max(-1.45, Math.min(1.45, angle + nextVel * safeDt));
  const settled = Math.abs(nextAngle) < 0.01 && Math.abs(nextVel) < 0.02;
  return { angle: nextAngle, angVel: nextVel, angularVel: nextVel, settled };
}

export function buildPlaygroundShowcase(originX = 0, originZ = -10): SceneObject[] {
  const out: SceneObject[] = [];
  const tramp = createSceneObjectFromCatalog('trampoline', { x: originX - 8, y: 0, z: originZ });
  if (tramp) out.push({ ...tramp, id: 'pg_trampoline_1', name: 'Trampolin' });
  const gate = createSceneObjectFromCatalog('swing_gate', { x: originX, y: 0, z: originZ });
  if (gate) out.push({ ...gate, id: 'pg_swing_gate_1', name: 'Gerbang Ayun' });
  const ball = createSceneObjectFromCatalog('physics_ball', { x: originX + 8, y: 0, z: originZ });
  if (ball) out.push({ ...ball, id: 'pg_ball_1', name: 'Bola Raksasa' });
  for (let i = 0; i < 6; i++) {
    const dom = createSceneObjectFromCatalog('domino_block', { x: originX + 14, y: 0, z: originZ - i * 2.4 });
    if (dom) out.push({ ...dom, id: `pg_domino_${i + 1}`, name: `Domino ${i + 1}` });
  }
  return out;
}
