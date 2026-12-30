import type { MapPreset, SceneObject, TerrainState, VisualSettings } from '../sim/types.ts';

export interface TerrainSample {
  height: number;
  paint: number; // 0=reset, 1=grass, 2=soil, 3=sand, 4=asphalt, 5=gravel
}

/**
 * Standard selectable map shown in the PETA editor tab.
 */
export interface StandardMapPlugin {
  kind: 'standard';
  id: string;
  order?: number;
  preset: MapPreset;
  sampleTerrain?: (x: number, z: number, size: number) => TerrainSample;
  buildObjects: () => SceneObject[];
}

/**
 * Kids Live preset map shown in Live Studio & Remote Operator (#operator).
 */
export interface KidsMapPlugin {
  kind: 'kids';
  id: string;
  order?: number;
  title: string;
  subtitle: string;
  accent: string;
  terrainPreset: string;
  buildScene: (createTerrain: (presetId: string) => TerrainState) => {
    name: string;
    terrain: TerrainState;
    objects: SceneObject[];
    visual: VisualSettings;
    runSpeed: number;
  };
}

export type MapPlugin = StandardMapPlugin | KidsMapPlugin;

/* -------------------------------------------------------------------------- */
/* Map Bundle v1 Schema (1 Map = 1 Folder + Precision Reklame SSOT)           */
/* -------------------------------------------------------------------------- */

export const MAP_KINDS = ['standard', 'kids'] as const;
export type MapKind = (typeof MAP_KINDS)[number];

export const MAP_AD_FORMATS = ['16:9', '9:16'] as const;
export type MapAdFormat = (typeof MAP_AD_FORMATS)[number];

export const MAP_AD_SLOT_KINDS = ['side', 'shorts_gate'] as const;
export type MapAdSlotKind = (typeof MAP_AD_SLOT_KINDS)[number];

export const MAP_AD_STYLES = ['billboard', 'videotron', 'totem'] as const;
export type MapAdStyle = (typeof MAP_AD_STYLES)[number];

export const MAP_AD_MODES = [
  'spell',
  'guess_sound',
  'colors',
  'az',
  'shapes',
  'quiz',
  'track',
  'battle',
  'free',
  'manual',
] as const;
export type MapAdMode = (typeof MAP_AD_MODES)[number];

export interface MapManifest {
  schemaVersion: 1;
  id: string;
  kind: MapKind;
  order: number;
  name: string;
  description: string;
  terrainPreset: string;
  terrainSize: number;
  gridRes: number;
  waterLevel: number | null;
  safeHalfM: number;
  defaultTimeOfDay?: 'pagi' | 'siang' | 'sore' | 'malam';
  tags: string[];
  recommendedModes: MapAdMode[];
}

export interface BrandingExclusionZone {
  id: string;
  x: number;
  z: number;
  radius: number;
}

export interface MapAdSlotSpec {
  id: string;
  format: MapAdFormat;
  kind: MapAdSlotKind;
  style: MapAdStyle;
  x: number;
  z: number;
  headingRotY: number;
  inwardTiltRad: number;
  groundOffsetY: number;
  maxScale: number;
  clearanceRadius: number;
  protected: boolean;
  modes: MapAdMode[];
  clearanceY?: number;
  driveHalfSpanM?: number;
  decalOffsetForwardM?: number;
}

export interface MapAdSlotsFile {
  schemaVersion: 1;
  mapId: string;
  brandingExclusionZones: BrandingExclusionZone[];
  slots: MapAdSlotSpec[];
}

export interface MapLanePoint {
  x: number;
  z: number;
}

export interface MapLaneSpec {
  id: string;
  label: string;
  widthM: number;
  kind: 'loop' | 'linear' | 'corridor';
  points: MapLanePoint[];
  modes: MapAdMode[];
  pair16x9SlotId: string;
  pair9x16SlotId: string;
}

export interface MapLanesFile {
  schemaVersion: 1;
  mapId: string;
  lanes: MapLaneSpec[];
}

export interface MapBundleEntry {
  manifest: MapManifest;
  adSlots: MapAdSlotsFile;
  lanes: MapLanesFile;
  plugin: MapPlugin;
}
