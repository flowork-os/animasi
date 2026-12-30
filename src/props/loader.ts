import type { ObjectPlugin } from '../objects/types.ts';
import type { PropManifest, PropVariantManifest } from './types.ts';
import { PROP_IDS, PROP_MANIFESTS, PROP_MODELS, PROP_VARIANTS } from './registry.generated.ts';

export function listPropIds(): readonly string[] {
  return PROP_IDS;
}

export function hasPropBundle(id: string): boolean {
  return Object.prototype.hasOwnProperty.call(PROP_MANIFESTS, id);
}

export function getPropManifest(id: string): PropManifest | null {
  return hasPropBundle(id) ? PROP_MANIFESTS[id] : null;
}

export function getPropModelPlugin(id: string): ObjectPlugin | null {
  return hasPropBundle(id) ? PROP_MODELS[id] : null;
}

export function getPropVariants(parentId: string): readonly PropVariantManifest[] {
  return PROP_VARIANTS[parentId] ?? [];
}

export function getTotalPropVariantCount(): number {
  let total = 0;
  for (const list of Object.values(PROP_VARIANTS)) {
    total += list.length;
  }
  return total;
}
