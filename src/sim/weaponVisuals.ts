import type { WeaponArchetype } from './weapons.ts';
import { WEAPON_MANIFESTS } from '../weapons/registry.generated.ts';

export type WeaponFireVisualKind =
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

export interface WeaponFireProfile {
  weaponId: WeaponArchetype;
  visualKind: WeaponFireVisualKind;
  /** True when the projectile replaces any plain sphere/orb/bolt with a roaring multi-layered fireball */
  isFireball: boolean;
  /** Hot inner flame/core color */
  coreColor: string;
  /** Vivid outer roaring flame shell color */
  flameColor: string;
  /** Secondary ember / tail / shockwave color */
  emberColor: string;
  /** Smoke / soot trail color */
  smokeColor: string;
  /** Scale multiplier for the projectile group */
  scale: number;
  /** Trailing flame cone length multiplier */
  tailLength: number;
  /** Glow halo sprite size multiplier */
  glowSize: number;
  /** Muzzle flame intensity (always > 0 so every weapon has visible fire FX) */
  muzzleFlameIntensity: number;
  /** Muzzle flame spread radius */
  muzzleFlameSpread: number;
  /** Muzzle ember/spark count */
  muzzleSparkCount: number;
  /** Per-frame probability of emitting trail flame while flying */
  trailFlameChance: number;
  /** Trail flame intensity */
  trailFlameIntensity: number;
  /** Per-frame probability of emitting trail smoke while flying */
  trailSmokeChance: number;
  /** Per-frame probability of shedding glowing embers while flying */
  trailEmberChance: number;
  /** True when impact triggers full volumetric explosion plume */
  heavyExplosion: boolean;
  /** Impact fire burst scale (used when heavyExplosion is false or to augment flame) */
  impactFlameScale: number;
  /** Impact ember count */
  impactSparkCount: number;
  /** Fiery shockwave ring color on fire/impact */
  waveColor: string;
  /** Secondary inner shockwave heat ring color */
  waveInnerColor: string;
}

/**
 * Single Source of Truth: derived directly from isolated `src/weapons/<weaponId>/manifest.json` bundles.
 * Edit a weapon's visual/explosion config in its own folder and run `npm run weapons:sync`.
 */
const FIRE_PROFILES = Object.fromEntries(
  Object.values(WEAPON_MANIFESTS).map((m) => [
    m.id,
    {
      weaponId: m.id,
      visualKind: m.visual.visualKind,
      isFireball: m.visual.isFireball,
      coreColor: m.visual.coreColor,
      flameColor: m.visual.flameColor,
      emberColor: m.visual.emberColor,
      smokeColor: m.visual.smokeColor,
      scale: m.visual.scale,
      tailLength: m.visual.tailLength,
      glowSize: m.visual.glowSize,
      muzzleFlameIntensity: m.visual.muzzleFlameIntensity,
      muzzleFlameSpread: m.visual.muzzleFlameSpread,
      muzzleSparkCount: m.visual.muzzleSparkCount,
      trailFlameChance: m.visual.trailFlameChance,
      trailFlameIntensity: m.visual.trailFlameIntensity,
      trailSmokeChance: m.visual.trailSmokeChance,
      trailEmberChance: m.visual.trailEmberChance,
      heavyExplosion: m.explosion.heavyExplosion,
      impactFlameScale: m.explosion.impactFlameScale,
      impactSparkCount: m.explosion.impactSparkCount,
      waveColor: m.explosion.waveColor,
      waveInnerColor: m.explosion.waveInnerColor,
    } satisfies WeaponFireProfile,
  ]),
) as Record<WeaponArchetype, WeaponFireProfile>;

export function getWeaponFireProfile(weaponId: WeaponArchetype): WeaponFireProfile {
  return FIRE_PROFILES[weaponId] ?? FIRE_PROFILES.energy_bolt;
}

export function getAllWeaponFireProfiles(): WeaponFireProfile[] {
  return Object.values(FIRE_PROFILES);
}

/**
 * Returns true for weapons whose old geometry looked like a plain sphere/ball/orb
 * and is now replaced with a roaring multi-layered fireball.
 */
export function isFireballWeapon(weaponId: WeaponArchetype): boolean {
  return getWeaponFireProfile(weaponId).isFireball;
}
