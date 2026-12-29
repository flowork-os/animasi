/**
 * Pure ambient motion solvers for trees, street lamps, safety beacons, and explosive barrels.
 * Zero Three.js dependency so all math can be unit-tested deterministically.
 */

export interface TreeSwayInput {
  assetId: 'oak_tree' | 'pine_tree' | string;
  clockSec: number;
  phaseSeed: number;
  windStrength?: number;
}

export interface TreeSwayPose {
  /** Base canopy pitch (X-axis tilt in radians) */
  canopyPitch: number;
  /** Base canopy roll (Z-axis sway in radians) */
  canopyRoll: number;
  /** Subtle twist (Y-axis rotation in radians) */
  canopyYaw: number;
  /** Progressive sway pitch/roll per vertical tier for pine trees (length 4) */
  tierPitch: [number, number, number, number];
  tierRoll: [number, number, number, number];
}

export function computeTreeSway(input: TreeSwayInput): TreeSwayPose {
  const { assetId, clockSec, phaseSeed } = input;
  const wind = Math.max(0, Math.min(2.5, input.windStrength ?? 1.0));
  const t = clockSec;
  const p = phaseSeed * Math.PI * 2;

  // Dual-frequency organic wind: slow gust envelope + higher leaf tremor
  const gust = 0.65 + 0.35 * Math.sin(t * 0.42 + p * 0.7);

  if (assetId === 'pine_tree') {
    const baseAmp = 0.024 * wind * gust;
    const tierPitch: [number, number, number, number] = [0, 0, 0, 0];
    const tierRoll: [number, number, number, number] = [0, 0, 0, 0];
    // Higher bough tiers bend progressively more with a slight phase lag (whip effect)
    const multipliers = [0.45, 0.8, 1.25, 1.85];
    for (let i = 0; i < 4; i++) {
      const lag = i * 0.38;
      tierPitch[i] =
        (Math.sin(t * 1.15 + p - lag) * 0.65 + Math.sin(t * 2.55 + p * 1.3 - lag) * 0.35) *
        baseAmp *
        multipliers[i];
      tierRoll[i] =
        (Math.cos(t * 0.92 + p * 1.1 - lag) * 0.7 + Math.sin(t * 2.1 + p - lag) * 0.3) *
        baseAmp *
        multipliers[i];
    }
    return {
      canopyPitch: tierPitch[0],
      canopyRoll: tierRoll[0],
      canopyYaw: Math.sin(t * 0.5 + p) * 0.012 * wind,
      tierPitch,
      tierRoll,
    };
  }

  // Broad-leafed oak tree: slower, heavier crown breathing
  const oakAmp = 0.032 * wind * gust;
  const canopyPitch =
    (Math.sin(t * 0.88 + p) * 0.7 + Math.sin(t * 2.05 + p * 1.7) * 0.3) * oakAmp;
  const canopyRoll =
    (Math.cos(t * 0.73 + p * 0.9) * 0.72 + Math.sin(t * 1.82 + p * 1.4) * 0.28) * oakAmp;
  const canopyYaw = Math.sin(t * 0.45 + p * 1.2) * 0.018 * wind;

  return {
    canopyPitch,
    canopyRoll,
    canopyYaw,
    tierPitch: [canopyPitch, canopyPitch * 1.1, canopyPitch * 1.2, canopyPitch * 1.3],
    tierRoll: [canopyRoll, canopyRoll * 1.1, canopyRoll * 1.2, canopyRoll * 1.3],
  };
}

export interface LampHaloState {
  haloOpacity: number;
  haloScale: number;
  bulbFlicker: number;
}

/**
 * Computes soft street-lamp halo visibility and subtle electrical warm pulse
 * driven by the bulb's current emissiveIntensity (from static timeOfDay or autoDayNight).
 */
