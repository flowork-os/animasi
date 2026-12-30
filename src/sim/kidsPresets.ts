import { KIDS_MAP_PLUGINS } from '../maps/registry.ts';
import { createTerrainForPreset } from './physics.ts';
import type { KidsPresetId, SceneObject, TerrainState, VisualSettings } from './types.ts';

export interface KidsLivePresetMeta {
  id: KidsPresetId;
  title: string;
  subtitle: string;
  accent: string;
}

export const KIDS_LIVE_PRESETS: KidsLivePresetMeta[] = KIDS_MAP_PLUGINS.map((m) => ({
  id: m.id,
  title: m.title,
  subtitle: m.subtitle,
  accent: m.accent,
}));

export function buildKidsLivePreset(id: KidsPresetId): {
  name: string;
  terrain: TerrainState;
  objects: SceneObject[];
  visual: VisualSettings;
  runSpeed: number;
} | null {
  const plugin = KIDS_MAP_PLUGINS.find((m) => m.id === id) ?? KIDS_MAP_PLUGINS[0];
  if (!plugin) return null;
  return plugin.buildScene((presetId) => createTerrainForPreset(presetId));
}
