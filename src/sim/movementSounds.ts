import type { EngineSoundClass } from './types.ts';

export type VehiclePulseKind =
  | 'none'
  | 'tracks'
  | 'rotor'
  | 'chug'
  | 'boat_wake'
  | 'rattle'
  | 'exhaust_crackle'
  | 'air_brake';

export type EmergencySirenKind = 'ambulance' | 'police_car' | 'fire_truck';

export interface VehicleMotionSoundProfile {
  assetId: string;
  label: string;
  fallbackClass: EngineSoundClass;
  oscType: OscillatorType;
  subOscType: OscillatorType;
  baseFreq: number;
  maxFreq: number;
  subRatio: number;
  filterBase: number;
  filterSpan: number;
  filterQ: number;
  gainScale: number;
  /** Optional high-frequency whine (turbo, supercharger, jet turbine, Abrams gas turbine). */
  whineFreqBase?: number;
  whineFreqSpan?: number;
  whineGain?: number;
  /** Optional continuous texture noise (offroad gravel, jet whoosh, monster roar, boat spray). */
  noiseMix?: number;
  noiseFreqBase?: number;
  noiseFreqSpan?: number;
  noiseQ?: number;
  /** Optional rhythmic secondary pulse synthesized alongside the engine. */
  pulseKind: VehiclePulseKind;
  pulseIntervalBase?: number;
  pulseIntervalMin?: number;
  /** Emergency siren behavior while vehicle is moving in play mode. */
  sirenKind?: EmergencySirenKind;
  sirenIntervalSec?: number;
  sirenLoHz?: number;
  sirenHiHz?: number;
  sirenStyle?: 'hilo' | 'yelp' | 'horn';
}

export type StepSoundStyle =
  | 'boot_spark'
  | 'giant_thoom'
  | 'ninja_tap'
  | 'lantern_chime'
  | 'aurora_crystal'
  | 'roblox_pop'
  | 'robot_servo'
  | 'star_armor'
  | 'kitsune_dash'
  | 'cow_hoof'
  | 'dog_paw'
  | 'horse_gallop'
  | 'sheep_trot'
  | 'cat_paw'
  | 'rooster_step'
  | 'duck_waddle'
  | 'owl_flap'
  | 'crow_hop'
  | 'chick_patter'
  | 'songbird_hop'
  | 'frog_hop'
  | 'lion_pad'
  | 'elephant_stomp'
  | 'wolf_lope'
  | 'monkey_scamper';

export interface StepSoundProfile {
  assetId: string;
  label: string;
  kind: 'character' | 'animal';
  style: StepSoundStyle;
  baseIntervalSec: number;
  minIntervalSec: number;
  bodyType: OscillatorType;
  bodyFreq: number;
  bodyFreqEnd: number;
  bodyDurSec: number;
  bodyGain: number;
  accentType?: OscillatorType;
  accentFreq?: number;
  accentFreqEnd?: number;
  accentDurSec?: number;
  accentGain?: number;
  noiseFreq: number;
  noiseQ: number;
  noiseDurSec: number;
  noiseGain: number;
  isFourLegged?: boolean;
}

