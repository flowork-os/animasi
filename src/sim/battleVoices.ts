export type VocalReactionKind = 'scream' | 'yelp' | 'groan' | 'rage' | 'cheer' | 'animal';

export type WeaponAudioKind =
  | 'boulder_cannon'
  | 'crate_mortar'
  | 'sonic_pulse'
  | 'harpoon_rail'
  | 'twin_plasma'
  | 'water_cannon'
  | 'emp_burst'
  | 'heal_wave'
  | 'hay_launcher'
  | 'seismic_slam'
  | 'dual_mg'
  | 'heat_missile'
  | 'air_rocket'
  | 'laser_beam'
  | 'naval_cannon'
  | 'bazoka_blok'
  | 'lava_breath'
  | 'biker_smg'
  | 'sniper_rail'
  | 'katana_slash'
  | 'citizen_blaster'
  | 'star_nova_blaster'
  | 'tank_cannon'
  | 'monster_crush'
  | 'lantern_ember'
  | 'aurora_lance'
  | 'kitsune_orb'
  | 'svj_plasma'
  | 'amg_mortar'
  | 'raptor_baja_rocket'
  | 'abrams_apfsds'
  | 'leopard_l55'
  | 't90_atgm'
  | 'merkava_he'
  | 'energy_bolt';

export interface FormantBand {
  startHz: number;
  midHz: number;
  endHz: number;
  q: number;
  gain: number;
}

export interface VocalSynthesisPreset {
  kind: VocalReactionKind;
  durationSec: number;
  cooldownSec: number;
  /** Pitch trajectory (Hz) at start → peak/mid → end */
  f0Start: number;
  f0Mid: number;
  f0End: number;
  f0MidAt: number;
  /** Vibrato modulation for realistic vocal panic / emotion */
  vibratoHz: number;
  vibratoDepthHz: number;
  /** Vocal fry / sub-harmonic chest grit (0..1) */
  subMix: number;
  /** Aspiration / breathy scream noise (0..1) */
  breathMix: number;
  breathCenterHz: number;
  /** Waveshaper saturation amount (0..100) for raw dramatic power */
  driveAmount: number;
  /** Output level before master/sfx volume scaling */
  outputGain: number;
  /** Short slapback room echo mix (0..1) */
  echoMix: number;
  /** Two or three vocal-tract formant bandpass filters */
  formants: [FormantBand, FormantBand, FormantBand];
}

export interface WeaponLayerSpec {
  subStartHz: number;
  subEndHz: number;
  subDur: number;
  subGain: number;
  crackType: BiquadFilterType;
  crackFreq: number;
  crackEndFreq: number;
  crackQ: number;
  crackDur: number;
  crackGain: number;
  bodyWave: OscillatorType;
  bodyStartHz: number;
  bodyMidHz?: number;
  bodyEndHz: number;
  bodyDur: number;
  bodyGain: number;
  driveAmount: number;
  echoMix: number;
  tailDur: number;
}

export interface DuckFactorResult {
  sfx: number;
  engine: number;
  chime: number;
}

