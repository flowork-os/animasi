import type { SceneObject } from './types.ts';

export type VehicleRole = 'civilian' | 'police' | 'fire' | 'ambulance' | 'racer' | 'enemy' | 'hero';

export interface TrafficAgentState {
  targetX: number;
  targetZ: number;
  speed: number;
  cruiseSpeed: number;
  retargetAt: number;
  stuckTime: number;
  lastX: number;
  lastZ: number;
  pauseUntil: number;
  angleSeed: number;
}

export interface TrafficNeighbor {
  id: string;
  x: number;
  z: number;
  radius?: number;
}

export interface VehicleFireState {
  stage: 'intact' | 'smoking' | 'burning' | 'exploded';
  damage: number; // 0..1
  burning: boolean;
  fireIntensity: number;
  extinguishedAt: number | null;
  burnStartedAt: number | null;
  respawnAt: number | null;
}

export interface BiomeVisualConfig {
  fogColor: string;
  skyTop: string;
  skyHorizon: string;
  groundTint: string;
  sunIntensity: number;
  waterWaveAmp?: number;
  waterColor?: string;
  waterOpacity?: number;
  waterEmissive?: string;
  waterEmissiveIntensity?: number;
  hasFloatingClouds?: boolean;
  apronColor?: string;
  hideBorderTrees?: boolean;
  borderTrunkColor?: string;
  borderCrownColor?: string;
  autoSnow?: boolean;
}

export function getVehicleRole(obj: Pick<SceneObject, 'assetId' | 'vehicleRole'>): VehicleRole {
  if (obj.vehicleRole) return obj.vehicleRole as VehicleRole;
  if (obj.assetId === 'police_car') return 'police';
  if (obj.assetId === 'fire_truck') return 'fire';
  if (obj.assetId === 'ambulance') return 'ambulance';
  if (obj.assetId === 'sport_car' || obj.assetId === 'supercar_svj') return 'racer';
  return 'civilian';
}

export function applyVehicleRole(obj: SceneObject, role: VehicleRole): SceneObject;
export function applyVehicleRole(objects: SceneObject[], targetId: string, role: string): SceneObject[];
export function applyVehicleRole(
  objOrList: SceneObject | SceneObject[],
  roleOrId: VehicleRole | string,
  roleArg?: string,
): SceneObject | SceneObject[] {
  if (Array.isArray(objOrList)) {
    const targetId = roleOrId;
    const role = roleArg ?? 'primary';
    return objOrList.map((o) => {
      if (o.id === targetId) return { ...o, vehicleRole: role, isMainVehicle: role === 'primary' };
      if (role === 'primary' && o.vehicleRole === 'primary') return { ...o, vehicleRole: 'civilian', isMainVehicle: false };
      return o;
    });
  }
  return { ...objOrList, vehicleRole: roleOrId as VehicleRole };
}

export function isAutonomousTrafficEligible(obj: Pick<SceneObject, 'interaction' | 'assetId' | 'visible'>): boolean {
  if (obj.visible === false) return false;
  return obj.interaction === 'vehicle' || obj.interaction === 'aircraft';
}

export function pickTrafficTarget(
  _id: string,
  pos: { x: number; z: number },
  arenaLimit = 65,
  clockSec = 0,
  _role: VehicleRole = 'civilian',
  occupied: readonly TrafficNeighbor[] = [],
  prevAngleSeed?: number,
  slotIdx = 0,
  totalSlots = 1,
): TrafficAgentState {
  const r = Math.max(18, Math.min(arenaLimit * 0.85, 72));
  const baseAng = prevAngleSeed !== undefined
    ? prevAngleSeed + 1.6 + Math.random() * 1.4
    : (slotIdx / Math.max(1, totalSlots)) * Math.PI * 2 + Math.random() * 0.6;
  let bestX = Math.cos(baseAng) * r * 0.6;
  let bestZ = Math.sin(baseAng) * r * 0.6;
  let bestSeed = baseAng;
  for (let i = 0; i < 6; i++) {
    const ang = baseAng + i * 0.65;
    const dist = 16 + Math.random() * (r - 12);
    const x = Math.max(-r, Math.min(r, Math.cos(ang) * dist));
    const z = Math.max(-r, Math.min(r, Math.sin(ang) * dist));
    const farFromSelf = Math.hypot(x - pos.x, z - pos.z) > 12;
    const clear = occupied.every((n) => Math.hypot(x - n.x, z - n.z) > 8);
    if (farFromSelf && clear) {
      bestX = x;
      bestZ = z;
      bestSeed = ang;
      break;
    }
  }
  const cruiseSpeed = 10 + (slotIdx % 4) * 1.8;
  return {
    targetX: bestX,
    targetZ: bestZ,
    speed: cruiseSpeed * 0.6,
    cruiseSpeed,
    retargetAt: clockSec + 6 + Math.random() * 5,
    stuckTime: 0,
    lastX: pos.x,
    lastZ: pos.z,
    pauseUntil: 0,
    angleSeed: bestSeed,
  };
}