export const VEHICLE_MOVEMENT_SOUNDS: Record<string, VehicleMotionSoundProfile> = {
  // === 1–3. Kendaraan Darurat ===
  ambulance: {
    assetId: 'ambulance',
    label: 'Ambulans',
    fallbackClass: 'sedan',
    oscType: 'sawtooth',
    subOscType: 'triangle',
    baseFreq: 52,
    maxFreq: 138,
    subRatio: 0.5,
    filterBase: 255,
    filterSpan: 760,
    filterQ: 1.4,
    gainScale: 0.92,
    pulseKind: 'none',
    sirenKind: 'ambulance',
    sirenIntervalSec: 1.05,
    sirenLoHz: 620,
    sirenHiHz: 860,
    sirenStyle: 'hilo',
  },
  police_car: {
    assetId: 'police_car',
    label: 'Mobil Polisi',
    fallbackClass: 'sedan',
    oscType: 'sawtooth',
    subOscType: 'triangle',
    baseFreq: 66,
    maxFreq: 186,
    subRatio: 0.5,
    filterBase: 320,
    filterSpan: 980,
    filterQ: 1.8,
    gainScale: 0.92,
    pulseKind: 'exhaust_crackle',
    pulseIntervalBase: 0.65,
    pulseIntervalMin: 0.24,
    sirenKind: 'police_car',
    sirenIntervalSec: 0.85,
    sirenLoHz: 680,
    sirenHiHz: 1020,
    sirenStyle: 'yelp',
  },
  fire_truck: {
    assetId: 'fire_truck',
    label: 'Truk Pemadam',
    fallbackClass: 'truck',
    oscType: 'sawtooth',
    subOscType: 'square',
    baseFreq: 40,
    maxFreq: 102,
    subRatio: 0.5,
    filterBase: 205,
    filterSpan: 640,
    filterQ: 1.6,
    gainScale: 1.05,
    whineFreqBase: 195,
    whineFreqSpan: 290,
    whineGain: 0.14,
    pulseKind: 'air_brake',
    sirenKind: 'fire_truck',
    sirenIntervalSec: 1.25,
    sirenLoHz: 460,
    sirenHiHz: 710,
    sirenStyle: 'horn',
  },

  // === 4–9. Mobil, SUV, Pickup & Motor ===
  sport_car: {
    assetId: 'sport_car',
    label: 'Mobil Sport',
    fallbackClass: 'sedan',
    oscType: 'sawtooth',
    subOscType: 'triangle',
    baseFreq: 74,
    maxFreq: 218,
    subRatio: 0.5,
    filterBase: 360,
    filterSpan: 1220,
    filterQ: 2.2,
    gainScale: 0.95,
    pulseKind: 'exhaust_crackle',
    pulseIntervalBase: 0.42,
    pulseIntervalMin: 0.16,
  },
  supercar_svj: {
    assetId: 'supercar_svj',
    label: 'Aventador SVJ',
    fallbackClass: 'sedan',
    oscType: 'sawtooth',
    subOscType: 'sawtooth',
    baseFreq: 96,
    maxFreq: 290,
    subRatio: 1.5, // V12 harmonic scream
    filterBase: 480,
    filterSpan: 1750,
    filterQ: 2.8,
    gainScale: 0.96,
    whineFreqBase: 340,
    whineFreqSpan: 640,
    whineGain: 0.22,
    pulseKind: 'exhaust_crackle',
    pulseIntervalBase: 0.34,
    pulseIntervalMin: 0.11,
  },
  suv_g63: {
    assetId: 'suv_g63',
    label: 'G-Class 63 AMG',
    fallbackClass: 'sedan',
    oscType: 'sawtooth',
    subOscType: 'square',
    baseFreq: 48,
    maxFreq: 132,
    subRatio: 0.5,
    filterBase: 240,
    filterSpan: 760,
    filterQ: 2.4,
    gainScale: 1.04,
    pulseKind: 'exhaust_crackle',
    pulseIntervalBase: 0.48,
    pulseIntervalMin: 0.2,
  },
  suv_offroad: {
    assetId: 'suv_offroad',
    label: 'Mobil Off-Road',
    fallbackClass: 'sedan',
    oscType: 'sawtooth',
    subOscType: 'triangle',
    baseFreq: 56,
    maxFreq: 148,
    subRatio: 0.5,
    filterBase: 270,
    filterSpan: 820,
    filterQ: 1.5,
    gainScale: 0.98,
    noiseMix: 0.26,
    noiseFreqBase: 420,
    noiseFreqSpan: 620,
    noiseQ: 0.9,
    pulseKind: 'none',
  },
  pickup_raptor: {
    assetId: 'pickup_raptor',
    label: 'F-150 Raptor R',
    fallbackClass: 'sedan',
    oscType: 'sawtooth',
    subOscType: 'square',
    baseFreq: 50,
    maxFreq: 146,
    subRatio: 0.5,
    filterBase: 265,
    filterSpan: 880,
    filterQ: 2.1,
    gainScale: 1.02,
    whineFreqBase: 260,
    whineFreqSpan: 480,
    whineGain: 0.2,
    pulseKind: 'exhaust_crackle',
    pulseIntervalBase: 0.5,
    pulseIntervalMin: 0.22,
  },
  gank_motor: {
    assetId: 'gank_motor',
    label: 'Motor Gank',
    fallbackClass: 'sedan',
    oscType: 'sawtooth',
    subOscType: 'square',
    baseFreq: 114,
    maxFreq: 318,
    subRatio: 0.5,
    filterBase: 520,
    filterSpan: 1550,
    filterQ: 2.6,
    gainScale: 0.85,
    pulseKind: 'exhaust_crackle',
    pulseIntervalBase: 0.28,
    pulseIntervalMin: 0.09,
  },

  // === 10–15. Bus, Truk, Monster, Trailer & Kapal ===
  city_bus: {
    assetId: 'city_bus',
    label: 'Bus Kota',
    fallbackClass: 'truck',
    oscType: 'sawtooth',
    subOscType: 'square',
    baseFreq: 38,
    maxFreq: 96,
    subRatio: 0.5,
    filterBase: 190,
    filterSpan: 560,
    filterQ: 1.2,
    gainScale: 1.0,
    pulseKind: 'air_brake',
  },
  cargo_truck: {
    assetId: 'cargo_truck',
    label: 'Truk Kargo',
    fallbackClass: 'truck',
    oscType: 'sawtooth',
    subOscType: 'square',
    baseFreq: 42,
    maxFreq: 106,
    subRatio: 0.5,
    filterBase: 210,
    filterSpan: 640,
    filterQ: 1.4,
    gainScale: 1.06,
    whineFreqBase: 220,
    whineFreqSpan: 340,
    whineGain: 0.16,
    pulseKind: 'air_brake',
  },
  dump_truck: {
    assetId: 'dump_truck',
    label: 'Truk Dump',
    fallbackClass: 'truck',
    oscType: 'sawtooth',
    subOscType: 'square',
    baseFreq: 34,
    maxFreq: 86,
    subRatio: 0.5,
    filterBase: 165,
    filterSpan: 500,
    filterQ: 1.5,
    gainScale: 1.1,
    pulseKind: 'air_brake',
  },
  monster_truck: {
    assetId: 'monster_truck',
    label: 'Truk Monster',
    fallbackClass: 'truck',
    oscType: 'sawtooth',
    subOscType: 'square',
    baseFreq: 30,
    maxFreq: 102,
    subRatio: 0.5,
    filterBase: 185,
    filterSpan: 880,
    filterQ: 2.9,
    gainScale: 1.16,
    noiseMix: 0.22,
    noiseFreqBase: 240,
    noiseFreqSpan: 380,
    noiseQ: 0.8,
    pulseKind: 'exhaust_crackle',
    pulseIntervalBase: 0.44,
    pulseIntervalMin: 0.16,
  },
  cargo_trailer: {
    assetId: 'cargo_trailer',
    label: 'Trailer Kontainer',
    fallbackClass: 'truck',
    oscType: 'triangle',
    subOscType: 'triangle',
    baseFreq: 28,
    maxFreq: 54,
    subRatio: 0.5,
    filterBase: 160,
    filterSpan: 280,
    filterQ: 1.0,
    gainScale: 0.35,
    noiseMix: 0.35,
    noiseFreqBase: 320,
    noiseFreqSpan: 420,
    noiseQ: 1.4,
    pulseKind: 'rattle',
    pulseIntervalBase: 0.52,
    pulseIntervalMin: 0.18,
  },
  kapal_laut: {
    assetId: 'kapal_laut',
    label: 'Kapal Laut',
    fallbackClass: 'truck',
    oscType: 'triangle',
    subOscType: 'sine',
    baseFreq: 36,
    maxFreq: 78,
    subRatio: 0.5,
    filterBase: 155,
    filterSpan: 340,
    filterQ: 1.1,
    gainScale: 1.02,
    noiseMix: 0.38,
    noiseFreqBase: 380,
    noiseFreqSpan: 520,
    noiseQ: 0.65,
    pulseKind: 'boat_wake',
    pulseIntervalBase: 0.85,
    pulseIntervalMin: 0.38,
  },

  // === 16–20. Tank (Rantai Baja & Turbin) ===
  tank_mini: {
    assetId: 'tank_mini',
    label: 'Tank Mini',
    fallbackClass: 'truck',
    oscType: 'sawtooth',
    subOscType: 'square',
    baseFreq: 48,
    maxFreq: 118,
    subRatio: 0.5,
    filterBase: 230,
    filterSpan: 680,
    filterQ: 1.6,
    gainScale: 0.96,
    pulseKind: 'tracks',
    pulseIntervalBase: 0.24,
    pulseIntervalMin: 0.085,
  },
  tank_abrams: {
    assetId: 'tank_abrams',
    label: 'M1A2 Abrams',
    fallbackClass: 'truck',
    oscType: 'triangle',
    subOscType: 'sawtooth',
    baseFreq: 44,
    maxFreq: 112,
    subRatio: 0.5,
    filterBase: 260,
    filterSpan: 860,
    filterQ: 2.0,
    gainScale: 1.08,
    whineFreqBase: 410,
    whineFreqSpan: 680,
    whineGain: 0.28, // Signature Honeywell AGT1500 gas turbine whine
    pulseKind: 'tracks',
    pulseIntervalBase: 0.28,
    pulseIntervalMin: 0.1,
  },
  tank_leopard: {
    assetId: 'tank_leopard',
    label: 'Leopard 2A7+',
    fallbackClass: 'truck',
    oscType: 'sawtooth',
    subOscType: 'square',
    baseFreq: 38,
    maxFreq: 98,
    subRatio: 0.5,
    filterBase: 195,
    filterSpan: 600,
    filterQ: 1.7,
    gainScale: 1.1,
    pulseKind: 'tracks',
    pulseIntervalBase: 0.29,
    pulseIntervalMin: 0.105,
  },
  tank_merkava: {
    assetId: 'tank_merkava',
    label: 'Merkava Mk.4M',
    fallbackClass: 'truck',
    oscType: 'sawtooth',
    subOscType: 'square',
    baseFreq: 35,
    maxFreq: 92,
    subRatio: 0.5,
    filterBase: 180,
    filterSpan: 560,
    filterQ: 1.8,
    gainScale: 1.12,
    pulseKind: 'tracks',
    pulseIntervalBase: 0.31,
    pulseIntervalMin: 0.11,
  },
  tank_t90: {
    assetId: 'tank_t90',
    label: 'T-90M Proryv',
    fallbackClass: 'truck',
    oscType: 'sawtooth',
    subOscType: 'square',
    baseFreq: 40,
    maxFreq: 102,
    subRatio: 0.5,
    filterBase: 205,
    filterSpan: 650,
    filterQ: 1.9,
    gainScale: 1.08,
    whineFreqBase: 280,
    whineFreqSpan: 410,
    whineGain: 0.18,
    pulseKind: 'tracks',
    pulseIntervalBase: 0.27,
    pulseIntervalMin: 0.095,
  },

  // === 21–23. Pesawat & Helikopter ===
  helicopter: {
    assetId: 'helicopter',
    label: 'Helikopter',
    fallbackClass: 'heli',
    oscType: 'triangle',
    subOscType: 'sawtooth',
    baseFreq: 24,
    maxFreq: 48,
    subRatio: 0.5,
    filterBase: 185,
    filterSpan: 380,
    filterQ: 1.3,
    gainScale: 0.98,
    noiseMix: 0.3,
    noiseFreqBase: 290,
    noiseFreqSpan: 340,
    noiseQ: 0.9,
    pulseKind: 'rotor',
    pulseIntervalBase: 0.19,
    pulseIntervalMin: 0.095,
  },
  light_jet: {
    assetId: 'light_jet',
    label: 'Jet Ringan',
    fallbackClass: 'aircraft',
    oscType: 'triangle',
    subOscType: 'sawtooth',
    baseFreq: 135,
    maxFreq: 345,
    subRatio: 0.5,
    filterBase: 680,
    filterSpan: 1950,
    filterQ: 1.6,
    gainScale: 0.92,
    whineFreqBase: 520,
    whineFreqSpan: 940,
    whineGain: 0.26,
    noiseMix: 0.45,
    noiseFreqBase: 820,
    noiseFreqSpan: 1450,
    noiseQ: 0.55,
    pulseKind: 'none',
  },
  prop_plane: {
    assetId: 'prop_plane',
    label: 'Pesawat Propeller',
    fallbackClass: 'aircraft',
    oscType: 'sawtooth',
    subOscType: 'triangle',
    baseFreq: 68,
    maxFreq: 172,
    subRatio: 0.5,
    filterBase: 360,
    filterSpan: 920,
    filterQ: 1.5,
    gainScale: 0.96,
    noiseMix: 0.18,
    noiseFreqBase: 520,
    noiseFreqSpan: 640,
    noiseQ: 0.85,
    pulseKind: 'chug',
    pulseIntervalBase: 0.15,
    pulseIntervalMin: 0.06,
  },

  // === 24–26. Traktor & Trailer Bak ===
  farm_tractor: {
    assetId: 'farm_tractor',
    label: 'Traktor Pertanian',
    fallbackClass: 'tractor',
    oscType: 'sawtooth',
    subOscType: 'square',
    baseFreq: 30,
    maxFreq: 74,
    subRatio: 0.5,
    filterBase: 170,
    filterSpan: 480,
    filterQ: 1.6,
    gainScale: 1.04,
    pulseKind: 'chug',
    pulseIntervalBase: 0.26,
    pulseIntervalMin: 0.11,
  },
  heavy_tractor: {
    assetId: 'heavy_tractor',
    label: 'Traktor Berat',
    fallbackClass: 'tractor',
    oscType: 'sawtooth',
    subOscType: 'square',
    baseFreq: 26,
    maxFreq: 64,
    subRatio: 0.5,
    filterBase: 145,
    filterSpan: 420,
    filterQ: 1.9,
    gainScale: 1.12,
    whineFreqBase: 185,
    whineFreqSpan: 240,
    whineGain: 0.12,
    pulseKind: 'chug',
    pulseIntervalBase: 0.3,
    pulseIntervalMin: 0.125,
  },
  farm_trailer: {
    assetId: 'farm_trailer',
    label: 'Trailer Bak',
    fallbackClass: 'tractor',
    oscType: 'triangle',
    subOscType: 'triangle',
    baseFreq: 26,
    maxFreq: 48,
    subRatio: 0.5,
    filterBase: 150,
    filterSpan: 240,
    filterQ: 1.2,
    gainScale: 0.32,
    noiseMix: 0.32,
    noiseFreqBase: 280,
    noiseFreqSpan: 340,
    noiseQ: 1.5,
    pulseKind: 'rattle',
    pulseIntervalBase: 0.58,
    pulseIntervalMin: 0.22,
  },
};

