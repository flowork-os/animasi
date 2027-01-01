import type { VClipOutfitId } from '../../sim/vclip/types.ts';
import type { VClipCoreRig } from '../characters/buildCharacterCore.ts';
import { mountBlazerOutfit } from './blazer/index.ts';
import { mountCardiganOutfit } from './cardigan/index.ts';
import { mountCoatOutfit, type VClipOutfitMount } from './coat/index.ts';
import { mountDressOutfit } from './dress/index.ts';
import { mountFlannelOutfit } from './flannel/index.ts';
import { mountHoodieOutfit } from './hoodie/index.ts';
import { mountJacketOutfit } from './jacket/index.ts';
import { mountSweaterOutfit } from './sweater/index.ts';
import { mountTrenchOutfit } from './trench/index.ts';
import { mountVarsityOutfit } from './varsity/index.ts';

const OUTFIT_PLUGINS: Record<VClipOutfitId, (rig: VClipCoreRig) => VClipOutfitMount> = {
  coat: mountCoatOutfit,
  hoodie: mountHoodieOutfit,
  jacket: mountJacketOutfit,
  dress: mountDressOutfit,
  sweater: mountSweaterOutfit,
  flannel: mountFlannelOutfit,
  blazer: mountBlazerOutfit,
  cardigan: mountCardiganOutfit,
  varsity: mountVarsityOutfit,
  trench: mountTrenchOutfit,
};

export function mountOutfitPlugin(outfitId: VClipOutfitId | undefined, rig: VClipCoreRig): VClipOutfitMount {
  const fn = OUTFIT_PLUGINS[outfitId ?? 'coat'] ?? mountCoatOutfit;
  return fn(rig);
}

export type { VClipOutfitMount };
