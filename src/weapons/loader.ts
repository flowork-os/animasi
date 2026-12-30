import { WEAPON_AUDIO_URLS } from './registry.generated.ts';
import type { WeaponAudioUrls } from './types.ts';

const EMPTY_AUDIO: WeaponAudioUrls = {
  fire: null,
  explosion: null,
  impact: null,
  volume: 0.75,
};

export function getWeaponAudioUrls(weaponId: string): WeaponAudioUrls {
  const map = WEAPON_AUDIO_URLS as Readonly<Record<string, WeaponAudioUrls | undefined>>;
  return map[weaponId] ?? EMPTY_AUDIO;
}

export function getUniqueWeaponAudioUrlsToPreload(): string[] {
  const urls = new Set<string>();
  const map = WEAPON_AUDIO_URLS as Readonly<Record<string, WeaponAudioUrls | undefined>>;
  for (const entry of Object.values(map)) {
    if (!entry) continue;
    if (entry.fire) urls.add(entry.fire);
    if (entry.explosion) urls.add(entry.explosion);
    if (entry.impact) urls.add(entry.impact);
  }
  return [...urls];
}
