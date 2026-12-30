import { getWeaponById, type WeaponArchetype } from './weapons.ts';

export interface WeaponFireProfile {
  visualKind:
    | 'fireball'
    | 'inferno_rocket'
    | 'fire_shell'
    | 'fire_crate'
    | 'fire_harpoon'
    | 'fire_bolt'
    | 'fire_wave'
    | 'fire_beam'
    | 'fire_slash'
    | 'fire_stream';
  isFireball: boolean;
  coreColor: string;
  flameColor: string;
  emberColor: string;
  smokeColor: string;
  scale: number;
  tailLength: number;
  glowSize: number;
  muzzleFlameIntensity: number;
  muzzleFlameSpread: number;
  muzzleSparkCount: number;
  trailFlameChance: number;
  trailFlameIntensity: number;
  trailSmokeChance: number;
  trailEmberChance: number;
  heavyExplosion: boolean;
  impactFlameScale: number;
  impactSparkCount: number;
  waveColor: string;
  waveInnerColor: string;
  screenShake: number;
}

const DEFAULT_PROFILE: WeaponFireProfile = {
  visualKind: 'fireball',
  isFireball: true,
  coreColor: '#fff5b0',
  flameColor: '#ff5a00',
  emberColor: '#ff9500',
  smokeColor: '#2a1a14',
  scale: 1.0,
  tailLength: 1.35,
  glowSize: 2.6,
  muzzleFlameIntensity: 1.0,
  muzzleFlameSpread: 0.9,
  muzzleSparkCount: 10,
  trailFlameChance: 0.85,
  trailFlameIntensity: 0.85,
  trailSmokeChance: 0.45,
  trailEmberChance: 0.65,
  heavyExplosion: false,
  impactFlameScale: 1.2,
  impactSparkCount: 16,
  waveColor: '#ff5500',
  waveInnerColor: '#fef08a',
  screenShake: 0.35,
};

const OVERRIDES: Partial<Record<WeaponArchetype, Partial<WeaponFireProfile>>> = {
  boulder_cannon: { visualKind: 'fireball', isFireball: true, scale: 1.25, tailLength: 1.75, heavyExplosion: true, impactFlameScale: 1.5, screenShake: 0.55 },
  crate_mortar: { visualKind: 'fire_crate', isFireball: false, scale: 1.1, tailLength: 1.4, heavyExplosion: true, impactFlameScale: 1.65, screenShake: 0.6 },
  sonic_pulse: { visualKind: 'fire_wave', isFireball: false, waveColor: '#fb923c', screenShake: 0.5 },
  harpoon_rail: { visualKind: 'fire_harpoon', isFireball: false, coreColor: '#fef08a', scale: 1.0, tailLength: 1.6 },
  twin_plasma: { visualKind: 'fire_bolt', isFireball: false, scale: 0.82, tailLength: 1.2 },
  water_cannon: { visualKind: 'fire_stream', isFireball: false, coreColor: '#bae6fd', flameColor: '#38bdf8', emberColor: '#7dd3fc', smokeColor: '#e0f2fe', waveColor: '#38bdf8', screenShake: 0.1 },
  emp_burst: { visualKind: 'fire_wave', isFireball: false, flameColor: '#38bdf8', waveColor: '#38bdf8', screenShake: 0.45 },
  heal_wave: { visualKind: 'fire_wave', isFireball: false, flameColor: '#34d399', waveColor: '#34d399', waveInnerColor: '#d1fae5', screenShake: 0.08 },
  biker_smg: { visualKind: 'fire_bolt', isFireball: false, scale: 0.72, tailLength: 1.05 },
  tank_cannon: { visualKind: 'fireball', isFireball: true, scale: 1.45, tailLength: 2.0, heavyExplosion: true, impactFlameScale: 2.1, impactSparkCount: 28, screenShake: 0.85 },
  monster_crush: { visualKind: 'fire_wave', isFireball: false, heavyExplosion: true, impactFlameScale: 1.8, screenShake: 0.75 },
  svj_plasma: { visualKind: 'fire_bolt', isFireball: false, scale: 0.9, tailLength: 1.35 },
  amg_mortar: { visualKind: 'fire_shell', isFireball: false, scale: 1.15, heavyExplosion: true, impactFlameScale: 1.65 },
  raptor_baja_rocket: { visualKind: 'inferno_rocket', isFireball: false, scale: 1.15, tailLength: 1.85, heavyExplosion: true, impactFlameScale: 1.75 },
  hay_launcher: { visualKind: 'fireball', isFireball: true, scale: 1.05, tailLength: 1.5 },
  seismic_slam: { visualKind: 'fire_wave', isFireball: false, heavyExplosion: true, screenShake: 0.7 },
  naval_cannon: { visualKind: 'fireball', isFireball: true, scale: 1.3, tailLength: 1.75, heavyExplosion: true, impactFlameScale: 1.75 },
  dual_mg: { visualKind: 'fire_bolt', isFireball: false, scale: 0.65, tailLength: 1.0 },
  heat_missile: { visualKind: 'inferno_rocket', isFireball: false, scale: 1.2, tailLength: 2.0, heavyExplosion: true, impactFlameScale: 1.85 },
  air_rocket: { visualKind: 'inferno_rocket', isFireball: false, scale: 1.05, tailLength: 1.7, heavyExplosion: true, impactFlameScale: 1.55 },
  laser_beam: { visualKind: 'fire_beam', isFireball: false, impactFlameScale: 1.4 },
  bazoka_blok: { visualKind: 'inferno_rocket', isFireball: false, scale: 1.3, tailLength: 2.0, heavyExplosion: true, impactFlameScale: 2.0, impactSparkCount: 26, screenShake: 0.8 },
  lava_breath: { visualKind: 'fireball', isFireball: true, scale: 1.65, tailLength: 2.2, heavyExplosion: true, impactFlameScale: 2.3, impactSparkCount: 30, screenShake: 0.9 },
  katana_slash: { visualKind: 'fire_slash', isFireball: false, impactFlameScale: 1.45, screenShake: 0.45 },
  citizen_blaster: { visualKind: 'fire_bolt', isFireball: false, coreColor: '#fef08a', flameColor: '#f59e0b', scale: 0.95 },
  star_nova_blaster: { visualKind: 'fire_bolt', isFireball: false, coreColor: '#fffbeb', flameColor: '#facc15', scale: 0.92 },
  lantern_ember: { visualKind: 'fireball', isFireball: true, scale: 1.12, tailLength: 1.8 },
  aurora_lance: { visualKind: 'fire_harpoon', isFireball: false, coreColor: '#fef08a', flameColor: '#fb923c', scale: 1.05, tailLength: 1.65 },
  kitsune_orb: { visualKind: 'fireball', isFireball: true, scale: 0.96, tailLength: 1.55 },
  sniper_rail: { visualKind: 'fire_beam', isFireball: false, heavyExplosion: true, impactFlameScale: 1.75, screenShake: 0.7 },
};

export function getWeaponFireProfile(weaponId: string | WeaponArchetype): WeaponFireProfile {
  const spec = getWeaponById(weaponId);
  const ov = OVERRIDES[spec.weaponId];
  return {
    ...DEFAULT_PROFILE,
    flameColor: spec.color || DEFAULT_PROFILE.flameColor,
    waveColor: spec.color || DEFAULT_PROFILE.waveColor,
    ...ov,
  };
}
