import {
  MAP_AD_SLOTS,
  MAP_IDS,
  MAP_LANES,
  MAP_MANIFESTS,
} from './registry.generated.ts';
import type {
  MapAdMode,
  MapAdSlotSpec,
  MapAdSlotsFile,
  MapLanesFile,
  MapManifest,
} from './types.ts';

export function listMapIds(): readonly string[] {
  return MAP_IDS;
}

export function getMapManifest(mapId: string): MapManifest | null {
  return MAP_MANIFESTS[mapId] ?? null;
}

export function getMapAdSlotsFile(mapId: string): MapAdSlotsFile | null {
  return MAP_AD_SLOTS[mapId] ?? null;
}

export function getMapLanesFile(mapId: string): MapLanesFile | null {
  return MAP_LANES[mapId] ?? null;
}

/**
 * Returns calibrated precision ad slots for a given map, video format (`16:9` / `9:16`),
 * and optional mode (`battle`, `track`, `free`, `manual`, edu modes).
 */
export function getMapAdSlotsForMode(
  mapId: string,
  format: '16:9' | '9:16',
  mode?: MapAdMode | null,
): MapAdSlotSpec[] {
  const file = MAP_AD_SLOTS[mapId];
  if (!file) return [];
  return file.slots.filter((s) => {
    if (s.format !== format) return false;
    if (mode && !s.modes.includes(mode)) return false;
    return true;
  });
}