export const VOCAL_FORMANT_PRESETS: Record<VocalReactionKind, VocalSynthesisPreset> = {
  scream: {
    kind: 'scream',
    durationSec: 0.72,
    cooldownSec: 0.42,
    f0Start: 360,
    f0Mid: 790,
    f0End: 240,
    f0MidAt: 0.14,
    vibratoHz: 21,
    vibratoDepthHz: 34,
    subMix: 0.28,
    breathMix: 0.46,
    breathCenterHz: 2200,
    driveAmount: 36,
    outputGain: 0.62,
    echoMix: 0.26,
    formants: [
      { startHz: 760, midHz: 940, endHz: 620, q: 4.5, gain: 1.0 },
      { startHz: 1320, midHz: 1620, endHz: 1080, q: 5.5, gain: 0.82 },
      { startHz: 2650, midHz: 2950, endHz: 2300, q: 6.0, gain: 0.45 },
    ],
  },
  yelp: {
    kind: 'yelp',
    durationSec: 0.34,
    cooldownSec: 0.26,
    f0Start: 290,
    f0Mid: 860,
    f0End: 410,
    f0MidAt: 0.24,
    vibratoHz: 26,
    vibratoDepthHz: 22,
    subMix: 0.18,
    breathMix: 0.34,
    breathCenterHz: 2500,
    driveAmount: 24,
    outputGain: 0.56,
    echoMix: 0.16,
    formants: [
      { startHz: 520, midHz: 880, endHz: 660, q: 4.8, gain: 0.95 },
      { startHz: 1050, midHz: 1750, endHz: 1320, q: 5.6, gain: 0.78 },
      { startHz: 2450, midHz: 3100, endHz: 2550, q: 6.0, gain: 0.4 },
    ],
  },
  groan: {
    kind: 'groan',
    durationSec: 0.68,
    cooldownSec: 0.48,
    f0Start: 168,
    f0Mid: 142,
    f0End: 78,
    f0MidAt: 0.28,
    vibratoHz: 9,
    vibratoDepthHz: 8,
    subMix: 0.52,
    breathMix: 0.38,
    breathCenterHz: 880,
    driveAmount: 32,
    outputGain: 0.64,
    echoMix: 0.18,
    formants: [
      { startHz: 460, midHz: 380, endHz: 270, q: 4.2, gain: 1.0 },
      { startHz: 920, midHz: 780, endHz: 580, q: 5.0, gain: 0.72 },
      { startHz: 2150, midHz: 1900, endHz: 1650, q: 5.5, gain: 0.28 },
    ],
  },
  rage: {
    kind: 'rage',
    durationSec: 0.56,
    cooldownSec: 0.45,
    f0Start: 135,
    f0Mid: 245,
    f0End: 96,
    f0MidAt: 0.18,
    vibratoHz: 32,
    vibratoDepthHz: 24,
    subMix: 0.62,
    breathMix: 0.52,
    breathCenterHz: 1450,
    driveAmount: 58,
    outputGain: 0.68,
    echoMix: 0.28,
    formants: [
      { startHz: 650, midHz: 820, endHz: 480, q: 3.8, gain: 1.0 },
      { startHz: 1180, midHz: 1460, endHz: 960, q: 4.6, gain: 0.88 },
      { startHz: 2350, midHz: 2700, endHz: 2050, q: 5.2, gain: 0.52 },
    ],
  },
  cheer: {
    kind: 'cheer',
    durationSec: 0.58,
    cooldownSec: 0.42,
    f0Start: 280,
    f0Mid: 620,
    f0End: 495,
    f0MidAt: 0.36,
    vibratoHz: 13,
    vibratoDepthHz: 18,
    subMix: 0.18,
    breathMix: 0.24,
    breathCenterHz: 2800,
    driveAmount: 14,
    outputGain: 0.58,
    echoMix: 0.24,
    formants: [
      { startHz: 420, midHz: 780, endHz: 540, q: 4.4, gain: 0.95 },
      { startHz: 900, midHz: 1750, endHz: 2050, q: 5.4, gain: 0.82 },
      { startHz: 2550, midHz: 3000, endHz: 3250, q: 6.0, gain: 0.42 },
    ],
  },
  animal: {
    kind: 'animal',
    durationSec: 0.42,
    cooldownSec: 0.3,
    f0Start: 540,
    f0Mid: 1080,
    f0End: 380,
    f0MidAt: 0.22,
    vibratoHz: 29,
    vibratoDepthHz: 48,
    subMix: 0.15,
    breathMix: 0.28,
    breathCenterHz: 2900,
    driveAmount: 22,
    outputGain: 0.52,
    echoMix: 0.18,
    formants: [
      { startHz: 850, midHz: 1220, endHz: 760, q: 5.2, gain: 0.95 },
      { startHz: 1650, midHz: 2150, endHz: 1420, q: 5.8, gain: 0.78 },
      { startHz: 3100, midHz: 3500, endHz: 2700, q: 6.0, gain: 0.35 },
    ],
  },
};

export interface VocalVariant extends VocalSynthesisPreset {
  pitchScale: number;
  formantScale: number;
  variantLabel: string;
}

const VARIANT_PROFILES: ReadonlyArray<{ label: string; pitch: number; formant: number }> = [
  { label: 'deep', pitch: 0.78, formant: 0.88 },
  { label: 'mid', pitch: 1.0, formant: 1.0 },
  { label: 'frantic', pitch: 1.24, formant: 1.12 },
  { label: 'brute', pitch: 0.66, formant: 0.8 },
];

