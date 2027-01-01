import type { VClipShoeId } from '../../sim/vclip/types.ts';
import { createAnkleBootPair } from './ankle_boots/index.ts';
import { createBootPair } from './boots/index.ts';
import { createHeelPair } from './heels/index.ts';
import { createHightopPair } from './hightop/index.ts';
import { createLoaferPair } from './loafers/index.ts';
import { createOxfordHighPair } from './oxford_high/index.ts';
import { createSandalPair } from './sandals/index.ts';
import { createSneakerPair, type VClipShoeMount } from './sneakers/index.ts';

const SHOE_FACTORIES: Record<VClipShoeId, (color: string) => { left: VClipShoeMount; right: VClipShoeMount }> = {
  sneakers: createSneakerPair,
  boots: createBootPair,
  loafers: createLoaferPair,
  heels: createHeelPair,
  oxford_high: createOxfordHighPair,
  sandals: createSandalPair,
  hightop: createHightopPair,
  ankle_boots: createAnkleBootPair,
};

export function createShoePairPlugin(shoeId: VClipShoeId | undefined, color: string) {
  const fn = SHOE_FACTORIES[shoeId ?? 'sneakers'] ?? createSneakerPair;
  return fn(color);
}

export type { VClipShoeMount };
