/**
 * Pure procedural kinematics solver for natural quadruped animal animation
 * (dog, cow, horse, sheep). Zero Three.js dependency for easy unit testing.
 *
 * Limb ordering contract: [FL, FR, BL, BR]
 * Diagonal trot pairs: (FL + BR) in phase, (FR + BL) opposite (+PI).
 */

export type AnimalSpecies = 'dog' | 'cow' | 'horse' | 'sheep';

export interface AnimalMotionInput {
  assetId: string;
  speed: number;
  clockSec: number;
  phaseSeed?: number;
}

export interface AnimalMotionOutput {
  legAngles: [number, number, number, number]; // FL, FR, BL, BR rotation.x
  bodyBobY: number;
  bodyPitch: number;
  bodyRoll: number;
  breathScaleY: number;
  headPitch: number;
  headYaw: number;
  tailYaw: number;
  tailPitch: number;
  earFlickL: number;
  earFlickR: number;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

export function resolveAnimalSpecies(assetId: string): AnimalSpecies {
  if (assetId === 'cow') return 'cow';
  if (assetId === 'horse') return 'horse';
  if (assetId === 'sheep') return 'sheep';
  return 'dog';
}

export function computeAnimalMotion(input: AnimalMotionInput): AnimalMotionOutput {
  const species = resolveAnimalSpecies(input.assetId);
  const t = Number.isFinite(input.clockSec) ? input.clockSec : 0;
  const seed = Number.isFinite(input.phaseSeed) ? input.phaseSeed! : 0;
  const absSpd = Math.abs(Number.isFinite(input.speed) ? input.speed : 0);

  // Smooth move blend from idle grazing -> walking -> lively trot/gallop
  const moveBlend = clamp(absSpd / 1.4, 0, 1);

  const cfg =
    species === 'horse'
      ? {
          idleBreathRate: 1.6,
          strideBaseFreq: 4.6,
          strideFreqPerSpd: 0.72,
          legAmpWalk: 0.42,
          legAmpRun: 0.74,
          bobAmp: 0.068,
          tailWagRate: 2.3,
          tailWagAmp: 0.24,
          tailBasePitch: 0.22,
          headBobAmp: 0.14,
          grazeAmp: 0.22,
        }
      : species === 'cow'
        ? {
            idleBreathRate: 1.15,
            strideBaseFreq: 2.9,
            strideFreqPerSpd: 0.48,
            legAmpWalk: 0.26,
            legAmpRun: 0.42,
            bobAmp: 0.032,
            tailWagRate: 1.65,
            tailWagAmp: 0.34,
            tailBasePitch: 0.16,
            headBobAmp: 0.07,
            grazeAmp: 0.38,
          }
        : species === 'sheep'
          ? {
              idleBreathRate: 1.85,
              strideBaseFreq: 4.0,
              strideFreqPerSpd: 0.65,
              legAmpWalk: 0.3,
              legAmpRun: 0.48,
              bobAmp: 0.044,
              tailWagRate: 3.6,
              tailWagAmp: 0.22,
              tailBasePitch: 0.12,
              headBobAmp: 0.09,
              grazeAmp: 0.42,
            }
          : {
              // dog: lively wag & eager bounce
              idleBreathRate: 2.4,
              strideBaseFreq: 6.2,
              strideFreqPerSpd: 0.9,
              legAmpWalk: 0.46,
              legAmpRun: 0.78,
              bobAmp: 0.056,
              tailWagRate: 7.4,
              tailWagAmp: 0.56,
              tailBasePitch: -0.45,
              headBobAmp: 0.1,
              grazeAmp: 0.12,
            };

  const strideFreq = cfg.strideBaseFreq + Math.min(8, absSpd * cfg.strideFreqPerSpd);
  const phi = t * strideFreq + seed * 1.7;
  const runFactor = clamp((absSpd - 2.5) / 5.0, 0, 1);
  const legAmp = (cfg.legAmpWalk + (cfg.legAmpRun - cfg.legAmpWalk) * runFactor) * moveBlend;

  // Idle subtle standing weight shift
  const idleMicro = Math.sin(t * 0.9 + seed) * 0.03 * (1 - moveBlend);

  // Quadruped diagonal gait: FL & BR move together, FR & BL opposite
  const swingA = Math.sin(phi) * legAmp;
  const swingB = -swingA;
  const legAngles: [number, number, number, number] = [
    swingA + idleMicro, // FL
    swingB - idleMicro, // FR
    swingB + idleMicro, // BL
    swingA - idleMicro, // BR
  ];

  // Double-frequency vertical bob while trotting + gentle breathing when idle
  const breath = Math.sin(t * cfg.idleBreathRate + seed * 0.8);
  const bodyBobY = Math.abs(Math.sin(phi)) * cfg.bobAmp * moveBlend + breath * 0.008 * (1 - moveBlend);
  const bodyPitch =
    (species === 'horse' ? Math.cos(phi * 2) * 0.035 : Math.cos(phi * 2) * 0.018) * moveBlend;
  const bodyRoll = Math.sin(phi) * (species === 'cow' ? 0.032 : 0.022) * moveBlend;
  const breathScaleY = 1 + breath * 0.022;

  // Grazing dip when idle (cow/sheep/horse dip heads calmly to sniff grass), proud bob when moving
  const grazeWave = Math.max(0, Math.sin(t * 0.48 + seed * 2.1)) ** 2;
  const headPitch =
    -grazeWave * cfg.grazeAmp * (1 - moveBlend) +
    Math.sin(phi + 0.4) * cfg.headBobAmp * moveBlend +
    breath * 0.025;
  const headYaw = Math.sin(t * 0.72 + seed * 1.3) * (species === 'dog' ? 0.24 : 0.14) * (1 - moveBlend * 0.65);

  // Expressive tail wag (dogs wag fast & high; cows swish smoothly!)
  const tailRateBoost = 1 + moveBlend * 0.45;
  const tailYaw =
    Math.sin(t * cfg.tailWagRate * tailRateBoost + seed) * cfg.tailWagAmp +
    Math.sin(t * cfg.tailWagRate * 0.47 + seed * 2) * (cfg.tailWagAmp * 0.22);
  const tailPitch = cfg.tailBasePitch + Math.cos(phi) * 0.08 * moveBlend;

  // Occasional crisp ear twitch
  const twitchPulse = Math.max(0, Math.sin(t * 1.45 + seed * 3.1) - 0.92) / 0.08;
  const earFlickL = twitchPulse * 0.22 + (species === 'horse' ? -moveBlend * 0.08 : 0);
  const earFlickR = -twitchPulse * 0.16 + (species === 'horse' ? -moveBlend * 0.08 : 0);

  return {
    legAngles,
    bodyBobY,
    bodyPitch,
    bodyRoll,
    breathScaleY,
    headPitch,
    headYaw,
    tailYaw,
    tailPitch,
    earFlickL,
    earFlickR,
  };
}
