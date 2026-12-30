import defaultsJson from './defaults.json' with { type: 'json' };
import {
  MODE_FOLDER_IDS,
  MODE_FOLDER_MANIFESTS,
  MODE_FOLDER_PLUGINS,
} from './registry.generated.ts';
import type {
  ModeFolderManifest,
  ModePlugin,
  ResolvedModeFolderProfile,
} from './types.ts';
import type { ModeManifestDefaults } from '../sim/modeSandbox.ts';

const DEFAULTS = defaultsJson as unknown as ModeManifestDefaults;
const RESOLVED_CACHE = new Map<string, ResolvedModeFolderProfile>();
const PLUGIN_BY_ID = new Map<string, ModePlugin>(MODE_FOLDER_PLUGINS.map((p) => [p.id, p]));

export function listModeFolderIds(): readonly string[] {
  return MODE_FOLDER_IDS;
}

export function listActiveModeIds(): string[] {
  return MODE_FOLDER_IDS.filter((id) => MODE_FOLDER_MANIFESTS[id]?.status === 'active');
}

export function listPlannedModeIds(): string[] {
  return MODE_FOLDER_IDS.filter((id) => MODE_FOLDER_MANIFESTS[id]?.status === 'planned');
}

export function getModeFolderManifest(id: string): ModeFolderManifest | null {
  return MODE_FOLDER_MANIFESTS[id] ?? null;
}

export function getModePlugin(id: string): ModePlugin | null {
  return PLUGIN_BY_ID.get(id) ?? null;
}

export function getModeFolderDefaults(): ModeManifestDefaults {
  return DEFAULTS;
}

export function getResolvedModeFolderProfile(id: string): ResolvedModeFolderProfile | null {
  const cached = RESOLVED_CACHE.get(id);
  if (cached) return cached;
  const entry = MODE_FOLDER_MANIFESTS[id];
  if (!entry) return null;
  const resolved: ResolvedModeFolderProfile = {
    id: entry.id,
    label: entry.label,
    category: entry.category,
    status: entry.status,
    description: entry.description,
    world: { ...DEFAULTS.world, ...(entry.world ?? {}) },
    player: { ...DEFAULTS.player, ...(entry.player ?? {}) },
    audio: { ...DEFAULTS.audio, ...(entry.audio ?? {}) },
    camera: { ...DEFAULTS.camera, ...(entry.camera ?? {}) },
    hud: { ...DEFAULTS.hud, ...(entry.hud ?? {}) },
    ads: { ...DEFAULTS.ads, ...(entry.ads ?? {}) },
    recording: { ...DEFAULTS.recording, ...(entry.recording ?? {}) },
    antiDuplicate: { ...DEFAULTS.antiDuplicate, ...(entry.antiDuplicate ?? {}) },
  };
  RESOLVED_CACHE.set(id, resolved);
  return resolved;
}
