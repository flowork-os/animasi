import type { SceneObject, VisualSettings } from '../types.ts';

export function computeBounceSpeed(speed: number, restitution = 0.55): number {
  return Math.max(0, Math.abs(speed) * restitution);
}

export function computeCoverCrop(
  srcW: number,
  srcH: number,
  dstW: number,
  dstH: number,
): { sx: number; sy: number; sw: number; sh: number } {
  const srcAspect = srcW / Math.max(1, srcH);
  const dstAspect = dstW / Math.max(1, dstH);
  if (srcAspect > dstAspect) {
    const sw = srcH * dstAspect;
    return { sx: (srcW - sw) * 0.5, sy: 0, sw, sh: srcH };
  }
  const sh = srcW / dstAspect;
  return { sx: 0, sy: (srcH - sh) * 0.5, sw: srcW, sh };
}

export function computeDayNightPhase(clockSec: number, cycleMin = 15): {
  phase: number;
  timeOfDay: VisualSettings['timeOfDay'];
  sunElevation: number;
  sunAzimuth: number;
  sunIntensity: number;
  nightFactor: number;
  skyMixHex: string;
} {
  const dur = Math.max(30, cycleMin * 60);
  const phase = ((clockSec % dur) + dur) % dur / dur;
  const sunElevation = Math.sin(phase * Math.PI * 2) * 58;
  const sunAzimuth = phase * 360;
  let timeOfDay: VisualSettings['timeOfDay'] = 'siang';
  let skyMixHex = '#38bdf8';
  if (sunElevation < -5) { timeOfDay = 'malam'; skyMixHex = '#0f172a'; }
  else if (sunElevation < 12) { timeOfDay = 'senja'; skyMixHex = '#f97316'; }
  else if (sunElevation < 28) { timeOfDay = phase > 0.5 ? 'sore' : 'siang'; skyMixHex = '#fb923c'; }
  const sunIntensity = sunElevation < -5 ? 0.45 : Math.max(0.85, Math.sin(Math.max(0, phase) * Math.PI) * 2.2);
  const nightFactor = sunElevation < -5 ? 1 : sunElevation < 15 ? (15 - sunElevation) / 20 : 0;
  return { phase, timeOfDay, sunElevation, sunAzimuth, sunIntensity, nightFactor, skyMixHex };
}

export function computeHotSwapPatch(oldObj: SceneObject, newAsset: Partial<SceneObject>): SceneObject {
  return {
    ...oldObj,
    ...newAsset,
    id: oldObj.id,
    position: { ...oldObj.position },
    rotationY: oldObj.rotationY,
    waypoints: oldObj.waypoints ? [...oldObj.waypoints] : undefined,
  };
}

export function computeTreeToppleState(
  elapsedSec: number,
  fallDur = 0.75,
  holdDur = 7.0,
  regrowDur = 1.4,
): { phase: 'falling' | 'down' | 'regrowing' | 'standing'; scale: number; tiltRad: number; rotX: number; rotZ: number; fallen: boolean } {
  const e = Math.max(0, elapsedSec);
  if (e < fallDur) {
    const t = e / Math.max(0.05, fallDur);
    const tiltRad = Math.pow(t, 2.2) * (Math.PI * 0.46);
    return { phase: 'falling', scale: 1, tiltRad, rotX: 0, rotZ: -tiltRad, fallen: false };
  }
  if (e < fallDur + holdDur) {
    const tiltRad = Math.PI * 0.46;
    const shrink = Math.max(0.05, 1 - (e - fallDur) / 1.8);
    return { phase: 'down', scale: shrink, tiltRad, rotX: 0, rotZ: -tiltRad, fallen: true };
  }
  if (e < fallDur + holdDur + regrowDur) {
    const t = (e - fallDur - holdDur) / Math.max(0.05, regrowDur);
    return { phase: 'regrowing', scale: Math.max(0.05, Math.min(1, t)), tiltRad: 0, rotX: 0, rotZ: 0, fallen: false };
  }
  return { phase: 'standing', scale: 1, tiltRad: 0, rotX: 0, rotZ: 0, fallen: false };
}

export function computeVehicleDent(damage: number): { scaleX: number; scaleY: number; scaleZ: number; roughness: number; pitchOffset: number; rollOffset: number } {
  const d = Math.max(0, Math.min(1, damage));
  return { scaleX: 1 + d * 0.03, scaleY: 1 - d * 0.06, scaleZ: 1 - d * 0.05, roughness: 0.35 + d * 0.5, pitchOffset: d * 0.04, rollOffset: -d * 0.03 };
}

export function generateMapWideScatterPoints(
  count: number,
  mapSize = 200,
  seed = 1337,
  minSpacing = 12,
): Array<{ x: number; z: number }> {
  const out: Array<{ x: number; z: number }> = [];
  const arenaHalf = Math.max(24, mapSize * 0.42);
  let s = seed | 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 10000) / 10000;
  };
  for (let i = 0; i < count * 24 && out.length < count; i++) {
    const x = (rand() * 2 - 1) * arenaHalf;
    const z = (rand() * 2 - 1) * arenaHalf;
    if (out.every((p) => Math.hypot(p.x - x, p.z - z) >= minSpacing)) {
      out.push({ x: Number(x.toFixed(1)), z: Number(z.toFixed(1)) });
    }
  }
  for (let i = 0; i < count * 8 && out.length < count; i++) {
    const x = (rand() * 2 - 1) * arenaHalf;
    const z = (rand() * 2 - 1) * arenaHalf;
    out.push({ x: Number(x.toFixed(1)), z: Number(z.toFixed(1)) });
  }
  return out;
}

