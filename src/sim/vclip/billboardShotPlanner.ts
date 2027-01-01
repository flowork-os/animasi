/**
 * Fase 16 Billboard Shot & Gantry Placement Planner (Rules #6 & #7):
 * - Rule #6: Overhead gantry billboard spans the middle of the asphalt road,
 *   legs strictly outside asphalt, appearing randomly across segments.
 * - Rule #7: EXACTLY ONE (1x) cinematic billboard camera beat per video
 *   (zoom in / zoom out / orbit around gantry) — never 0x, never >= 2x!
 */

export type BillboardShotStyle = 'gantry_zoom_in' | 'gantry_zoom_out' | 'gantry_orbit';

export interface VideoBillboardPlan {
  /** Guaranteed single slot index receiving the exact-once (1x) hero billboard shot. */
  heroSlotIndex: number;
  /** Which cinematic camera move is used for that single 1x hero shot. */
  heroShotStyle: BillboardShotStyle;
  /** Segment indices where an overhead gantry billboard spawns along the road. */
  gantrySlotIndices: number[];
  /** Preferred world-local Z position of the gantry along the road in front of the hero. */
  gantryZ: number;
  /** Clear height (bottom of billboard panel above road surface, >= 3.4m). */
  clearanceM: number;
  /** Extra horizontal offset beyond roadHalfWidth where gantry legs plant into ground. */
  footingOutsetM: number;
}

const ALL_SHOT_STYLES: readonly BillboardShotStyle[] = [
  'gantry_zoom_in',
  'gantry_zoom_out',
  'gantry_orbit',
];

function hashB(seed: number, salt: number): number {
  let h = (seed ^ Math.imul(salt + 1, 0x9e3779b1) ^ 0x85ebca6b) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

/**
 * Builds the deterministic video-wide gantry billboard placement and exact-once
 * camera hero shot plan. Guarantees:
 * - `heroSlotIndex` is always inside `[0, totalSlots - 1]`
 * - `gantrySlotIndices` always contains `heroSlotIndex` (so the hero shot has a real target)
 * - Exact count of hero billboard shots per video is ALWAYS 1.
 */
export function buildVideoBillboardPlan(seed: number, totalSlots: number): VideoBillboardPlan {
  const s = seed >>> 0;
  const n = Math.max(1, Math.floor(totalSlots));

  // Favor mid-video slots when song has >= 3 slots so the sponsor shot feels cinematic, not rushed.
  let heroSlotIndex = 0;
  if (n >= 3) {
    const minIdx = 1;
    const maxIdx = n - 2;
    heroSlotIndex = minIdx + (hashB(s, 809) % (maxIdx - minIdx + 1));
  } else if (n === 2) {
    heroSlotIndex = hashB(s, 809) % 2;
  }

  const heroShotStyle = ALL_SHOT_STYLES[hashB(s, 811) % ALL_SHOT_STYLES.length];

  // Randomly place overhead gantries on ~45% of segments (sometimes present, sometimes not).
  const gantrySet = new Set<number>([heroSlotIndex]);
  for (let i = 0; i < n; i++) {
    if (i === heroSlotIndex) continue;
    if ((hashB(s, 821 + i * 13) % 100) < 42) {
      gantrySet.add(i);
    }
  }
  const gantrySlotIndices = Array.from(gantrySet).sort((a, b) => a - b);

  return {
    heroSlotIndex,
    heroShotStyle,
    gantrySlotIndices,
    gantryZ: -11.5,
    clearanceM: 3.65,
    footingOutsetM: 1.05,
  };
}

/** True iff this specific slot should show an overhead gantry billboard. */
export function shouldShowGantryInSlot(plan: VideoBillboardPlan, slotIndex: number): boolean {
  return plan.gantrySlotIndices.includes(slotIndex);
}

/**
 * Returns the active billboard hero shot style strictly for the single scheduled
 * slot (`count === 1` per video), or `null` on all other slots.
 */
export function getBillboardHeroShotForSlot(
  plan: VideoBillboardPlan,
  slotIndex: number,
): BillboardShotStyle | null {
  return slotIndex === plan.heroSlotIndex ? plan.heroShotStyle : null;
}

/**
 * Computes exact gantry footing X coordinates outside the asphalt width.
 */
export function computeGantryFootings(
  roadCenterX: number,
  roadHalfWidthM: number,
  footingOutsetM = 1.05,
): { leftLegX: number; rightLegX: number; spanWidthM: number } {
  const halfSpan = roadHalfWidthM + Math.max(0.65, footingOutsetM);
  return {
    leftLegX: roadCenterX - halfSpan,
    rightLegX: roadCenterX + halfSpan,
    spanWidthM: halfSpan * 2,
  };
}
