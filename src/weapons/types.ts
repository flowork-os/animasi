export interface WeaponAudioUrls {
  fire: string | null;
  explosion: string | null;
  impact: string | null;
  volume: number;
}

export interface WeaponManifest {
  schemaVersion: 1;
  id: string;
  defaultOwner: string;
  vehicleName: string;
  name: string;
  shortDesc: string;
  hotkey: string;
  color: string;
  muzzleOffsetY: number;
  muzzleOffsetForward: number;
  mode: 'projectile' | 'dual_projectile' | 'homing' | 'radial_wave' | 'beam' | 'water_stream' | 'melee_slash';
  effectKind: 'fire' | 'electric' | 'water' | 'heal' | 'kinetic' | 'sonic' | 'laser';
  stats: {
    cooldownSec: number;
    speed: number;
    gravity: number;
    damage: number;
    knockback: number;
    blastRadius: number;
    ttlSec: number;
  };
  visual: {
    visualKind: string;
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
  };
  explosion: {
    preset: string;
    heavyExplosion: boolean;
    impactFlameScale: number;
    impactSparkCount: number;
    waveColor: string;
    waveInnerColor: string;
    screenShake: number;
    scorchMark: boolean;
    durationSec: number;
  };
  audio: {
    fire: string | null;
    explosion: string | null;
    impact: string | null;
    volume: number;
  };
}