export const STEP_SOUND_PROFILES: Record<string, StepSoundProfile> = {
  // === 27–35. Karakter (9 Objek) ===
  citizen: {
    assetId: 'citizen',
    label: 'Superhero Petir',
    kind: 'character',
    style: 'boot_spark',
    baseIntervalSec: 0.42,
    minIntervalSec: 0.22,
    bodyType: 'triangle',
    bodyFreq: 138,
    bodyFreqEnd: 58,
    bodyDurSec: 0.085,
    bodyGain: 0.13,
    accentType: 'sawtooth',
    accentFreq: 1480,
    accentFreqEnd: 2450,
    accentDurSec: 0.035,
    accentGain: 0.035,
    noiseFreq: 1200,
    noiseQ: 1.4,
    noiseDurSec: 0.055,
    noiseGain: 0.08,
  },
  monster_titan: {
    assetId: 'monster_titan',
    label: 'Monster Raksasa',
    kind: 'character',
    style: 'giant_thoom',
    baseIntervalSec: 0.78,
    minIntervalSec: 0.44,
    bodyType: 'sine',
    bodyFreq: 92,
    bodyFreqEnd: 28,
    bodyDurSec: 0.24,
    bodyGain: 0.32,
    accentType: 'triangle',
    accentFreq: 56,
    accentFreqEnd: 24,
    accentDurSec: 0.22,
    accentGain: 0.14,
    noiseFreq: 240,
    noiseQ: 0.8,
    noiseDurSec: 0.18,
    noiseGain: 0.16,
  },
  ninja_unit: {
    assetId: 'ninja_unit',
    label: 'Ninja Katana',
    kind: 'character',
    style: 'ninja_tap',
    baseIntervalSec: 0.32,
    minIntervalSec: 0.16,
    bodyType: 'sine',
    bodyFreq: 195,
    bodyFreqEnd: 92,
    bodyDurSec: 0.045,
    bodyGain: 0.075,
    noiseFreq: 2400,
    noiseQ: 1.1,
    noiseDurSec: 0.07,
    noiseGain: 0.085,
  },
  penjaga_lampion: {
    assetId: 'penjaga_lampion',
    label: 'Penjaga Lampion',
    kind: 'character',
    style: 'lantern_chime',
    baseIntervalSec: 0.46,
    minIntervalSec: 0.26,
    bodyType: 'sine',
    bodyFreq: 126,
    bodyFreqEnd: 64,
    bodyDurSec: 0.08,
    bodyGain: 0.11,
    accentType: 'sine',
    accentFreq: 1318.5, // soft lantern bell E6
    accentFreqEnd: 1318.5,
    accentDurSec: 0.14,
    accentGain: 0.042,
    noiseFreq: 980,
    noiseQ: 1.3,
    noiseDurSec: 0.055,
    noiseGain: 0.06,
  },
  penjelajah_aurora: {
    assetId: 'penjelajah_aurora',
    label: 'Penjelajah Aurora',
    kind: 'character',
    style: 'aurora_crystal',
    baseIntervalSec: 0.45,
    minIntervalSec: 0.24,
    bodyType: 'triangle',
    bodyFreq: 120,
    bodyFreqEnd: 52,
    bodyDurSec: 0.095,
    bodyGain: 0.13,
    accentType: 'sine',
    accentFreq: 1760,
    accentFreqEnd: 2093,
    accentDurSec: 0.11,
    accentGain: 0.036,
    noiseFreq: 1950,
    noiseQ: 2.2,
    noiseDurSec: 0.075,
    noiseGain: 0.085, // snow boot crunch
  },
  roblox_avatar: {
    assetId: 'roblox_avatar',
    label: 'Karakter Roblox',
    kind: 'character',
    style: 'roblox_pop',
    baseIntervalSec: 0.36,
    minIntervalSec: 0.19,
    bodyType: 'square',
    bodyFreq: 260,
    bodyFreqEnd: 120,
    bodyDurSec: 0.048,
    bodyGain: 0.085,
    accentType: 'triangle',
    accentFreq: 480,
    accentFreqEnd: 260,
    accentDurSec: 0.03,
    accentGain: 0.04,
    noiseFreq: 1500,
    noiseQ: 1.8,
    noiseDurSec: 0.04,
    noiseGain: 0.065,
  },
  robot_unit: {
    assetId: 'robot_unit',
    label: 'RoboCop Cyber',
    kind: 'character',
    style: 'robot_servo',
    baseIntervalSec: 0.48,
    minIntervalSec: 0.27,
    bodyType: 'square',
    bodyFreq: 108,
    bodyFreqEnd: 46,
    bodyDurSec: 0.11,
    bodyGain: 0.15,
    accentType: 'sawtooth',
    accentFreq: 420,
    accentFreqEnd: 680,
    accentDurSec: 0.075,
    accentGain: 0.055, // hydraulic servo whirr
    noiseFreq: 1650,
    noiseQ: 3.4,
    noiseDurSec: 0.06,
    noiseGain: 0.09,
  },
  satria_bintang: {
    assetId: 'satria_bintang',
    label: 'Satria Bintang',
    kind: 'character',
    style: 'star_armor',
    baseIntervalSec: 0.43,
    minIntervalSec: 0.23,
    bodyType: 'triangle',
    bodyFreq: 132,
    bodyFreqEnd: 56,
    bodyDurSec: 0.09,
    bodyGain: 0.13,
    accentType: 'triangle',
    accentFreq: 1568, // bright star armor glint G6
    accentFreqEnd: 1975.5,
    accentDurSec: 0.095,
    accentGain: 0.038,
    noiseFreq: 2100,
    noiseQ: 2.8,
    noiseDurSec: 0.05,
    noiseGain: 0.07,
  },
  siluman_rubah: {
    assetId: 'siluman_rubah',
    label: 'Kitsune Cahaya',
    kind: 'character',
    style: 'kitsune_dash',
    baseIntervalSec: 0.34,
    minIntervalSec: 0.17,
    bodyType: 'sine',
    bodyFreq: 210,
    bodyFreqEnd: 96,
    bodyDurSec: 0.05,
    bodyGain: 0.085,
    accentType: 'sine',
    accentFreq: 1046.5,
    accentFreqEnd: 1396.9,
    accentDurSec: 0.085,
    accentGain: 0.032,
    noiseFreq: 1850,
    noiseQ: 1.0,
    noiseDurSec: 0.068,
    noiseGain: 0.075,
  },

  // === 36–39. Hewan (4 Objek) ===
  cow: {
    assetId: 'cow',
    label: 'Sapi',
    kind: 'animal',
    style: 'cow_hoof',
    baseIntervalSec: 0.56,
    minIntervalSec: 0.32,
    bodyType: 'triangle',
    bodyFreq: 112,
    bodyFreqEnd: 46,
    bodyDurSec: 0.095,
    bodyGain: 0.14,
    noiseFreq: 540,
    noiseQ: 1.5,
    noiseDurSec: 0.065,
    noiseGain: 0.09,
    isFourLegged: true,
  },
  dog: {
    assetId: 'dog',
    label: 'Anjing',
    kind: 'animal',
    style: 'dog_paw',
    baseIntervalSec: 0.28,
    minIntervalSec: 0.13,
    bodyType: 'sine',
    bodyFreq: 245,
    bodyFreqEnd: 118,
    bodyDurSec: 0.038,
    bodyGain: 0.08,
    noiseFreq: 1650,
    noiseQ: 1.6,
    noiseDurSec: 0.032,
    noiseGain: 0.065,
    isFourLegged: true,
  },
  horse: {
    assetId: 'horse',
    label: 'Kuda',
    kind: 'animal',
    style: 'horse_gallop',
    baseIntervalSec: 0.36,
    minIntervalSec: 0.14,
    bodyType: 'triangle',
    bodyFreq: 310,
    bodyFreqEnd: 115,
    bodyDurSec: 0.062,
    bodyGain: 0.15,
    accentType: 'square',
    accentFreq: 680,
    accentFreqEnd: 320,
    accentDurSec: 0.028,
    accentGain: 0.048, // crisp hoof clop "klotok"
    noiseFreq: 1120,
    noiseQ: 2.2,
    noiseDurSec: 0.045,
    noiseGain: 0.085,
    isFourLegged: true,
  },
  sheep: {
    assetId: 'sheep',
    label: 'Domba',
    kind: 'animal',
    style: 'sheep_trot',
    baseIntervalSec: 0.34,
    minIntervalSec: 0.17,
    bodyType: 'sine',
    bodyFreq: 215,
    bodyFreqEnd: 95,
    bodyDurSec: 0.042,
    bodyGain: 0.075,
    noiseFreq: 960,
    noiseQ: 1.8,
    noiseDurSec: 0.036,
    noiseGain: 0.055,
    isFourLegged: true,
  },
  cat: {
    assetId: 'cat',
    label: 'Kucing',
    kind: 'animal',
    style: 'cat_paw',
    baseIntervalSec: 0.3,
    minIntervalSec: 0.14,
    bodyType: 'sine',
    bodyFreq: 270,
    bodyFreqEnd: 135,
    bodyDurSec: 0.03,
    bodyGain: 0.055,
    noiseFreq: 1900,
    noiseQ: 1.4,
    noiseDurSec: 0.028,
    noiseGain: 0.045,
    isFourLegged: true,
  },
  rooster: {
    assetId: 'rooster',
    label: 'Ayam Jantan',
    kind: 'animal',
    style: 'rooster_step',
    baseIntervalSec: 0.28,
    minIntervalSec: 0.14,
    bodyType: 'triangle',
    bodyFreq: 320,
    bodyFreqEnd: 160,
    bodyDurSec: 0.026,
    bodyGain: 0.05,
    noiseFreq: 1800,
    noiseQ: 2.0,
    noiseDurSec: 0.028,
    noiseGain: 0.048,
  },
  duck: {
    assetId: 'duck',
    label: 'Bebek',
    kind: 'animal',
    style: 'duck_waddle',
    baseIntervalSec: 0.34,
    minIntervalSec: 0.18,
    bodyType: 'sine',
    bodyFreq: 190,
    bodyFreqEnd: 92,
    bodyDurSec: 0.04,
    bodyGain: 0.06,
    noiseFreq: 1100,
    noiseQ: 1.2,
    noiseDurSec: 0.04,
    noiseGain: 0.05,
  },
  owl: {
    assetId: 'owl',
    label: 'Burung Hantu',
    kind: 'animal',
    style: 'owl_flap',
    baseIntervalSec: 0.42,
    minIntervalSec: 0.2,
    bodyType: 'sine',
    bodyFreq: 140,
    bodyFreqEnd: 68,
    bodyDurSec: 0.065,
    bodyGain: 0.045,
    noiseFreq: 680,
    noiseQ: 0.9,
    noiseDurSec: 0.075,
    noiseGain: 0.055,
  },
  crow: {
    assetId: 'crow',
    label: 'Burung Gagak',
    kind: 'animal',
    style: 'crow_hop',
    baseIntervalSec: 0.3,
    minIntervalSec: 0.14,
    bodyType: 'triangle',
    bodyFreq: 280,
    bodyFreqEnd: 140,
    bodyDurSec: 0.028,
    bodyGain: 0.045,
    noiseFreq: 1600,
    noiseQ: 1.6,
    noiseDurSec: 0.035,
    noiseGain: 0.045,
  },
  chick: {
    assetId: 'chick',
    label: 'Anak Ayam',
    kind: 'animal',
    style: 'chick_patter',
    baseIntervalSec: 0.22,
    minIntervalSec: 0.11,
    bodyType: 'sine',
    bodyFreq: 420,
    bodyFreqEnd: 240,
    bodyDurSec: 0.02,
    bodyGain: 0.035,
    noiseFreq: 2600,
    noiseQ: 2.2,
    noiseDurSec: 0.022,
    noiseGain: 0.032,
  },
  songbird: {
    assetId: 'songbird',
    label: 'Burung Kicau',
    kind: 'animal',
    style: 'songbird_hop',
    baseIntervalSec: 0.26,
    minIntervalSec: 0.12,
    bodyType: 'sine',
    bodyFreq: 380,
    bodyFreqEnd: 210,
    bodyDurSec: 0.022,
    bodyGain: 0.036,
    noiseFreq: 2400,
    noiseQ: 1.8,
    noiseDurSec: 0.028,
    noiseGain: 0.034,
  },
  frog: {
    assetId: 'frog',
    label: 'Katak',
    kind: 'animal',
    style: 'frog_hop',
    baseIntervalSec: 0.44,
    minIntervalSec: 0.2,
    bodyType: 'sine',
    bodyFreq: 210,
    bodyFreqEnd: 88,
    bodyDurSec: 0.055,
    bodyGain: 0.075,
    noiseFreq: 1050,
    noiseQ: 1.4,
    noiseDurSec: 0.042,
    noiseGain: 0.05,
    isFourLegged: true,
  },
  lion: {
    assetId: 'lion',
    label: 'Singa',
    kind: 'animal',
    style: 'lion_pad',
    baseIntervalSec: 0.46,
    minIntervalSec: 0.22,
    bodyType: 'triangle',
    bodyFreq: 128,
    bodyFreqEnd: 52,
    bodyDurSec: 0.088,
    bodyGain: 0.14,
    noiseFreq: 680,
    noiseQ: 1.2,
    noiseDurSec: 0.058,
    noiseGain: 0.082,
    isFourLegged: true,
  },
  elephant: {
    assetId: 'elephant',
    label: 'Gajah',
    kind: 'animal',
    style: 'elephant_stomp',
    baseIntervalSec: 0.72,
    minIntervalSec: 0.38,
    bodyType: 'sine',
    bodyFreq: 86,
    bodyFreqEnd: 28,
    bodyDurSec: 0.22,
    bodyGain: 0.28,
    noiseFreq: 260,
    noiseQ: 0.85,
    noiseDurSec: 0.15,
    noiseGain: 0.13,
    isFourLegged: true,
  },
  wolf: {
    assetId: 'wolf',
    label: 'Serigala',
    kind: 'animal',
    style: 'wolf_lope',
    baseIntervalSec: 0.32,
    minIntervalSec: 0.14,
    bodyType: 'triangle',
    bodyFreq: 195,
    bodyFreqEnd: 88,
    bodyDurSec: 0.048,
    bodyGain: 0.09,
    noiseFreq: 1380,
    noiseQ: 1.6,
    noiseDurSec: 0.038,
    noiseGain: 0.068,
    isFourLegged: true,
  },
  monkey: {
    assetId: 'monkey',
    label: 'Monyet',
    kind: 'animal',
    style: 'monkey_scamper',
    baseIntervalSec: 0.28,
    minIntervalSec: 0.13,
    bodyType: 'sine',
    bodyFreq: 260,
    bodyFreqEnd: 120,
    bodyDurSec: 0.036,
    bodyGain: 0.072,
    noiseFreq: 1550,
    noiseQ: 1.5,
    noiseDurSec: 0.032,
    noiseGain: 0.058,
    isFourLegged: true,
  },
};

