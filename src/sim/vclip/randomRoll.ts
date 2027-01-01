import { createSeededRng } from './director.ts';
import { VCLIP_MOOD_LIST } from './presets.ts';
import { VCLIP_STORY_ARCS, type VClipStoryArcId } from './storyArcTemplates.ts';
import type {
  VClipHatId,
  VClipMoodPresetId,
  VClipOutfitId,
  VClipProjectConfig,
  VClipPropId,
  VClipShoeId,
  VClipVehicleId,
} from './types.ts';

export interface VClipRandomLocks {
  mood?: boolean;
  storyArc?: boolean;
  outfit?: boolean;
  shoe?: boolean;
  hat?: boolean;
  prop?: boolean;
  vehicle?: boolean;
}

export const VCLIP_OUTFIT_IDS: readonly VClipOutfitId[] = [
  'coat', 'hoodie', 'jacket', 'dress',
  'sweater', 'flannel', 'blazer', 'cardigan', 'varsity', 'trench',
];

export const VCLIP_SHOE_IDS: readonly VClipShoeId[] = [
  'sneakers', 'boots', 'loafers', 'heels',
  'oxford_high', 'sandals', 'hightop', 'ankle_boots',
];

export const VCLIP_HAT_IDS: readonly VClipHatId[] = ['none', 'cap', 'beanie', 'fedora', 'bucket'];
export const VCLIP_PROP_IDS: readonly VClipPropId[] = ['none', 'umbrella', 'guitar', 'headphones', 'scarf'];

export const VCLIP_VEHICLE_IDS: readonly VClipVehicleId[] = [
  'sedan', 'coupe', 'suv', 'van',
  'convertible', 'hatchback', 'pickup_retro', 'muscle_classic', 'wagon', 'campervan', 'kei_car',
];

const CAR_COLOR_POOL: readonly string[] = [
  '#e11d48', '#2563eb', '#f59e0b', '#10b981', '#a855f7',
  '#06b6d4', '#f97316', '#334155', '#be123c', '#0f766e',
  '#7c2d12', '#1d4ed8', '#f8fafc', '#ec4899',
];

const NON_NONE_ARCS: readonly Exclude<VClipStoryArcId, 'none'>[] = VCLIP_STORY_ARCS
  .filter((a): a is { id: Exclude<VClipStoryArcId, 'none'>; label: string } => a.id !== 'none')
  .map((a) => a.id);

/**
 * Pure deterministic randomizer for Fase 7 full-random roll (storyArc, outfit,
 * shoe, hat, prop, vehicle, carColor). Strictly preserves any field marked locked.
 */
export function applyRandomStyleRoll(
  prev: VClipProjectConfig,
  seed: number,
  locksOverride?: VClipRandomLocks,
): VClipProjectConfig {
  const locks: VClipRandomLocks = locksOverride ?? prev.director?.locks ?? {};
  const rng = createSeededRng((seed ^ 0x9e3779b9) >>> 0);
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length) % arr.length];

  const moodId: VClipMoodPresetId = locks.mood
    ? prev.moodId
    : pick(VCLIP_MOOD_LIST).id;

  const storyArcId: VClipStoryArcId = locks.storyArc
    ? (prev.storyArcId ?? 'none')
    : (rng() < 0.14 ? 'none' : pick(NON_NONE_ARCS));

  const girlOutfit = locks.outfit ? prev.girlStyle.outfitId : pick(VCLIP_OUTFIT_IDS);
  const boyOutfit = locks.outfit ? prev.boyStyle.outfitId : pick(VCLIP_OUTFIT_IDS);
  const girlShoe = locks.shoe ? prev.girlStyle.shoeId : pick(VCLIP_SHOE_IDS);
  const boyShoe = locks.shoe ? prev.boyStyle.shoeId : pick(VCLIP_SHOE_IDS);
  const girlHat = locks.hat ? prev.girlStyle.hatId : pick(VCLIP_HAT_IDS);
  const boyHat = locks.hat ? prev.boyStyle.hatId : pick(VCLIP_HAT_IDS);
  const girlProp = locks.prop ? prev.girlStyle.propId : pick(VCLIP_PROP_IDS);
  const boyProp = locks.prop ? prev.boyStyle.propId : pick(VCLIP_PROP_IDS);
  const vehicleId = locks.vehicle ? prev.vehicleId : pick(VCLIP_VEHICLE_IDS);
  const carColor = locks.vehicle ? prev.carColor : pick(CAR_COLOR_POOL);

  return {
    ...prev,
    moodId,
    storyArcId,
    vehicleId,
    carColor,
    girlStyle: {
      ...prev.girlStyle,
      outfitId: girlOutfit,
      shoeId: girlShoe,
      hatId: girlHat,
      propId: girlProp,
    },
    boyStyle: {
      ...prev.boyStyle,
      outfitId: boyOutfit,
      shoeId: boyShoe,
      hatId: boyHat,
      propId: boyProp,
    },
  };
}