export function getKidsThemePatch(themeId: string): Partial<VisualSettings> {
  if (themeId === 'sunset' || themeId === 'sore') {
    return { timeOfDay: 'sore', sunElevation: 24, sunAzimuth: 245, sunIntensity: 1.9, exposure: 1.05, fogDistance: 270 };
  }
  if (themeId === 'night' || themeId === 'malam') {
    return { timeOfDay: 'malam', sunElevation: 38, sunAzimuth: 120, sunIntensity: 0.55, exposure: 0.9, fogDistance: 210 };
  }
  if (themeId === 'golden' || themeId === 'senja') {
    return { timeOfDay: 'senja', sunElevation: 12, sunAzimuth: 265, sunIntensity: 1.6, exposure: 1.0, fogDistance: 230 };
  }
  return { timeOfDay: 'siang', sunElevation: 56, sunAzimuth: 52, sunIntensity: 2.15, exposure: 1.08, fogDistance: 340 };
}

export function getRecordDimensions(
  aspect: '16:9' | '9:16',
  resolution: '720p' | '1080p' | '1440p' | '2k' | '4k' = '1080p',
  _maxDim?: number,
): { width: number; height: number; bitrate: number; clamped: boolean } {
  const short = resolution === '720p' ? 720 : resolution === '1440p' || resolution === '2k' ? 1440 : resolution === '4k' ? 2160 : 1080;
  const long = Math.round((short * 16) / 9 / 2) * 2;
  const bitrate = resolution === '4k' ? 24_000_000 : resolution === '1440p' || resolution === '2k' ? 14_000_000 : resolution === '720p' ? 5_000_000 : 8_000_000;
  const width = aspect === '9:16' ? short : long;
  const height = aspect === '9:16' ? long : short;
  return { width, height, bitrate, clamped: false };
}

export function isHeavyStructure(assetId: string): boolean {
  return assetId === 'barn' || assetId === 'house' || assetId === 'bridge' || assetId === 'color_garage' || assetId === 'color_tunnel' || assetId === 'counting_tower' || assetId === 'foam_car_wash';
}

export function isTreeAsset(assetId: string): boolean {
  return assetId === 'oak_tree' || assetId === 'pine_tree' || assetId.includes('tree') || assetId.includes('pohon');
}

export function isSolidObstacle(obj: Pick<SceneObject, 'assetId' | 'interaction'>): boolean {
  if (obj.interaction === 'surface') return false;
  return isHeavyStructure(obj.assetId) || isTreeAsset(obj.assetId) || obj.assetId === 'rock_cluster' || obj.assetId === 'barrier';
}

export function isWeaponHittable(obj: Pick<SceneObject, 'interaction' | 'assetId' | 'visible'>): boolean {
  if (obj.visible === false) return false;
  return obj.interaction !== 'surface' && !obj.assetId.includes('road');
}

export function isObjectStuckOrOutOfBounds(
  xOrPos: number | { x: number; y: number; z: number },
  yOrArenaOrSpeed?: number,
  zOrStuckSec?: number,
  arenaHalf?: number,
): boolean {
  if (typeof xOrPos === 'object') {
    const x = xOrPos.x;
    const y = xOrPos.y;
    const zz = xOrPos.z;
    const isPosWithStuckArgs = zOrStuckSec !== undefined && arenaHalf !== undefined;
    const half = isPosWithStuckArgs ? arenaHalf : (yOrArenaOrSpeed ?? 110);
    if (
      Math.abs(x) > half ||
      Math.abs(zz) > half ||
      y < -20 ||
      !Number.isFinite(x) ||
      !Number.isFinite(y) ||
      !Number.isFinite(zz)
    ) {
      return true;
    }
    return isPosWithStuckArgs ? Math.abs(yOrArenaOrSpeed ?? 0) < 0.15 && zOrStuckSec >= 6 : false;
  }
  const x = xOrPos;
  const y = yOrArenaOrSpeed ?? 0;
  const zz = zOrStuckSec ?? 0;
  const half = arenaHalf ?? 110;
  return (
    Math.abs(x) > half ||
    Math.abs(zz) > half ||
    y < -20 ||
    !Number.isFinite(x) ||
    !Number.isFinite(y) ||
    !Number.isFinite(zz)
  );
}

const AUTO_SHOTS = ['follow', 'orbit', 'wide', 'top', 'cinematic', 'hood'] as const;
export function pickAutoCameraShot(prevOrClock?: string | number, intervalSec?: number): string {
  if (typeof prevOrClock === 'number') {
    const step = Math.floor(prevOrClock / Math.max(1, intervalSec ?? 8));
    return AUTO_SHOTS[((step % AUTO_SHOTS.length) + AUTO_SHOTS.length) % AUTO_SHOTS.length];
  }
  const pool = AUTO_SHOTS.filter((s) => s !== prevOrClock);
  return pool[Math.floor(Math.random() * pool.length)] ?? 'follow';
}
