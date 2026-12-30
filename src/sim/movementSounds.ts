export interface VehicleMovementSoundProfile {
  kind: 'jet' | 'heli' | 'prop' | 'tank' | 'truck' | 'tractor' | 'car' | 'boat' | 'foot';
  oscType: OscillatorType;
  subOscType: OscillatorType;
  filterQ: number;
  noiseQ: number;
  sirenKind: 'none' | 'police' | 'fire' | 'ambulance';
  pulseKind: 'none' | 'heli_blade' | 'prop_beat' | 'diesel_chug' | 'tank_clank' | 'boat_wake' | 'air_brake' | 'rotor';
  baseFreq: number;
  maxFreq: number;
  baseFilterFreq: number;
  maxFilterFreq: number;
  subRatio?: number;
  gainScale?: number;
  whineFreqBase?: number;
  sirenLoHz?: number;
  sirenHiHz?: number;
  sirenStyle?: 'wail' | 'yelp' | 'hi_lo' | 'horn' | string;
}

export interface StepSoundProfile {
  kind: 'heavy' | 'robot' | 'ninja' | 'soft' | 'animal' | 'default';
  style: 'footstep' | 'horse_gallop' | 'heavy_stomp' | 'robot_servo' | 'soft_paw';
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
  intervalBaseSec: number;
  baseIntervalSec?: number;
}

export function resolveStepSoundProfile(assetId: string | null | undefined): StepSoundProfile | null {
  const id = typeof assetId === 'string' ? assetId : '';
  if (id === 'monster_titan') {
    return { kind: 'heavy', style: 'heavy_stomp', bodyType: 'sine', bodyFreq: 95, bodyFreqEnd: 32, bodyDurSec: 0.22, bodyGain: 0.42, noiseFreq: 180, noiseQ: 1.2, noiseDurSec: 0.14, noiseGain: 0.24, intervalBaseSec: 0.62, baseIntervalSec: 0.62 };
  }
  if (id === 'robot_unit') {
    return { kind: 'robot', style: 'robot_servo', bodyType: 'square', bodyFreq: 160, bodyFreqEnd: 80, bodyDurSec: 0.08, bodyGain: 0.18, accentType: 'triangle', accentFreq: 420, accentFreqEnd: 280, accentDurSec: 0.05, accentGain: 0.09, noiseFreq: 680, noiseQ: 2.2, noiseDurSec: 0.05, noiseGain: 0.08, intervalBaseSec: 0.45, baseIntervalSec: 0.45 };
  }
  if (id === 'ninja_unit' || id === 'siluman_rubah') {
    return { kind: 'ninja', style: 'soft_paw', bodyType: 'triangle', bodyFreq: 210, bodyFreqEnd: 95, bodyDurSec: 0.05, bodyGain: 0.12, noiseFreq: 950, noiseQ: 1.5, noiseDurSec: 0.04, noiseGain: 0.09, intervalBaseSec: 0.28, baseIntervalSec: 0.28 };
  }
  if (id === 'horse') {
    return { kind: 'animal', style: 'horse_gallop', bodyType: 'triangle', bodyFreq: 210, bodyFreqEnd: 95, bodyDurSec: 0.06, bodyGain: 0.22, noiseFreq: 480, noiseQ: 1.8, noiseDurSec: 0.045, noiseGain: 0.11, intervalBaseSec: 0.36, baseIntervalSec: 0.36 };
  }
  if (id === 'cow' || id === 'elephant' || id === 'dog' || id === 'cat' || id === 'sheep') {
    return { kind: 'animal', style: 'soft_paw', bodyType: 'triangle', bodyFreq: 145, bodyFreqEnd: 62, bodyDurSec: 0.07, bodyGain: 0.18, noiseFreq: 380, noiseQ: 1.4, noiseDurSec: 0.05, noiseGain: 0.08, intervalBaseSec: 0.34, baseIntervalSec: 0.34 };
  }
  return { kind: 'default', style: 'footstep', bodyType: 'triangle', bodyFreq: 130, bodyFreqEnd: 58, bodyDurSec: 0.08, bodyGain: 0.18, noiseFreq: 420, noiseQ: 1.3, noiseDurSec: 0.055, noiseGain: 0.09, intervalBaseSec: 0.42, baseIntervalSec: 0.42 };
}

