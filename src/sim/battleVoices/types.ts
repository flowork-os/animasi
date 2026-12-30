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
  f0Start: number;
  f0Mid: number;
  f0End: number;
  f0MidAt: number;
  vibratoHz: number;
  vibratoDepthHz: number;
  subMix: number;
  breathMix: number;
  breathCenterHz: number;
  driveAmount: number;
  outputGain: number;
  echoMix: number;
  formants: [FormantBand, FormantBand, FormantBand];
}

export interface VocalVariant extends VocalSynthesisPreset {
  pitchScale: number;
  formantScale: number;
  variantLabel: string;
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