export function computeTrafficSeparation(
  selfId: string,
  pos: { x: number; z: number },
  neighbors: readonly TrafficNeighbor[],
  radius = 13.5,
): { steerX: number; steerZ: number; closestDist: number } {
  let sx = 0;
  let sz = 0;
  let closest = Infinity;
  for (const n of neighbors) {
    if (n.id === selfId) continue;
    const dx = pos.x - n.x;
    const dz = pos.z - n.z;
    const d = Math.hypot(dx, dz) || 0.001;
    closest = Math.min(closest, d);
    if (d < radius) {
      const push = (radius - d) / radius;
      sx += (dx / d) * push;
      sz += (dz / d) * push;
    }
  }
  return { steerX: sx, steerZ: sz, closestDist: closest };
}

export function stepAutonomousTrafficPose(
  pos: { x: number; z: number },
  rotY: number,
  currentSpeed: number,
  targetX: number,
  targetZ: number,
  targetSpeed: number,
  dt: number,
  arenaLimit = 80,
  turnRate = 2.35,
  sep?: { steerX: number; steerZ: number },
): { x: number; z: number; rotY: number; rotationY: number; speed: number; arrived: boolean; dist: number } {
  const sx = sep?.steerX ?? 0;
  const sz = sep?.steerZ ?? 0;
  const dx = targetX - pos.x + sx * 8;
  const dz = targetZ - pos.z + sz * 8;
  const dist = Math.hypot(targetX - pos.x, targetZ - pos.z);
  const desired = Math.atan2(-dx, -dz);
  const delta = Math.atan2(Math.sin(desired - rotY), Math.cos(desired - rotY));
  const nextRotY = rotY + delta * Math.min(1, dt * turnRate);
  const nextSpeed = currentSpeed + (targetSpeed - currentSpeed) * Math.min(1, dt * 3.0);
  const fx = -Math.sin(nextRotY);
  const fz = -Math.cos(nextRotY);
  const nx = Math.max(-arenaLimit, Math.min(arenaLimit, pos.x + fx * nextSpeed * dt));
  const nz = Math.max(-arenaLimit, Math.min(arenaLimit, pos.z + fz * nextSpeed * dt));
  return {
    x: nx,
    z: nz,
    rotY: nextRotY,
    rotationY: nextRotY,
    speed: nextSpeed,
    arrived: dist < 5.5,
    dist,
  };
}

export function applyDamageTick(state: VehicleFireState, amount: number, nowSec: number): VehicleFireState {
  const nextDmg = Math.max(0, Math.min(1, state.damage + amount));
  const stage: VehicleFireState['stage'] =
    nextDmg >= 1 ? 'exploded' : nextDmg >= 0.72 ? 'burning' : nextDmg >= 0.38 ? 'smoking' : 'intact';
  const burning = stage === 'burning';
  return {
    ...state,
    stage,
    damage: nextDmg,
    burning,
    fireIntensity: burning ? Math.min(1, (nextDmg - 0.6) / 0.4) : 0,
    burnStartedAt: burning && state.burnStartedAt === null ? nowSec : burning ? state.burnStartedAt : null,
    respawnAt: nextDmg >= 1 && state.respawnAt === null ? nowSec + 5.5 : state.respawnAt,
  };
}

export function isFireRespawnReady(state: VehicleFireState, nowSec: number): boolean {
  return state.respawnAt !== null && nowSec >= state.respawnAt;
}

export function getBiomeVisualConfig(presetId: string): BiomeVisualConfig {
  if (presetId === 'salju') {
    return { fogColor: '#dceeff', skyTop: '#3b82f6', skyHorizon: '#e0f2fe', groundTint: '#f1f5f9', sunIntensity: 1.9 };
  }
  if (presetId === 'gunung_berapi') {
    return { fogColor: '#451a1a', skyTop: '#1f0b0b', skyHorizon: '#9a3412', groundTint: '#292524', sunIntensity: 1.4 };
  }
  if (presetId === 'kota_cyberpunk') {
    return { fogColor: '#1e1b4b', skyTop: '#09071a', skyHorizon: '#4c1d95', groundTint: '#0f172a', sunIntensity: 0.9 };
  }
  if (presetId === 'gurun_ngarai') {
    return { fogColor: '#fde68a', skyTop: '#2563eb', skyHorizon: '#fef3c7', groundTint: '#d97706', sunIntensity: 2.2 };
  }
  return { fogColor: '#bae6fd', skyTop: '#0284c7', skyHorizon: '#e0f2fe', groundTint: '#22c55e', sunIntensity: 2.0 };
}

export function shouldTriggerCameraShake(
  actorIds: string[] | number,
  primaryId: string | null = null,
): boolean {
  if (typeof actorIds === 'number') return Math.abs(actorIds) >= (typeof primaryId === 'number' ? primaryId : 8);
  if (!primaryId) return false;
  return actorIds.includes(primaryId);
}

export function shouldTriggerEduTts(
  actorIdOrLast: string | number,
  primaryIdOrNow: string | number | null = null,
  cooldownMs = 1500,
): boolean {
  if (typeof actorIdOrLast === 'number' && typeof primaryIdOrNow === 'number') {
    return primaryIdOrNow - actorIdOrLast >= cooldownMs;
  }
  if (typeof primaryIdOrNow === 'string') {
    return actorIdOrLast === primaryIdOrNow;
  }
  return true;
}
