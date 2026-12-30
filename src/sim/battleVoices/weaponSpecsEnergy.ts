import type { WeaponAudioKind, WeaponLayerSpec } from './types.ts';

export function getEnergyAndSupportWeaponSpec(kind: WeaponAudioKind): WeaponLayerSpec {
  switch (kind) {
    case 'twin_plasma':
    case 'citizen_blaster':
    case 'star_nova_blaster':
    case 'lantern_ember':
    case 'aurora_lance':
    case 'kitsune_orb':
    case 'svj_plasma':
    case 'amg_mortar':
    case 'raptor_baja_rocket':
    case 'energy_bolt':
      return {
        subStartHz: 220, subEndHz: 48, subDur: 0.16, subGain: 0.54,
        crackType: 'bandpass', crackFreq: 3200, crackEndFreq: 820, crackQ: 1.4, crackDur: 0.12, crackGain: 0.38,
        bodyWave: 'sawtooth', bodyStartHz: 940, bodyEndHz: 140, bodyDur: 0.17, bodyGain: 0.38,
        driveAmount: 30, echoMix: 0.2, tailDur: 0.2,
      };
    case 'laser_beam':
      return {
        subStartHz: 280, subEndHz: 62, subDur: 0.22, subGain: 0.5,
        crackType: 'highpass', crackFreq: 2600, crackEndFreq: 950, crackQ: 1.2, crackDur: 0.18, crackGain: 0.36,
        bodyWave: 'square', bodyStartHz: 1420, bodyEndHz: 240, bodyDur: 0.26, bodyGain: 0.34,
        driveAmount: 28, echoMix: 0.22, tailDur: 0.28,
      };
    case 'katana_slash':
      return {
        subStartHz: 210, subEndHz: 52, subDur: 0.14, subGain: 0.56,
        crackType: 'highpass', crackFreq: 3800, crackEndFreq: 980, crackQ: 1.9, crackDur: 0.19, crackGain: 0.72,
        bodyWave: 'triangle', bodyStartHz: 1760, bodyMidHz: 620, bodyEndHz: 185, bodyDur: 0.18, bodyGain: 0.42,
        driveAmount: 26, echoMix: 0.26, tailDur: 0.24,
      };
    case 'emp_burst':
      return {
        subStartHz: 190, subEndHz: 26, subDur: 0.52, subGain: 0.88,
        crackType: 'bandpass', crackFreq: 2400, crackEndFreq: 220, crackQ: 1.8, crackDur: 0.38, crackGain: 0.56,
        bodyWave: 'sine', bodyStartHz: 640, bodyEndHz: 46, bodyDur: 0.48, bodyGain: 0.46,
        driveAmount: 24, echoMix: 0.3, tailDur: 0.54,
      };
    case 'sonic_pulse':
      return {
        subStartHz: 160, subEndHz: 26, subDur: 0.6, subGain: 0.92,
        crackType: 'bandpass', crackFreq: 1400, crackEndFreq: 180, crackQ: 2.0, crackDur: 0.42, crackGain: 0.52,
        bodyWave: 'triangle', bodyStartHz: 320, bodyEndHz: 40, bodyDur: 0.56, bodyGain: 0.5,
        driveAmount: 30, echoMix: 0.34, tailDur: 0.64,
      };
    case 'heal_wave':
      return {
        subStartHz: 180, subEndHz: 90, subDur: 0.24, subGain: 0.32,
        crackType: 'highpass', crackFreq: 2800, crackEndFreq: 4200, crackQ: 1.0, crackDur: 0.22, crackGain: 0.2,
        bodyWave: 'triangle', bodyStartHz: 440, bodyMidHz: 660, bodyEndHz: 987, bodyDur: 0.38, bodyGain: 0.42,
        driveAmount: 0, echoMix: 0.28, tailDur: 0.42,
      };
    case 'heat_missile':
    case 'air_rocket':
      return {
        subStartHz: 155, subEndHz: 34, subDur: 0.38, subGain: 0.72,
        crackType: 'bandpass', crackFreq: 1650, crackEndFreq: 420, crackQ: 0.85, crackDur: 0.42, crackGain: 0.7,
        bodyWave: 'sawtooth', bodyStartHz: 150, bodyMidHz: 480, bodyEndHz: 85, bodyDur: 0.4, bodyGain: 0.36,
        driveAmount: 36, echoMix: 0.26, tailDur: 0.46,
      };
    default:
      return {
        subStartHz: 195, subEndHz: 34, subDur: 0.36, subGain: 0.8,
        crackType: 'bandpass', crackFreq: 1600, crackEndFreq: 380, crackQ: 1.0, crackDur: 0.24, crackGain: 0.62,
        bodyWave: 'sawtooth', bodyStartHz: kind === 'harpoon_rail' ? 560 : 210, bodyEndHz: 42, bodyDur: 0.32, bodyGain: 0.42,
        driveAmount: 38, echoMix: 0.24, tailDur: 0.38,
      };
  }
}
