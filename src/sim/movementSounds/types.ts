import type { EngineSoundClass } from '../types.ts';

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
