import type { VClipHatId } from '../../sim/vclip/types.ts';
import { createBeanieHat } from './beanie/index.ts';
import { createBucketHat } from './bucket/index.ts';
import { createCapHat, type VClipHatMount } from './cap/index.ts';
import { createFedoraHat } from './fedora/index.ts';

const HAT_FACTORIES: Record<Exclude<VClipHatId, 'none'>, (color: string) => VClipHatMount> = {
  cap: createCapHat,
  beanie: createBeanieHat,
  fedora: createFedoraHat,
  bucket: createBucketHat,
};

export function createHatPlugin(hatId: VClipHatId | undefined, color: string): VClipHatMount | null {
  if (!hatId || hatId === 'none') return null;
  const fn = HAT_FACTORIES[hatId];
  return fn ? fn(color) : null;
}

export type { VClipHatMount };