export function resolveStepIntervalSec(
  profileOrSpeed: StepSoundProfile | number,
  speedAbsOrProfile: number | StepSoundProfile | string = 'default',
  maxSpeed = 10,
): number {
  const isFirstObj = typeof profileOrSpeed === 'object' && profileOrSpeed !== null;
  const spd = Math.max(0.5, Math.abs(isFirstObj ? Number(speedAbsOrProfile) || 1 : (profileOrSpeed as number)));
  const base = isFirstObj
    ? profileOrSpeed.intervalBaseSec
    : typeof speedAbsOrProfile === 'object' && speedAbsOrProfile !== null
      ? speedAbsOrProfile.intervalBaseSec
      : 0.42;
  const norm = Math.max(0.3, Math.min(1.6, spd / Math.max(3, maxSpeed * 0.5)));
  return Math.max(0.16, Math.min(0.75, base / norm));
}

export function resolveVehicleMovementSound(
  assetId: string | null | undefined,
  _soundClass?: string,
): VehicleMovementSoundProfile {
  const id = typeof assetId === 'string' ? assetId : '';
  if (id === 'light_jet') {
    return { kind: 'jet', oscType: 'sawtooth', subOscType: 'triangle', filterQ: 2.2, noiseQ: 1.4, sirenKind: 'none', pulseKind: 'none', baseFreq: 180, maxFreq: 420, baseFilterFreq: 600, maxFilterFreq: 2400 };
  }
  if (id === 'helicopter') {
    return { kind: 'heli', oscType: 'triangle', subOscType: 'sine', filterQ: 1.4, noiseQ: 1.8, sirenKind: 'none', pulseKind: 'heli_blade', baseFreq: 65, maxFreq: 130, baseFilterFreq: 280, maxFilterFreq: 950 };
  }
  if (id === 'prop_plane') {
    return { kind: 'prop', oscType: 'sawtooth', subOscType: 'square', filterQ: 1.8, noiseQ: 1.2, sirenKind: 'none', pulseKind: 'prop_beat', baseFreq: 78, maxFreq: 185, baseFilterFreq: 320, maxFilterFreq: 1200 };
  }
  if (id.startsWith('tank_')) {
    return { kind: 'tank', oscType: 'sawtooth', subOscType: 'square', filterQ: 2.5, noiseQ: 2.0, sirenKind: 'none', pulseKind: 'tank_clank', baseFreq: 38, maxFreq: 92, baseFilterFreq: 200, maxFilterFreq: 720 };
  }
  if (id.includes('tractor')) {
    return { kind: 'tractor', oscType: 'sawtooth', subOscType: 'square', filterQ: 2.2, noiseQ: 1.5, sirenKind: 'none', pulseKind: 'diesel_chug', baseFreq: 34, maxFreq: 86, baseFilterFreq: 180, maxFilterFreq: 640 };
  }
  if (id === 'police_car') {
    return { kind: 'car', oscType: 'sawtooth', subOscType: 'triangle', filterQ: 1.8, noiseQ: 1.1, sirenKind: 'police', pulseKind: 'none', baseFreq: 62, maxFreq: 195, baseFilterFreq: 280, maxFilterFreq: 1400 };
  }
  if (id === 'fire_truck') {
    return { kind: 'truck', oscType: 'sawtooth', subOscType: 'square', filterQ: 2.0, noiseQ: 1.3, sirenKind: 'fire', pulseKind: 'none', baseFreq: 46, maxFreq: 122, baseFilterFreq: 220, maxFilterFreq: 900 };
  }
  if (id === 'ambulance') {
    return { kind: 'truck', oscType: 'sawtooth', subOscType: 'triangle', filterQ: 1.7, noiseQ: 1.1, sirenKind: 'ambulance', pulseKind: 'none', baseFreq: 54, maxFreq: 148, baseFilterFreq: 260, maxFilterFreq: 1050 };
  }
  if (id.includes('truck') || id.includes('bus')) {
    return { kind: 'truck', oscType: 'sawtooth', subOscType: 'square', filterQ: 2.0, noiseQ: 1.3, sirenKind: 'none', pulseKind: 'diesel_chug', baseFreq: 44, maxFreq: 118, baseFilterFreq: 210, maxFilterFreq: 840 };
  }
  if (id === 'kapal_laut') {
    return { kind: 'boat', oscType: 'triangle', subOscType: 'sine', filterQ: 1.3, noiseQ: 1.0, sirenKind: 'none', pulseKind: 'boat_wake', baseFreq: 48, maxFreq: 105, baseFilterFreq: 220, maxFilterFreq: 780 };
  }
  if (id === 'citizen' || id === 'roblox_avatar' || id === 'ninja_unit' || id === 'robot_unit' || id === 'monster_titan') {
    return { kind: 'foot', oscType: 'sine', subOscType: 'sine', filterQ: 1.0, noiseQ: 1.0, sirenKind: 'none', pulseKind: 'none', baseFreq: 0, maxFreq: 0, baseFilterFreq: 200, maxFilterFreq: 200 };
  }
  return { kind: 'car', oscType: 'sawtooth', subOscType: 'triangle', filterQ: 1.7, noiseQ: 1.1, sirenKind: 'none', pulseKind: 'none', baseFreq: 58, maxFreq: 185, baseFilterFreq: 270, maxFilterFreq: 1380 };
}

