import type { ObjectPlugin } from '../objects/types.ts';
import type { EntityAudioMap, EntityAudioSlot, EntityManifest } from './types.ts';
import {
  ENTITY_AUDIO_URLS,
  ENTITY_IDS,
  ENTITY_MANIFESTS,
  ENTITY_MODELS,
} from './registry.generated.ts';

/**
 * Returns true if `assetId` has been migrated into a self-contained Entity Bundle
 * inside `src/entities/<bucket>/<assetId>/`.
 */
export function hasEntityBundle(assetId: string): boolean {
  return Object.prototype.hasOwnProperty.call(ENTITY_MANIFESTS, assetId);
}

/**
 * Returns the validated manifest for a migrated entity bundle, or null.
 */
export function getEntityManifest(assetId: string): EntityManifest | null {
  return hasEntityBundle(assetId) ? ENTITY_MANIFESTS[assetId] : null;
}

/**
 * Returns the full audio URL map for a migrated entity bundle, or null.
 */
export function getEntityAudioUrls(assetId: string): EntityAudioMap | null {
  return hasEntityBundle(assetId) ? ENTITY_AUDIO_URLS[assetId] : null;
}

/**
 * STRICT zero-cross-fallback resolver:
 * - If `assetId` is a migrated entity bundle, returns the exact `/entities/<id>/<file>` URL
 *   declared for `slot` — or `null` if that slot is explicitly `null`.
 * - Never falls back to another slot, another entity, or legacy `public/sfx/` folders.
 */
export function getEntityAudioUrl(assetId: string, slot: EntityAudioSlot): string | null {
  const map = getEntityAudioUrls(assetId);
  if (!map) return null;
  return map[slot] ?? null;
}

/**
 * Returns the isolated 3D ObjectPlugin for a migrated entity bundle, or null.
 */
export function getEntityModelPlugin(assetId: string): ObjectPlugin | null {
  return hasEntityBundle(assetId) ? ENTITY_MODELS[assetId] : null;
}

/**
 * Lists all entity IDs currently migrated into `src/entities/`.
 */
export function listMigratedEntityIds(): readonly string[] {
  return ENTITY_IDS;
}

/**
 * Returns deduplicated public URLs across all migrated entity bundles so the audio engine
 * fetches & decodes each MP3 file once even when multiple slots (e.g. `siren` + `clue`) share it.
 */
export function getUniqueEntityAudioUrlsToPreload(): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const id of ENTITY_IDS) {
    const map = ENTITY_AUDIO_URLS[id];
    if (!map) continue;
    for (const url of Object.values(map)) {
      if (typeof url === 'string' && url.length > 0 && !seen.has(url)) {
        seen.add(url);
        urls.push(url);
      }
    }
  }
  return urls;
}
