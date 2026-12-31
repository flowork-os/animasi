import type { SceneObject, Waypoint } from '../../sim/types.ts';
import { isPrimaryRoleEligible } from '../../sim/actorModes.ts';
import { MAP_IDS } from '../../maps/registry.generated.ts';
import type { MapPresetId } from '../../sim/types.ts';

export interface PathSample {
  x: number;
  z: number;
  yaw: number;
}

export function buildClosedPathMetrics(waypoints: readonly Waypoint[]) {
  const segLens: number[] = [];
  let total = 0;
  for (let i = 0; i < waypoints.length; i++) {
    const a = waypoints[i];
    const b = waypoints[(i + 1) % waypoints.length];
    const len = Math.max(0.01, Math.hypot(b.x - a.x, b.z - a.z));
    segLens.push(len);
    total += len;
  }
  return { segLens, total: Math.max(1, total) };
}

export function sampleClosedPath(
  waypoints: readonly Waypoint[],
  segLens: readonly number[],
  total: number,
  dist: number,
): PathSample {
  let rem = ((dist % total) + total) % total;
  for (let i = 0; i < waypoints.length; i++) {
    const len = segLens[i];
    if (rem <= len || i === waypoints.length - 1) {
      const t = Math.max(0, Math.min(1, rem / len));
      const a = waypoints[i];
      const b = waypoints[(i + 1) % waypoints.length];
      return {
        x: a.x + (b.x - a.x) * t,
        z: a.z + (b.z - a.z) * t,
        yaw: Math.atan2(b.x - a.x, b.z - a.z),
      };
    }
    rem -= len;
  }
  return { x: waypoints[0].x, z: waypoints[0].z, yaw: 0 };
}

export function lerpAngleRad(a: number, b: number, t: number): number {
  const diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  return a + diff * t;
}

export function resolveOfflineMapPreset(choice: string | 'random', seed: number): MapPresetId {
  if (choice !== 'random' && MAP_IDS.includes(choice)) return choice as MapPresetId;
  return MAP_IDS[Math.abs(seed) % MAP_IDS.length] as MapPresetId;
}

export function resolveNextRandomMapPreset(excludeId: string, seed: number): MapPresetId {
  const pool = MAP_IDS.filter((id) => id !== excludeId);
  if (pool.length === 0) return MAP_IDS[0] as MapPresetId;
  return pool[Math.abs(seed) % pool.length] as MapPresetId;
}

export function pickOfflineRunnerObject(objects: readonly SceneObject[]): SceneObject {
  const vehicles = objects.filter((o) => o.visible && isPrimaryRoleEligible(o));
  if (vehicles.length > 0) return vehicles[0];
  return objects.find((o) => o.visible) ?? objects[0];
}