export const TRACKED_VEHICLE_SOUND_IDS = Object.keys(VEHICLE_MOVEMENT_SOUNDS);
export const TRACKED_STEP_SOUND_IDS = Object.keys(STEP_SOUND_PROFILES);

/** Fallback generic vehicle profile mapped from legacy EngineSoundClass. */
export function getFallbackVehicleSoundProfile(cls: EngineSoundClass): VehicleMotionSoundProfile {
  if (cls === 'truck') return VEHICLE_MOVEMENT_SOUNDS.cargo_truck;
  if (cls === 'tractor') return VEHICLE_MOVEMENT_SOUNDS.farm_tractor;
  if (cls === 'aircraft') return VEHICLE_MOVEMENT_SOUNDS.prop_plane;
  if (cls === 'heli') return VEHICLE_MOVEMENT_SOUNDS.helicopter;
  return VEHICLE_MOVEMENT_SOUNDS.sport_car;
}

/** Resolve the exact per-object movement/engine sound profile, with safe fallback to EngineSoundClass. */
export function resolveVehicleMovementSound(
  assetId: string | null | undefined,
  fallbackClass: EngineSoundClass = 'sedan',
): VehicleMotionSoundProfile {
  if (assetId && VEHICLE_MOVEMENT_SOUNDS[assetId]) {
    return VEHICLE_MOVEMENT_SOUNDS[assetId];
  }
  return getFallbackVehicleSoundProfile(fallbackClass);
}

