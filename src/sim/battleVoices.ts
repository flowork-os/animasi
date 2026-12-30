import type { WeaponAudioKind, WeaponLayerSpec } from './battleVoices/types.ts';
import { getBallisticWeaponSpec } from './battleVoices/weaponSpecsBallistic.ts';
import { getEnergyAndSupportWeaponSpec } from './battleVoices/weaponSpecsEnergy.ts';

export * from './battleVoices/types.ts';
export * from './battleVoices/vocals.ts';

export function getWeaponLayerSpec(kind: WeaponAudioKind): WeaponLayerSpec {
  return getBallisticWeaponSpec(kind) ?? getEnergyAndSupportWeaponSpec(kind);
}
