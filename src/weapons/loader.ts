import type { WeaponArchetype, WeaponSpec } from '../sim/weapons.ts';
import type { WeaponFireProfile } from '../sim/weaponVisuals.ts';
import type { WeaponAudioUrls, WeaponExplosionConfig, WeaponManifest } from './types.ts';
import { weaponManifestToSpec } from './types.ts';
import { WEAPON_AUDIO_URLS, WEAPON_IDS, WEAPON_MANIFESTS } from './registry.generated.ts';

export function listWeaponIds(): readonly WeaponArchetype[] {
  return WEAPON_IDS;
}

export function hasWeaponBundle(weaponId: string): weaponId is WeaponArchetype {
  return Object.prototype.hasOwnProperty.call(WEAPON_MANIFESTS, weaponId);
}

export function getWeaponManifest(weaponId: string): WeaponManifest | null {
  return hasWeaponBundle(weaponId) ? WEAPON_MANIFESTS[weaponId] : null;
}

export function getWeaponExplosionConfig(weaponId: string): WeaponExplosionConfig | null {
  return getWeaponManifest(weaponId)?.explosion ?? null;
}

export function getWeaponAudioUrls(weaponId: string): WeaponAudioUrls | null {
  return hasWeaponBundle(weaponId) ? WEAPON_AUDIO_URLS[weaponId] : null;
}

export function getWeaponSpecFromBundle(weaponId: string): WeaponSpec | null {
  const m = getWeaponManifest(weaponId);
  return m ? weaponManifestToSpec(m) : null;
}

export function getWeaponFireProfileFromBundle(weaponId: string): WeaponFireProfile | null {
  const m = getWeaponManifest(weaponId);
  if (!m) return null;
  return {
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
  };
}

export function getUniqueWeaponAudioUrlsToPreload(): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const id of WEAPON_IDS) {
    const a = WEAPON_AUDIO_URLS[id];
    if (!a) continue;
    for (const slot of ['fire', 'explosion', 'impact'] as const) {
      const url = a[slot];
      if (typeof url === 'string' && url.length > 0 && !seen.has(url)) {
        seen.add(url);
        urls.push(url);
      }
    }
  }
  return urls;
}

