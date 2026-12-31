import type { ConvoyOrderEpisodePlan } from './catalog.ts';

function pointToSegmentDist(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const vx = bx - ax;
  const vz = bz - az;
  const lenSq = vx * vx + vz * vz;
  if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
  return Math.hypot(px - (ax + vx * t), pz - (az + vz * t));
}

/**
 * Checks whether a static map prop interferes with a free-roam convoy episode:
 * hides unrelated Edu blocks, clears space around spawn/arches/blocks, and opens
 * the driving & sightline corridor between consecutive targets (especially spawn -> first block).
 */
export function doesObjectBlockConvoy(
  plan: ConvoyOrderEpisodePlan,
  assetId: string,
  x: number,
  z: number,
): boolean {
  if (assetId === 'letter_block' || assetId === 'number_block' || assetId === 'shape_block') {
    return true;
  }
  if (Math.hypot(x - plan.spawn.x, z - plan.spawn.z) < 9.5) return true;
  if (Math.hypot(x - plan.finishGate.x, z - plan.finishGate.z) < 12.5) return true;

  for (const item of plan.items) {
    const clearR = item.adSlotIndex !== undefined ? 10.5 : 8.5;
    if (Math.hypot(x - item.x, z - item.z) < clearR) return true;
  }

  // Opening sightline corridor from spawn -> first target block
  if (plan.items.length > 0) {
    const first = plan.items[0];
    if (pointToSegmentDist(x, z, plan.spawn.x, plan.spawn.z, first.x, first.z) < 11.5) {
      return true;
    }
  }

  // Inter-block driving corridors
  for (let i = 0; i < plan.items.length - 1; i++) {
    const a = plan.items[i];
    const b = plan.items[i + 1];
    if (pointToSegmentDist(x, z, a.x, a.z, b.x, b.z) < 7.5) return true;
  }

  // Final corridor into finish arch
  if (plan.items.length > 0) {
    const last = plan.items[plan.items.length - 1];
    if (pointToSegmentDist(x, z, last.x, last.z, plan.finishGate.x, plan.finishGate.z) < 8.5) {
      return true;
    }
  }

  return false;
}
