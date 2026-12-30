import type { ObjectPlugin } from './types.ts';
import { ENTITY_MODELS } from '../entities/registry.generated.ts';
import { PROP_MODELS } from '../props/registry.generated.ts';

/**
 * Unified runtime catalog powered 100% by isolated Nano-Modular Bundles:
 * - 51 moving entity bundles from `src/entities/<bucket>/<id>/model.ts`
 * - 28 static/edu/facility prop bundles from `src/props/<group>/<id>/model.ts`
 * Sorted by `order` ascending, then alphabetically by `id`.
 */
const mergedById = new Map<string, ObjectPlugin>();
for (const propModel of Object.values(PROP_MODELS)) {
  mergedById.set(propModel.id, propModel);
}
for (const entityModel of Object.values(ENTITY_MODELS)) {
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