/**
 * Deterministically picks a pitch & vocal-tract variant so battle reactions
 * sound like a diverse cast of characters without any TTS dependency.
 */
export function pickVocalVariant(kind: VocalReactionKind, seed: number): VocalVariant {
  const base = VOCAL_FORMANT_PRESETS[kind];
  const idx = Math.abs(Math.floor(seed)) % VARIANT_PROFILES.length;
  const prof = VARIANT_PROFILES[idx];
  return {
    ...base,
    f0Start: base.f0Start * prof.pitch,
    f0Mid: base.f0Mid * prof.pitch,
    f0End: base.f0End * prof.pitch,
    vibratoDepthHz: base.vibratoDepthHz * Math.min(1.25, Math.max(0.8, prof.pitch)),
    formants: [
      {
        ...base.formants[0],
        startHz: base.formants[0].startHz * prof.formant,
        midHz: base.formants[0].midHz * prof.formant,
        endHz: base.formants[0].endHz * prof.formant,
      },
      {
        ...base.formants[1],
        startHz: base.formants[1].startHz * prof.formant,
        midHz: base.formants[1].midHz * prof.formant,
        endHz: base.formants[1].endHz * prof.formant,
      },
      {
        ...base.formants[2],
        startHz: base.formants[2].startHz * prof.formant,
        midHz: base.formants[2].midHz * prof.formant,
        endHz: base.formants[2].endHz * prof.formant,
      },
    ],
    pitchScale: prof.pitch,
    formantScale: prof.formant,
    variantLabel: prof.label,
  };
}

/**
 * Multi-layer synthesis blueprint per weapon archetype:
 * sub-bass punch + sharp transient noise crack + waveshaped harmonic body + echo tail.
 */
