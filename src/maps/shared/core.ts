import type { SceneObject, TerrainState, VisualSettings, Waypoint } from '../../sim/types.ts';
import { getObjectPlugin, OBJECT_PLUGINS } from '../../objects/registry.ts';

export const DEFAULT_MAP_VISUAL: VisualSettings = {
  timeOfDay: 'siang',
  weather: 'cerah',
  exposure: 1.08,
  contrast: 1.04,
  saturation: 1.08,
  sunAzimuth: 52,
  sunElevation: 48,
  sunIntensity: 2.1,
  shadowStrength: 0.72,
  shadowSoftness: 3,
  fogDistance: 320,
  tiltShift: false,
};

let mapIdCounter = 1;
export function createMapObjectId(prefix: string): string {
  mapIdCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${mapIdCounter}`;
}

export function spawnObj(
  assetId: string,
  pos: { x: number; y: number; z: number },
  overrides: Partial<SceneObject> = {},
): SceneObject {
  const item = getObjectPlugin(assetId) ?? OBJECT_PLUGINS[0];
  return {
    id: overrides.id ?? createMapObjectId(item.id),
    name: overrides.name ?? item.name,
    assetId: item.id,
    category: overrides.category ?? item.category,
    interaction: overrides.interaction ?? item.interaction,
    position: { ...pos },
    rotationY: overrides.rotationY ?? 0,
    scale: overrides.scale ?? item.defaultScale,
    color: overrides.color ?? item.defaultColor,
    decalText: overrides.decalText ?? '',
    visible: overrides.visible ?? true,
    isMainVehicle: overrides.isMainVehicle ?? false,
    isSecondaryVehicle: overrides.isSecondaryVehicle ?? false,
    customModelKey: overrides.customModelKey,
    eduColorName: overrides.eduColorName,
    eduLabelEn: overrides.eduLabelEn,
    waypoints: overrides.waypoints ? overrides.waypoints.map((w) => ({ ...w })) : [],
    halfExtents: { ...item.halfExtents },
    mass: item.mass,
    maxSpeed: item.maxSpeed,
    soundClass: item.soundClass,
    hitchedToId: overrides.hitchedToId ?? null,
    isParked: overrides.isParked,
  };
}

export const RAINBOW_HEX = [
  '#ef4444', '#f97316', '#facc15', '#22c55e',
  '#06b6d4', '#3b82f6', '#a855f7', '#ec4899',
];

export function bilinearHeight(terrain: TerrainState, x: number, z: number): number {
  const half = terrain.size * 0.5;
  const u = Math.max(0, Math.min(1, (x + half) / terrain.size));
  const v = Math.max(0, Math.min(1, (z + half) / terrain.size));
  const maxIdx = terrain.res - 1;
  const gx = u * maxIdx, gz = v * maxIdx;
  const x0 = Math.floor(gx), z0 = Math.floor(gz);
  const x1 = Math.min(maxIdx, x0 + 1), z1 = Math.min(maxIdx, z0 + 1);
  const fx = gx - x0, fz = gz - z0;
  const h00 = terrain.heights[z0 * terrain.res + x0] ?? 0;
  const h10 = terrain.heights[z0 * terrain.res + x1] ?? 0;
  const h01 = terrain.heights[z1 * terrain.res + x0] ?? 0;
  const h11 = terrain.heights[z1 * terrain.res + x1] ?? 0;
  const a = h00 + (h10 - h00) * fx;
  const b = h01 + (h11 - h01) * fx;
  return a + (b - a) * fz;
}

export function makeOvalLoop(
  rx: number,
  rz: number,
  count: number,
  yOffset = 0,
  terrain?: TerrainState,
): Waypoint[] {
  const pts: Waypoint[] = [];
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const x = Number((Math.cos(a) * rx).toFixed(1));
    const z = Number((Math.sin(a) * rz).toFixed(1));
    const y = yOffset > 0 ? yOffset : terrain ? bilinearHeight(terrain, x, z) : 0;
    pts.push({ x, y, z });
  }
  return pts;
}

export function rotateWaypoints(pts: Waypoint[], offset: number): Waypoint[] {
  const n = pts.length;
  const k = ((offset % n) + n) % n;
  return [...pts.slice(k), ...pts.slice(0, k)];
}

export interface MapTerrainSpawnOpts {
  getHeight?: (x: number, z: number) => number;
  waterLevel?: number | null;
  minGroundY?: number;
  nearSpawnCount?: number;
}
