import type { SavedMapSlot, SceneObject, TerrainState, VisualSettings } from './types.ts';

const AUTOSAVE_KEY = 'flow_studio_autosave_v1';
const MAPS_KEY = 'flow_studio_saved_maps_v1';

interface SerializedTerrain {
  presetId: string;
  size: number;
  res: number;
  heights: number[];
  paint: number[];
  waterLevel: number | null;
  version: number;
  groundTint?: string;
  customMapKey?: string;
  customMapName?: string;
  customMapWaterLevel?: number | null;
}

export interface MapBackupPayload {
  schema?: string;
  name: string;
  terrain: TerrainState;
  visual: VisualSettings;
  objects: SceneObject[];
  runSpeed: number;
  savedAt?: number;
}

function serializeTerrain(t: TerrainState): SerializedTerrain {
  return {
    presetId: t.presetId,
    size: t.size,
    res: t.res,
    heights: Array.from(t.heights),
    paint: Array.from(t.paint),
    waterLevel: t.waterLevel,
    version: t.version ?? 1,
    groundTint: t.groundTint,
    customMapKey: t.customMapKey,
    customMapName: t.customMapName,
    customMapWaterLevel: t.customMapWaterLevel,
  };
}

function deserializeTerrain(raw: SerializedTerrain): TerrainState {
  return {
    presetId: raw.presetId,
    size: raw.size,
    res: raw.res,
    heights: new Float32Array(raw.heights || []),
    paint: new Uint8Array(raw.paint || []),
    waterLevel: raw.waterLevel ?? null,
    version: raw.version ?? 1,
    groundTint: raw.groundTint,
    customMapKey: raw.customMapKey,
    customMapName: raw.customMapName,
    customMapWaterLevel: raw.customMapWaterLevel,
  };
}

export function saveAutosave(payload: MapBackupPayload | {
  name: string;
  terrain: TerrainState;
  objects: SceneObject[];
  visual?: VisualSettings;
  runSpeed?: number;
}): boolean {
  try {
    const serialized = JSON.stringify({
      name: payload.name,
      terrain: serializeTerrain(payload.terrain),
      objects: payload.objects,
      visual: payload.visual,
      runSpeed: payload.runSpeed ?? 12,
      savedAt: Date.now(),
    });
    localStorage.setItem(AUTOSAVE_KEY, serialized);
    return true;
  } catch {
    return false;
  }
}

export function loadAutosave(): {
  name: string;
  terrain: TerrainState;
  objects: SceneObject[];
  visual: VisualSettings;
  runSpeed: number;
} | null {
  try {
    const raw = localStorage.getItem(AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.terrain || !Array.isArray(parsed?.objects)) return null;
    return {
      name: String(parsed.name ?? 'Peta Tersimpan'),
      terrain: deserializeTerrain(parsed.terrain),
      objects: parsed.objects as SceneObject[],
      visual: parsed.visual as VisualSettings,
      runSpeed: Number(parsed.runSpeed ?? 12),
    };
  } catch {
    return null;
  }
}

export function listSavedMaps(): SavedMapSlot[] {
  try {
    const raw = localStorage.getItem(MAPS_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr.map((s) => {
      const terrain = deserializeTerrain(s.terrain ?? s.data?.terrain);
      const objects = (s.objects ?? s.data?.objects ?? []) as SceneObject[];
      const visual = (s.visual ?? s.data?.visual) as VisualSettings;
      const runSpeed = Number(s.runSpeed ?? s.data?.runSpeed ?? 12);
      return {
        ...s,
        terrain,
        objects,
        visual,
        runSpeed,
        objectCount: s.objectCount ?? objects.length,
        thumbnail: s.thumbnail ?? null,
        data: { name: String(s.name ?? 'Peta'), terrain, visual, objects, runSpeed },
      } as SavedMapSlot;
    });
  } catch {
    return [];
  }
}

export function upsertSavedMap(
  slotOrName: SavedMapSlot | string,
  payload?: MapBackupPayload,
  thumbnail?: string | null,
): SavedMapSlot[] {
  let slot: SavedMapSlot;
  if (typeof slotOrName === 'string' && payload) {
    slot = {
      id: `map_${Date.now()}`,
      name: slotOrName,
      savedAt: Date.now(),
      terrain: payload.terrain,
      objects: payload.objects,
      visual: payload.visual,
      runSpeed: payload.runSpeed,
      thumbnail: thumbnail ?? null,
      objectCount: payload.objects.length,
      data: payload,
    };
  } else {
    slot = slotOrName as SavedMapSlot;
  }
  const existing = listSavedMaps().filter((s) => s.id !== slot.id && s.name !== slot.name);
  const next = [slot, ...existing];
  try {
    localStorage.setItem(
      MAPS_KEY,
      JSON.stringify(
        next.map((s) => ({
          id: s.id,
          name: s.name,
          savedAt: s.savedAt,
          thumbnail: s.thumbnail ?? null,
          objectCount: s.objectCount ?? s.objects.length,
          terrain: serializeTerrain(s.terrain),
          objects: s.objects,
          visual: s.visual,
          runSpeed: s.runSpeed ?? 12,
        })),
      ),
    );
  } catch {
    // ignore quota errors
  }
  return next;
}

export function buildBackupPayload(
  name: string,
  terrain: TerrainState,
  visual: VisualSettings,
  objects: SceneObject[],
  runSpeed = 12,
): MapBackupPayload {
  return {
    schema: 'flow-animation-backup-v1',
    name,
    terrain,
    visual,
    objects,
    runSpeed,
    savedAt: Date.now(),
  };
}

export function parseBackupPayload(jsonText: string): MapBackupPayload | null {
  try {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.terrain && Array.isArray(parsed.objects)) {
      return {
        name: String(parsed.name ?? 'Imported Map'),
        terrain: deserializeTerrain(parsed.terrain),
        visual: parsed.visual as VisualSettings,
        objects: parsed.objects as SceneObject[],
        runSpeed: Number(parsed.runSpeed ?? 12),
      };
    }
    return null;
  } catch {
    return null;
  }
}

export function estimateStorageUsageBytes(): number {
  try {
    let total = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      total += (k.length + (localStorage.getItem(k)?.length ?? 0)) * 2;
    }
    return total;
  } catch {
    return 0;
  }
}