export function getWeaponLayerSpec(kind: WeaponAudioKind): WeaponLayerSpec {
  switch (kind) {
    case 'dual_mg':
    case 'biker_smg': {
      const smg = kind === 'biker_smg';
      return {
        subStartHz: smg ? 185 : 160,
        subEndHz: 42,
        subDur: 0.085,
        subGain: smg ? 0.56 : 0.64,
        crackType: 'bandpass',
        crackFreq: smg ? 2250 : 1850,
        crackEndFreq: 680,
        crackQ: 0.9,
        crackDur: 0.075,
        crackGain: smg ? 0.52 : 0.6,
        bodyWave: 'sawtooth',
        bodyStartHz: smg ? 320 : 250,
        bodyEndHz: 68,
        bodyDur: 0.09,
        bodyGain: 0.34,
        driveAmount: 38,
        echoMix: 0.14,
        tailDur: 0.12,
      };
    }
    case 'sniper_rail':
      return {
        subStartHz: 240,
        subEndHz: 28,
        subDur: 0.34,
        subGain: 0.88,
        crackType: 'highpass',
        crackFreq: 1600,
        crackEndFreq: 320,
        crackQ: 0.7,
        crackDur: 0.22,
        crackGain: 0.78,
        bodyWave: 'sawtooth',
        bodyStartHz: 1180,
        bodyEndHz: 54,
        bodyDur: 0.28,
        bodyGain: 0.46,
        driveAmount: 52,
        echoMix: 0.32,
        tailDur: 0.42,
      };
    case 'bazoka_blok':
      return {
        subStartHz: 175,
        subEndHz: 24,
        subDur: 0.54,
        subGain: 0.95,
        crackType: 'lowpass',
        crackFreq: 2100,
        crackEndFreq: 220,
        crackQ: 1.0,
        crackDur: 0.48,
        crackGain: 0.82,
        bodyWave: 'sawtooth',
        bodyStartHz: 210,
        bodyEndHz: 30,
        bodyDur: 0.48,
        bodyGain: 0.48,
        driveAmount: 48,
        echoMix: 0.34,
        tailDur: 0.58,
      };
    case 'naval_cannon':
    case 'boulder_cannon':
    case 'crate_mortar':
    case 'seismic_slam':
      return {
        subStartHz: 145,
        subEndHz: 24,
        subDur: 0.56,
        subGain: 0.96,
        crackType: 'bandpass',
        crackFreq: 1200,
        crackEndFreq: 190,
        crackQ: 0.8,
        crackDur: 0.36,
        crackGain: 0.76,
        bodyWave: 'triangle',
        bodyStartHz: 165,
        bodyEndHz: 28,
        bodyDur: 0.44,
        bodyGain: 0.5,
        driveAmount: 46,
        echoMix: 0.32,
        tailDur: 0.58,
      };
    case 'tank_cannon':
    case 'abrams_apfsds':
    case 'leopard_l55':
    case 't90_atgm':
    case 'merkava_he':
      return {
        subStartHz: 155,
        subEndHz: 22,
        subDur: 0.62,
        subGain: 0.98,
        crackType: 'bandpass',
        crackFreq: 980,
        crackEndFreq: 160,
        crackQ: 0.75,
        crackDur: 0.42,
        crackGain: 0.85,
        bodyWave: 'triangle',
        bodyStartHz: 150,
        bodyEndHz: 26,
        bodyDur: 0.48,
        bodyGain: 0.58,
        driveAmount: 50,
        echoMix: 0.36,
        tailDur: 0.64,
      };
    case 'monster_crush':
      return {
        subStartHz: 120,
        subEndHz: 24,
        subDur: 0.58,
        subGain: 0.94,
        crackType: 'lowpass',
        crackFreq: 680,
        crackEndFreq: 120,
        crackQ: 1.0,
        crackDur: 0.38,
        crackGain: 0.68,
        bodyWave: 'sine',
        bodyStartHz: 110,
        bodyEndHz: 28,
        bodyDur: 0.48,
        bodyGain: 0.52,
        driveAmount: 36,
        echoMix: 0.28,
        tailDur: 0.55,
      };
    case 'lava_breath':
      return {
        subStartHz: 135,
        subEndHz: 34,
        subDur: 0.44,
        subGain: 0.72,
        crackType: 'bandpass',
        crackFreq: 860,
        crackEndFreq: 240,
        crackQ: 1.2,
        crackDur: 0.46,
        crackGain: 0.76,
        bodyWave: 'sawtooth',
        bodyStartHz: 140,
        bodyEndHz: 36,
        bodyDur: 0.42,
        bodyGain: 0.4,
        driveAmount: 42,
        echoMix: 0.2,
        tailDur: 0.48,
      };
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
        subStartHz: 220,
        subEndHz: 48,
        subDur: 0.16,
        subGain: 0.54,
        crackType: 'bandpass',
        crackFreq: 3200,
        crackEndFreq: 820,
        crackQ: 1.4,
        crackDur: 0.12,
        crackGain: 0.38,
        bodyWave: 'sawtooth',
        bodyStartHz: 940,
        bodyEndHz: 140,
        bodyDur: 0.17,
        bodyGain: 0.38,
        driveAmount: 30,
        echoMix: 0.2,
        tailDur: 0.2,
      };
    case 'laser_beam':
      return {
        subStartHz: 280,
        subEndHz: 62,
        subDur: 0.22,
        subGain: 0.5,
        crackType: 'highpass',
        crackFreq: 2600,
        crackEndFreq: 950,
        crackQ: 1.2,
        crackDur: 0.18,
        crackGain: 0.36,
        bodyWave: 'square',
        bodyStartHz: 1420,
        bodyEndHz: 240,
        bodyDur: 0.26,
        bodyGain: 0.34,
        driveAmount: 28,
        echoMix: 0.22,
        tailDur: 0.28,
      };
    case 'katana_slash':
      return {
        subStartHz: 210,
        subEndHz: 52,
        subDur: 0.14,
        subGain: 0.56,
        crackType: 'highpass',
        crackFreq: 3800,
        crackEndFreq: 980,
        crackQ: 1.9,
        crackDur: 0.19,
        crackGain: 0.72,
        bodyWave: 'triangle',
        bodyStartHz: 1760,
        bodyMidHz: 620,
        bodyEndHz: 185,
        bodyDur: 0.18,
        bodyGain: 0.42,
        driveAmount: 26,
        echoMix: 0.26,
        tailDur: 0.24,
      };
    case 'emp_burst':
      return {
        subStartHz: 190,
        subEndHz: 26,
        subDur: 0.52,
        subGain: 0.88,
        crackType: 'bandpass',
        crackFreq: 2400,
        crackEndFreq: 220,
        crackQ: 1.8,
        crackDur: 0.38,
        crackGain: 0.56,
        bodyWave: 'sine',
        bodyStartHz: 640,
        bodyEndHz: 46,
        bodyDur: 0.48,
        bodyGain: 0.46,
        driveAmount: 24,
        echoMix: 0.3,
        tailDur: 0.54,
      };
    case 'sonic_pulse':
      return {
        subStartHz: 160,
        subEndHz: 26,
        subDur: 0.6,
        subGain: 0.92,
        crackType: 'bandpass',
        crackFreq: 1400,
        crackEndFreq: 180,
        crackQ: 2.0,
        crackDur: 0.42,
        crackGain: 0.52,
        bodyWave: 'triangle',
        bodyStartHz: 320,
        bodyEndHz: 40,
        bodyDur: 0.56,
        bodyGain: 0.5,
        driveAmount: 30,
        echoMix: 0.34,
        tailDur: 0.64,
      };
    case 'heal_wave':
      return {
        subStartHz: 180,
        subEndHz: 90,
        subDur: 0.24,
        subGain: 0.32,
        crackType: 'highpass',
        crackFreq: 2800,
        crackEndFreq: 4200,
        crackQ: 1.0,
        crackDur: 0.22,
        crackGain: 0.2,
        bodyWave: 'triangle',
        bodyStartHz: 440,
        bodyMidHz: 660,
        bodyEndHz: 987,
        bodyDur: 0.38,
        bodyGain: 0.42,
        driveAmount: 0,
        echoMix: 0.28,
        tailDur: 0.42,
      };
    case 'heat_missile':
    case 'air_rocket':
      return {
        subStartHz: 155,
        subEndHz: 34,
        subDur: 0.38,
        subGain: 0.72,
        crackType: 'bandpass',
        crackFreq: 1650,
        crackEndFreq: 420,
        crackQ: 0.85,
        crackDur: 0.42,
        crackGain: 0.7,
        bodyWave: 'sawtooth',
        bodyStartHz: 150,
        bodyMidHz: 480,
        bodyEndHz: 85,
        bodyDur: 0.4,
        bodyGain: 0.36,
        driveAmount: 36,
        echoMix: 0.26,
        tailDur: 0.46,
      };
    default:
      // harpoon_rail, hay_launcher, water_cannon fallback
      return {
        subStartHz: 195,
        subEndHz: 34,
        subDur: 0.36,
        subGain: 0.8,
        crackType: 'bandpass',
        crackFreq: 1600,
        crackEndFreq: 380,
        crackQ: 1.0,
        crackDur: 0.24,
        crackGain: 0.62,
        bodyWave: 'sawtooth',
        bodyStartHz: kind === 'harpoon_rail' ? 560 : 210,
        bodyEndHz: 42,
        bodyDur: 0.32,
        bodyGain: 0.42,
        driveAmount: 38,
        echoMix: 0.24,
        tailDur: 0.38,
      };
  }
}

/**
 * Ensures background music NEVER crushes gunshots, explosions, letters,
 * or synthesized vocal reactions during live playback or Shorts recording.
 */
export function computeDuckFactors(input: {
  autoDucking: boolean;
  musicPlaying: boolean;
  speechDucking: boolean;
}): DuckFactorResult {
  if (!input.autoDucking) {
    return { sfx: 1.0, engine: 1.0, chime: 1.0 };
  }
  if (input.speechDucking) {
    return { sfx: 0.68, engine: 0.45, chime: 0.82 };
  }
  if (input.musicPlaying) {
    return { sfx: 0.96, engine: 0.76, chime: 1.0 };
  }
  return { sfx: 1.0, engine: 1.0, chime: 1.0 };
}

/** Pure cooldown check so rapid combat never turns audio into chaotic clipping, and never deadlocks if AudioContext clock resets. */
export function shouldTriggerCooldown(lastAtSec: number, nowSec: number, minGapSec: number): boolean {
  if (!Number.isFinite(nowSec) || !Number.isFinite(lastAtSec)) return true;
  if (nowSec < lastAtSec) return true;
  return nowSec - lastAtSec >= minGapSec;
}
