import type { VClipShoeId } from '../../sim/vclip/types.ts';
import { createBootPair } from './boots/index.ts';
import { createHeelPair } from './heels/index.ts';
import { createLoaferPair } from './loafers/index.ts';
import { createSneakerPair, type VClipShoeMount } from './sneakers/index.ts';

const SHOE_FACTORIES: Record<VClipShoeId, (color: string) => { left: VClipShoeMount; right: VClipShoeMount }> = {
  sneakers: createSneakerPair,
  boots: createBootPair,
  loafers: createLoaferPair,
  heels: createHeelPair,
};

export function createShoePairPlugin(shoeId: VClipShoeId | undefined, color: string) {
  const fn = SHOE_FACTORIES[shoeId ?? 'sneakers'] ?? createSneakerPair;
  return fn(color);
}

export type { VClipShoeMount };
