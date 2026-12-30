import type { ObjectPlugin } from './types.ts';
import { OBJECT_MODULES } from './index.ts';
import { ENTITY_MODELS } from '../entities/registry.generated.ts';

/**
 * Unified runtime catalog combining:
 * - 51 isolated moving entity bundles from `src/entities/<bucket>/<id>/model.ts`
 * - 28 static/edu/facility props from `src/objects/*.ts` (pending Pilar `src/props/`)
 * Sorted by `order` ascending, then alphabetically by `id`.
 */
const mergedById = new Map<string, ObjectPlugin>();
for (const prop of OBJECT_MODULES) {
  mergedById.set(prop.id, prop);
}
for (const entityModel of Object.values(ENTITY_MODELS)) {
  // Entity Bundles always take precedence as the canonical source of truth
  mergedById.set(entityModel.id, entityModel);
}

export const OBJECT_PLUGINS: ObjectPlugin[] = Array.from(mergedById.values()).sort((a, b) => {
  const oa = a.order ?? 999;
  const ob = b.order ?? 999;
  if (oa !== ob) return oa - ob;
  return a.id.localeCompare(b.id);
});

export const OBJECT_PLUGIN_MAP: Map<string, ObjectPlugin> = new Map(
  OBJECT_PLUGINS.map((p) => [p.id, p]),
);

export function getObjectPlugin(id: string): ObjectPlugin | undefined {
  return OBJECT_PLUGIN_MAP.get(id);
}