export function computeLampHalo(
  bulbEmissiveIntensity: number,
  clockSec: number,
  phaseSeed: number,
): LampHaloState {
  const glow = Math.max(0, Math.min(1, (bulbEmissiveIntensity - 0.5) / 2.0));
  const p = phaseSeed * Math.PI * 2;
  const breath = 1 + Math.sin(clockSec * 1.7 + p) * 0.035 + Math.sin(clockSec * 5.3 + p) * 0.01;
  return {
    haloOpacity: glow * 0.17 * breath,
    haloScale: 0.92 + glow * 0.18 + (breath - 1) * 0.5,
    bulbFlicker: breath,
  };
}

export interface BarrierBeaconState {
  leftIntensity: number;
  rightIntensity: number;
}

/** Alternating amber solar warning beacon pulse on highway Jersey barriers */
export function computeBarrierBeacon(clockSec: number, phaseSeed: number): BarrierBeaconState {
  const p = phaseSeed * Math.PI * 2;
  const waveL = Math.sin(clockSec * 4.2 + p);
  const waveR = Math.sin(clockSec * 4.2 + p + Math.PI);
  return {
    leftIntensity: waveL > 0.25 ? 2.2 : 0.22,
    rightIntensity: waveR > 0.25 ? 2.2 : 0.22,
  };
}

/** Subtle crimson hazard cap pulse on explosive drums */
export function computeBarrelWarnPulse(clockSec: number, phaseSeed: number): number {
  const p = phaseSeed * Math.PI * 2;
  const pulse = 0.5 + 0.5 * Math.sin(clockSec * 6.0 + p);
  return 0.75 + pulse * 1.85;
}

export interface BalloonMotionPose {
  bobY: number;
  tiltX: number;
  tiltZ: number;
  yaw: number;
  burnerScaleY: number;
  burnerIntensity: number;
}

/** Gentle thermal buoyancy bob, breeze sway, slow spin, and periodic propane burner puff */
export function computeBalloonMotion(clockSec: number, phaseSeed: number): BalloonMotionPose {
  const p = phaseSeed * Math.PI * 2;
  const bobY = Math.sin(clockSec * 0.58 + p) * 1.05 + Math.sin(clockSec * 1.15 + p * 0.7) * 0.22;
  const tiltX = Math.sin(clockSec * 0.45 + p) * 0.045;
  const tiltZ = Math.cos(clockSec * 0.52 + p * 1.3) * 0.055;
  const yaw = Math.sin(clockSec * 0.21 + p) * 0.18;
  // Burner bursts briefly every ~7s
  const cycle = ((clockSec + phaseSeed * 7.0) % 7.0 + 7.0) % 7.0;
  const burnerActive = cycle < 1.3 ? Math.sin((cycle / 1.3) * Math.PI) : 0;
  return {
    bobY,
    tiltX,
    tiltZ,
    yaw,
    burnerScaleY: 0.45 + burnerActive * 1.35,
    burnerIntensity: 0.55 + burnerActive * 2.1,
  };
}

/** Chasing halo pulse and slow inner trim spin for aerial ring gates */
export function computeRingGateMotion(clockSec: number, phaseSeed: number): {
  spinZ: number;
  ledIntensities: number[];
} {
  const p = phaseSeed * Math.PI * 2;
  const ledCount = 12;
  const ledIntensities: number[] = [];
  for (let i = 0; i < ledCount; i++) {
    const wave = Math.sin(clockSec * 5.0 + p - (i / ledCount) * Math.PI * 2);
    ledIntensities.push(0.45 + Math.max(0, wave) * 1.9);
  }
  return {
    spinZ: clockSec * 0.55 + p,
    ledIntensities,
  };
}

/** Flickering warm birthday candle flame sway and scale */
export function computeCandleFlame(clockSec: number, idx: number, phaseSeed: number): {
  scaleY: number;
  tiltZ: number;
  intensity: number;
} {
  const p = phaseSeed * Math.PI * 2 + idx * 1.73;
  const flicker = Math.sin(clockSec * 11.2 + p) * 0.5 + Math.cos(clockSec * 17.6 + p * 1.3) * 0.5;
  return {
    scaleY: 0.92 + flicker * 0.18,
    tiltZ: Math.sin(clockSec * 6.4 + p) * 0.11,
    intensity: 1.35 + flicker * 0.55,
  };
}

