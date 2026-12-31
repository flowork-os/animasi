export * from './types.ts';
export * from './registry.generated.ts';

import { TOUR_SCENE_MANIFESTS } from './registry.generated.ts';
import type { TourSceneManifest } from './types.ts';

export function getTourSceneManifest(id: string): TourSceneManifest | undefined {
  return TOUR_SCENE_MANIFESTS[id];
}
