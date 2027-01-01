export type VClipAngleClass =
  | 'ultra_wide_vista'
  | 'elevated_aerial'
  | 'low_hero_wormeye'
  | 'side_long_lens'
  | 'medium_story'
  | 'closeup_emotion'
  | 'foreground_frame';

export interface VClipAngleClassSpec {
  id: VClipAngleClass;
  label: string;
  distMul: number;
  baseFov: number;
  heightOffsetM: number;
  ruleOfThirdsX: number;
  elevationDeg: number;
  scenicDistM: number;
}

export interface VClipAngleProfile {
  angleClass: VClipAngleClass;
  spec: VClipAngleClassSpec;
  azimuthDeg: number;
  azimuthRad: number;
  sideSign: 1 | -1;
  scenicDistM: number;
  fov: number;
}

export const VCLIP_ANGLE_CLASS_SPECS: Readonly<Record<VClipAngleClass, VClipAngleClassSpec>> = {
  ultra_wide_vista: { id: 'ultra_wide_vista', label: 'Wide Vista', distMul: 1.38, baseFov: 54, heightOffsetM: 0.25, ruleOfThirdsX: 0.22, elevationDeg: 6, scenicDistM: 36 },
  elevated_aerial: { id: 'elevated_aerial', label: 'Aerial Drone', distMul: 1.34, baseFov: 48, heightOffsetM: 1.25, ruleOfThirdsX: 0.0, elevationDeg: 20, scenicDistM: 22 },
  low_hero_wormeye: { id: 'low_hero_wormeye', label: 'Low Hero', distMul: 0.92, baseFov: 52, heightOffsetM: -0.68, ruleOfThirdsX: -0.18, elevationDeg: -10, scenicDistM: 12 },
  side_long_lens: { id: 'side_long_lens', label: 'Side Long-Lens', distMul: 1.22, baseFov: 28, heightOffsetM: -0.12, ruleOfThirdsX: 0.28, elevationDeg: 2, scenicDistM: 22 },
  medium_story: { id: 'medium_story', label: 'Medium Story', distMul: 1.0, baseFov: 42, heightOffsetM: -0.08, ruleOfThirdsX: -0.15, elevationDeg: 3, scenicDistM: 12 },
  closeup_emotion: { id: 'closeup_emotion', label: 'Close-Up', distMul: 0.62, baseFov: 34, heightOffsetM: 0.05, ruleOfThirdsX: 0.12, elevationDeg: 2, scenicDistM: 6 },
  foreground_frame: { id: 'foreground_frame', label: 'FG Frame', distMul: 1.15, baseFov: 44, heightOffsetM: 0.12, ruleOfThirdsX: -0.26, elevationDeg: 5, scenicDistM: 12 },
};

export const VCLIP_ANGLE_CLASSES: readonly VClipAngleClass[] = Object.keys(VCLIP_ANGLE_CLASS_SPECS) as VClipAngleClass[];
export const VCLIP_SCENIC_DISTANCES_M: readonly number[] = [6, 12, 22, 36];

function hashAngle(seed: number, slot: number, salt: number): number {
  let h = (seed ^ Math.imul(slot + 1, 0x9e3779b1) ^ Math.imul(salt + 1, 0x85ebca6b)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x7feb352d) >>> 0;
  h ^= h >>> 15;
  h = Math.imul(h, 0x846ca68b) >>> 0;
  h ^= h >>> 16;
  return h >>> 0;
}

export function angularDiffDeg(a: number, b: number): number {
  const d = Math.abs((((a - b) % 360) + 540) % 360 - 180);
  return d;
}

/**
 * Picks an anti-radius angle profile for a cut slot:
 * - Never repeats the previous slot's framing class
 * - Guarantees continuous azimuth delta >= 35° from previous slot
 * - Alternates side sign & selects multi-distance scenic framing (6/12/22/36m)
 */
export function resolveAngleProfileForSlot(
  seed: number,
  slotIndex: number,
  overrideClass?: VClipAngleClass,
): VClipAngleProfile {
  const pickClass = (sIdx: number): VClipAngleClass => {
    if (sIdx === slotIndex && overrideClass) return overrideClass;
    const n = VCLIP_ANGLE_CLASSES.length;
    const cycle = Math.floor(Math.max(0, sIdx) / n);
    const pos = Math.max(0, sIdx) % n;
    const deck = [...VCLIP_ANGLE_CLASSES];
    let st = hashAngle(seed, cycle, 401);
    for (let i = n - 1; i > 0; i--) {
      st = Math.imul(st ^ (st >>> 13), 0x5bd1e995) >>> 0;
      st = (st + 0x9e3779b1) >>> 0;
      const j = st % (i + 1);
      const tmp = deck[i]; deck[i] = deck[j]; deck[j] = tmp;
    }
    if (cycle > 0 && pos === 0 && deck[0] === VCLIP_ANGLE_CLASSES[0]) return deck[1];
    return deck[pos];
  };

  let angleClass = pickClass(slotIndex);
  if (slotIndex > 0 && !overrideClass) {
    const prevClass = pickClass(slotIndex - 1);
    if (angleClass === prevClass) {
      const alt = VCLIP_ANGLE_CLASSES.filter((c) => c !== prevClass);
      angleClass = alt[hashAngle(seed, slotIndex, 409) % alt.length];
    }
  }

  let azimuthDeg = hashAngle(seed, 0, 419) % 360;
  for (let s = 1; s <= slotIndex; s++) {
    let cand = hashAngle(seed, s, 419) % 360;
    if (angularDiffDeg(cand, azimuthDeg) < 35) {
      cand = (azimuthDeg + 45 + (hashAngle(seed, s, 421) % 190)) % 360;
    }
    azimuthDeg = cand;
  }

  const spec = VCLIP_ANGLE_CLASS_SPECS[angleClass];
  const sideSign: 1 | -1 = (hashAngle(seed, slotIndex, 431) & 1) === 0 ? 1 : -1;
  const scenicDistM = VCLIP_SCENIC_DISTANCES_M[hashAngle(seed, slotIndex, 433) % VCLIP_SCENIC_DISTANCES_M.length];
  const fovJitter = ((hashAngle(seed, slotIndex, 439) % 7) - 3);

  return {
    angleClass,
    spec,
    azimuthDeg,
    azimuthRad: (azimuthDeg * Math.PI) / 180,
    sideSign,
    scenicDistM,
    fov: Math.max(24, Math.min(64, spec.baseFov + fovJitter)),
  };
}
