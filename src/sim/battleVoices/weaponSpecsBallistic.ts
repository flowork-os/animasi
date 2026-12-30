import type { WeaponAudioKind, WeaponLayerSpec } from './types.ts';

export function getBallisticWeaponSpec(kind: WeaponAudioKind): WeaponLayerSpec | null {
  switch (kind) {
    case 'dual_mg':
    case 'biker_smg': {
      const smg = kind === 'biker_smg';
      return {
        subStartHz: smg ? 185 : 160, subEndHz: 42, subDur: 0.085, subGain: smg ? 0.56 : 0.64,
        crackType: 'bandpass', crackFreq: smg ? 2250 : 1850, crackEndFreq: 680, crackQ: 0.9, crackDur: 0.075, crackGain: smg ? 0.52 : 0.6,
        bodyWave: 'sawtooth', bodyStartHz: smg ? 320 : 250, bodyEndHz: 68, bodyDur: 0.09, bodyGain: 0.34,
        driveAmount: 38, echoMix: 0.14, tailDur: 0.12,
      };
    }
    case 'sniper_rail':
      return {
        subStartHz: 240, subEndHz: 28, subDur: 0.34, subGain: 0.88,
        crackType: 'highpass', crackFreq: 1600, crackEndFreq: 320, crackQ: 0.7, crackDur: 0.22, crackGain: 0.78,
        bodyWave: 'sawtooth', bodyStartHz: 1180, bodyEndHz: 54, bodyDur: 0.28, bodyGain: 0.46,
        driveAmount: 52, echoMix: 0.32, tailDur: 0.42,
      };
    case 'bazoka_blok':
      return {
        subStartHz: 175, subEndHz: 24, subDur: 0.54, subGain: 0.95,
        crackType: 'lowpass', crackFreq: 2100, crackEndFreq: 220, crackQ: 1.0, crackDur: 0.48, crackGain: 0.82,
        bodyWave: 'sawtooth', bodyStartHz: 210, bodyEndHz: 30, bodyDur: 0.48, bodyGain: 0.48,
        driveAmount: 48, echoMix: 0.34, tailDur: 0.58,
      };
    case 'naval_cannon':
    case 'boulder_cannon':
    case 'crate_mortar':
    case 'seismic_slam':
      return {
        subStartHz: 145, subEndHz: 24, subDur: 0.56, subGain: 0.96,
        crackType: 'bandpass', crackFreq: 1200, crackEndFreq: 190, crackQ: 0.8, crackDur: 0.36, crackGain: 0.76,
        bodyWave: 'triangle', bodyStartHz: 165, bodyEndHz: 28, bodyDur: 0.44, bodyGain: 0.5,
        driveAmount: 46, echoMix: 0.32, tailDur: 0.58,
      };
    case 'tank_cannon':
    case 'abrams_apfsds':
    case 'leopard_l55':
    case 't90_atgm':
    case 'merkava_he':
      return {
        subStartHz: 155, subEndHz: 22, subDur: 0.62, subGain: 0.98,
        crackType: 'bandpass', crackFreq: 980, crackEndFreq: 160, crackQ: 0.75, crackDur: 0.42, crackGain: 0.85,
        bodyWave: 'triangle', bodyStartHz: 150, bodyEndHz: 26, bodyDur: 0.48, bodyGain: 0.58,
        driveAmount: 50, echoMix: 0.36, tailDur: 0.64,
      };
    case 'monster_crush':
      return {
        subStartHz: 120, subEndHz: 24, subDur: 0.58, subGain: 0.94,
        crackType: 'lowpass', crackFreq: 680, crackEndFreq: 120, crackQ: 1.0, crackDur: 0.38, crackGain: 0.68,
        bodyWave: 'sine', bodyStartHz: 110, bodyEndHz: 28, bodyDur: 0.48, bodyGain: 0.52,
        driveAmount: 36, echoMix: 0.28, tailDur: 0.55,
      };
    case 'lava_breath':
      return {
        subStartHz: 135, subEndHz: 34, subDur: 0.44, subGain: 0.72,
        crackType: 'bandpass', crackFreq: 860, crackEndFreq: 240, crackQ: 1.2, crackDur: 0.46, crackGain: 0.76,
        bodyWave: 'sawtooth', bodyStartHz: 140, bodyEndHz: 36, bodyDur: 0.42, bodyGain: 0.4,
        driveAmount: 42, echoMix: 0.2, tailDur: 0.48,
      };
    default:
      return null;
  }
}