/** Resolve the exact per-object footstep/hoof/paw sound profile for characters & animals. */
export function resolveStepSoundProfile(
  assetId: string | null | undefined,
): StepSoundProfile | null {
  if (!assetId) return null;
  return STEP_SOUND_PROFILES[assetId] ?? null;
}

/** Compute instantaneous oscillator/filter/gain targets for a moving vehicle at a given speed ratio. */
export function computeVehicleAudioParams(
  profile: VehicleMotionSoundProfile,
  speedAbs: number,
  maxSpeed: number,
): {
  ratio: number;
  freq: number;
  subFreq: number;
  filterFreq: number;
  gain: number;
  whineFreq: number;
  whineGain: number;
  noiseFreq: number;
  noiseGain: number;
  pulseIntervalSec: number;
} {
  const safeMax = Math.max(5, maxSpeed);
  const absSpd = Math.abs(speedAbs);
  const ratio = Math.max(0, Math.min(1.4, absSpd / safeMax));
  const freq = profile.baseFreq + (profile.maxFreq - profile.baseFreq) * ratio;
  const subFreq = freq * profile.subRatio;
  const filterFreq = profile.filterBase + ratio * profile.filterSpan;
  const pBase = profile.pulseIntervalBase ?? 0.35;
  const pMin = profile.pulseIntervalMin ?? 0.12;
  const pulseIntervalSec = Math.max(pMin, pBase - (pBase - pMin) * Math.min(1, ratio));
  if (absSpd < 0.25) {
    return {
      ratio: 0,
      freq,
      subFreq,
      filterFreq,
      gain: 0,
      whineFreq: profile.whineFreqBase ?? 0,
      whineGain: 0,
      noiseFreq: profile.noiseFreqBase ?? 420,
      noiseGain: 0,
      pulseIntervalSec,
    };
  }
  const speedFade = Math.min(1, (absSpd - 0.25) / 1.4);
  const gain = (0.028 + ratio * 0.175) * profile.gainScale * speedFade;
  const whineFreq = (profile.whineFreqBase ?? 0) + ratio * (profile.whineFreqSpan ?? 0);
  const whineGain = (profile.whineGain ?? 0) * (0.18 + Math.min(1.1, ratio) * 0.82) * speedFade;
  const noiseFreq = (profile.noiseFreqBase ?? 420) + ratio * (profile.noiseFreqSpan ?? 0);
  const noiseGain = (profile.noiseMix ?? 0) * (0.08 + Math.min(1.1, ratio) * 0.92) * speedFade;
  return {
    ratio,
    freq,
    subFreq,
    filterFreq,
    gain,
    whineFreq,
    whineGain,
    noiseFreq,
    noiseGain,
    pulseIntervalSec,
  };
}

/** Compute footstep / hoof / paw trigger interval that tightens naturally with movement speed. */
export function resolveStepIntervalSec(
  profile: StepSoundProfile,
  speedAbs: number,
  maxSpeed: number,
): number {
  const safeMax = Math.max(3, maxSpeed);
  const norm = Math.max(0, Math.min(1, Math.abs(speedAbs) / safeMax));
  return Math.max(
    profile.minIntervalSec,
    profile.baseIntervalSec - (profile.baseIntervalSec - profile.minIntervalSec) * norm,
  );
}
