import {
  getAllowedCameoEntitiesForMap,
  getAllowedVehiclesForMap,
  VCLIP_AIRCRAFT_CAMEO_IDS,
  VCLIP_UNIVERSAL_ANIMAL_IDS,
  VCLIP_WILD_ANIMAL_IDS,
} from './worldCatalog.ts';

export interface AmbientSkyActor {
  kind: 'balloon' | 'entity';
  entityId: string;
  altitudeM: number;
  sideX: number;
  speedMps: number;
  phase: number;
  tintHex: string;
}

export interface AmbientGroundActor {
  kind: 'animal' | 'vehicle';
  entityId: string;
  laneX: number;
  baseZ: number;
  speedMps: number;
  dir: 1 | -1;
  phase: number;
}

export interface VClipAmbientPlan {
  sky: AmbientSkyActor[];
  ground: AmbientGroundActor[];
}

const BALLOON_TINTS = ['#f97316', '#ec4899', '#38bdf8', '#eab308', '#10b981', '#a855f7'];
const BIRD_IDS = ['songbird', 'owl', 'crow'] as const;

function hashAmb(seed: number, slot: number, salt: number): number {
  let h = (seed ^ Math.imul(slot + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Builds a deterministic simultaneous sky + ground ambient plan:
 * - Sky: 1–3 moving elements (balloon + birds/aircraft)
 * - Ground: 1–2 walking animals + 1 rolling background vehicle (theme-filtered)
 */
export function buildVClipAmbientPlan(
  seed: number,
  slotIndex: number,
  mapId?: string,
  userCameoId?: string,
): VClipAmbientPlan {
  const sky: AmbientSkyActor[] = [];
  const ground: AmbientGroundActor[] = [];

  const skyCount = 1 + (hashAmb(seed, slotIndex, 601) % 3); // 1..3
  const hasBalloon = (hashAmb(seed, slotIndex, 607) % 100) < 48;
  if (hasBalloon) {
    sky.push({
      kind: 'balloon',
      entityId: 'hot_air_balloon',
      altitudeM: 9.5 + (hashAmb(seed, slotIndex, 613) % 6),
      sideX: ((hashAmb(seed, slotIndex, 617) % 2 === 0) ? 1 : -1) * (8 + (hashAmb(seed, slotIndex, 619) % 10)),
      speedMps: 0.7 + ((hashAmb(seed, slotIndex, 621) % 10) * 0.08),
      phase: (hashAmb(seed, slotIndex, 623) % 100) * 0.06,
      tintHex: BALLOON_TINTS[hashAmb(seed, slotIndex, 629) % BALLOON_TINTS.length],
    });
  }
  while (sky.length < skyCount) {
    const idx = sky.length;
    const isAircraft = (hashAmb(seed, slotIndex + idx, 631) % 100) < 38;
    const pool = isAircraft ? VCLIP_AIRCRAFT_CAMEO_IDS : BIRD_IDS;
    const entityId = pool[hashAmb(seed, slotIndex + idx, 641) % pool.length];
    sky.push({
      kind: 'entity',
      entityId,
      altitudeM: (isAircraft ? 12 : 5.5) + (hashAmb(seed, slotIndex + idx, 643) % 6),
      sideX: (idx % 2 === 0 ? 1 : -1) * (7 + idx * 4.5),
      speedMps: isAircraft ? 4.8 + (idx * 1.1) : 2.1 + (idx * 0.6),
      phase: (hashAmb(seed, slotIndex + idx, 647) % 100) * 0.06,
      tintHex: '#ffffff',
    });
  }

  const allowedCameos = getAllowedCameoEntitiesForMap(mapId);
  const allowedAnimals = allowedCameos.filter((id) =>
    (VCLIP_UNIVERSAL_ANIMAL_IDS.includes(id) || VCLIP_WILD_ANIMAL_IDS.includes(id)) && !BIRD_IDS.includes(id as typeof BIRD_IDS[number]),
  );
  const primaryAnimal = userCameoId && allowedAnimals.includes(userCameoId)
    ? userCameoId
    : allowedAnimals[hashAmb(seed, slotIndex, 653) % Math.max(1, allowedAnimals.length)];

  if (primaryAnimal) {
    ground.push({
      kind: 'animal',
      entityId: primaryAnimal,
      laneX: (hashAmb(seed, slotIndex, 659) % 2 === 0 ? 1 : -1) * (4.6 + (hashAmb(seed, slotIndex, 661) % 3)),
      baseZ: -6 - (hashAmb(seed, slotIndex, 663) % 10),
      speedMps: 0.9 + ((hashAmb(seed, slotIndex, 673) % 8) * 0.12),
      dir: (hashAmb(seed, slotIndex, 677) % 2 === 0 ? 1 : -1),
      phase: (hashAmb(seed, slotIndex, 683) % 100) * 0.06,
    });
  }

  const vehPool = getAllowedVehiclesForMap(mapId, false);
  if (vehPool.length > 0 && (hashAmb(seed, slotIndex, 691) % 100) < 68) {
    const vehId = vehPool[hashAmb(seed, slotIndex, 701) % vehPool.length];
    ground.push({
      kind: 'vehicle',
      entityId: vehId,
      laneX: -9.5 - (hashAmb(seed, slotIndex, 709) % 5),
      baseZ: -12 + (hashAmb(seed, slotIndex, 719) % 18),
      speedMps: 4.5 + ((hashAmb(seed, slotIndex, 727) % 6) * 0.6),
      dir: (hashAmb(seed, slotIndex, 733) % 2 === 0 ? 1 : -1),
      phase: 0,
    });
  }

  return { sky, ground };
}

/**
 * Entities under `src/entities/{vehicles,animals}/` have their nose/head at `-Z` when `rotationY === 0`.
 * So travel toward `+Z` (`dir = 1`) needs `Math.PI`, and travel toward `-Z` (`dir = -1`) needs `0`.
 */
export function getEntityWorldYawForZDir(dir: 1 | -1): number {
  return dir > 0 ? Math.PI : 0;
}