export function computeVehicleAudioParams(
  profileOrSpeed: VehicleMovementSoundProfile | number,
  speedKmhOrMax = 120,
  _isIdleOrActive?: number | boolean,
): {
  rpmNorm: number;
  ratio: number;
  pitchMult: number;
  gainMult: number;
  freq: number;
  subFreq: number;
  filterFreq: number;
  gain: number;
  whineGain: number;
  whineFreq: number;
  noiseGain: number;
  noiseFreq: number;
  pulseIntervalSec: number;
} {
  const isObj = typeof profileOrSpeed === 'object' && profileOrSpeed !== null;
  const prof = isObj ? profileOrSpeed : resolveVehicleMovementSound('sport_car');
  const spd = isObj ? speedKmhOrMax : (profileOrSpeed as number);
  const maxSpd = isObj ? 120 : Math.max(10, speedKmhOrMax);
  const ratio = Math.max(0, Math.min(1, Math.abs(spd) / maxSpd));
  const freq = prof.baseFreq + (prof.maxFreq - prof.baseFreq) * ratio;
  const filterFreq = prof.baseFilterFreq + (prof.maxFilterFreq - prof.baseFilterFreq) * ratio;
  return {
    rpmNorm: ratio,
    ratio,
    pitchMult: 0.72 + ratio * 1.15,
    gainMult: 0.28 + ratio * 0.72,
    freq,
    subFreq: freq * 0.5,
    filterFreq,
    gain: prof.kind === 'foot' ? 0 : 0.14 + ratio * 0.22,
    whineGain: prof.kind === 'jet' ? 0.12 + ratio * 0.24 : prof.kind === 'car' ? ratio * 0.06 : 0,
    whineFreq: 380 + ratio * 1200,
    noiseGain: prof.kind === 'jet' || prof.kind === 'heli' || prof.kind === 'boat' ? 0.08 + ratio * 0.18 : 0.02 + ratio * 0.06,
    noiseFreq: 320 + ratio * 950,
    pulseIntervalSec: Math.max(0.06, 0.28 - ratio * 0.18),
  };
}
