export function computeBalloonMotion(clockSec: number, idx = 0): {
  yOffset: number; swayX: number; swayZ: number; rotY: number; yaw: number;
  bobY: number; tiltX: number; tiltZ: number; burnerScaleY: number; burnerIntensity: number;
} {
  const yOffset = Math.sin(clockSec * 0.75 + idx * 1.1) * 1.35;
  const swayX = Math.sin(clockSec * 0.42 + idx * 0.9) * 0.04;
  const swayZ = Math.cos(clockSec * 0.37 + idx * 1.3) * 0.04;
  const rotY = clockSec * 0.12 + idx;
  const flicker = 0.85 + Math.sin(clockSec * 12 + idx * 1.7) * 0.25;
  return {
    yOffset, swayX, swayZ, bobY: yOffset, tiltX: swayX, tiltZ: swayZ,
    rotY, yaw: rotY, burnerScaleY: Math.max(0.5, flicker), burnerIntensity: 1.2 + flicker * 1.1,
  };
}

export function computeBarrelWarnPulse(clockSec: number, idx = 0): number {
  return 0.55 + Math.sin(clockSec * 5.2 + idx * 0.8) * 0.45;
}

export function computeBarrierBeacon(clockSec: number, idx = 0): { leftIntensity: number; rightIntensity: number } {
  const s = Math.sin(clockSec * 4.5 + idx * 1.2);
  return {
    leftIntensity: s > 0 ? 1.6 : 0.15,
    rightIntensity: s <= 0 ? 1.6 : 0.15,
  };
}

export function computeCandleFlame(clockSec: number, idx = 0, seed = 0): { scaleY: number; scaleXZ: number; rotZ: number; tiltZ: number; intensity: number } {
  const f = Math.sin(clockSec * 14 + idx * 2.1 + seed) * 0.12 + Math.cos(clockSec * 23 + idx) * 0.06;
  const tilt = Math.sin(clockSec * 9 + idx + seed * 0.3) * 0.09;
  return {
    scaleY: 1 + f,
    scaleXZ: 1 - f * 0.4,
    rotZ: tilt,
    tiltZ: tilt,
    intensity: 1.5 + f * 2.2,
  };
}

export function computeLampHalo(
  emissiveIntensity: number,
  clockSec = 0,
  idx = 0,
): { haloOpacity: number; haloScale: number } {
  const active = emissiveIntensity > 0.2;
  if (!active) return { haloOpacity: 0, haloScale: 1 };
  const pulse = 0.82 + Math.sin(clockSec * 3.1 + idx * 1.7) * 0.08;
  return {
    haloOpacity: Math.min(0.85, emissiveIntensity * 0.28 * pulse),
    haloScale: 1.0 + Math.sin(clockSec * 2.5 + idx) * 0.06,
  };
}

export function computeRingGateMotion(clockSec: number, idx = 0): {
  rotZ: number;
  spinZ: number;
  pulseScale: number;
  ledIntensities: number[];
} {
  const spinZ = clockSec * 0.65 + idx * 0.5;
  const ledIntensities: number[] = [];
  for (let i = 0; i < 12; i++) {
    const wave = Math.sin(clockSec * 5.0 - i * 0.65 + idx);
    ledIntensities.push(0.4 + Math.max(0, wave) * 1.8);
  }
  return {
    rotZ: spinZ,
    spinZ,
    pulseScale: 1 + Math.sin(clockSec * 2.8 + idx) * 0.04,
    ledIntensities,
  };
}

export function computeTreeSway(
  clockOrOpts: number | { assetId?: string; clockSec: number; phaseSeed?: number; windStrength?: number },
  idx = 0,
  windStrength = 1,
): { rotX: number; rotZ: number; canopyPitch: number; canopyYaw: number; canopyRoll: number; tierPitch: number; tierRoll: number } {
  const isObj = typeof clockOrOpts === 'object' && clockOrOpts !== null;
  const clockSec: number = isObj ? clockOrOpts.clockSec : Number(clockOrOpts) || 0;
  const seed: number = isObj ? (clockOrOpts.phaseSeed ?? 0) : Number(idx) || 0;
  const w = Math.max(0, isObj ? (clockOrOpts.windStrength ?? 1) : windStrength);
  const rotX = Math.sin(clockSec * 0.85 + seed * 0.67) * 0.022 * w;
  const rotZ = Math.cos(clockSec * 0.72 + seed * 0.91) * 0.028 * w;
  const canopyYaw = Math.sin(clockSec * 0.45 + seed * 1.1) * 0.015 * w;
  return { rotX, rotZ, canopyPitch: rotX, canopyYaw, canopyRoll: rotZ, tierPitch: rotX * 1.35, tierRoll: rotZ * 1.35 };
}
