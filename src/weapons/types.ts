import type { WeaponArchetype, WeaponSpec } from '../sim/weapons.ts';
import type { WeaponFireVisualKind } from '../sim/weaponVisuals.ts';

export type WeaponExplosionPreset =
  | 'heavy_shell_plume'
  | 'magma_inferno'
  | 'missile_blast'
  | 'shockwave_ring'
  | 'electric_burst'
  | 'slash_flare'
  | 'laser_burn'
  | 'water_splash'
  | 'heal_aura'
  | 'small_spark';

export interface WeaponStatsConfig {
  cooldownSec: number;
  speed: number;
  gravity: number;
  damage: number;
  knockback: number;
  blastRadius: number;
  ttlSec: number;
}

export interface WeaponVisualConfig {
  visualKind: WeaponFireVisualKind;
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
}

export interface WeaponExplosionConfig {
  preset: WeaponExplosionPreset;
  heavyExplosion: boolean;
  impactFlameScale: number;
  impactSparkCount: number;
  waveColor: string;
  waveInnerColor: string;
  screenShake: number;
  scorchMark: boolean;
  durationSec: number;
}

export interface WeaponAudioConfig {
  fire: string | null;
  explosion: string | null;
  impact: string | null;
  volume: number;
}

export interface WeaponAudioUrls {
  fire: string | null;
  explosion: string | null;
  impact: string | null;
  volume: number;
}

export interface WeaponManifest {
  schemaVersion: 1;
  id: WeaponArchetype;
  defaultOwner: string;
  vehicleName: string;
  name: string;
  shortDesc: string;
  hotkey: string;
  color: string;
  muzzleOffsetY: number;
  muzzleOffsetForward: number;
  mode: WeaponSpec['mode'];
  effectKind: WeaponSpec['effectKind'];
  stats: WeaponStatsConfig;
  visual: WeaponVisualConfig;
  explosion: WeaponExplosionConfig;
  audio: WeaponAudioConfig;
}

export function weaponManifestToSpec(manifest: WeaponManifest): WeaponSpec {
  return {
    assetId: manifest.defaultOwner,
    vehicleName: manifest.vehicleName,
    weaponId: manifest.id,
    weaponName: manifest.name,
    shortDesc: manifest.shortDesc,
    hotkey: manifest.hotkey,
    cooldownSec: manifest.stats.cooldownSec,
    speed: manifest.stats.speed,
    gravity: manifest.stats.gravity,
    damage: manifest.stats.damage,
    knockback: manifest.stats.knockback,
    blastRadius: manifest.stats.blastRadius,
    ttlSec: manifest.stats.ttlSec,
    color: manifest.color,
    muzzleOffsetY: manifest.muzzleOffsetY,
    muzzleOffsetForward: manifest.muzzleOffsetForward,
    mode: manifest.mode,
    effectKind: manifest.effectKind,
  };
}
