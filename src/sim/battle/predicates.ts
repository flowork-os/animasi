import type { SceneObject } from '../types.ts';

export function isRobloxCharacter(obj: Pick<SceneObject, 'assetId'> | null | undefined): boolean {
  return obj?.assetId === 'roblox_avatar';
}

export function isNinjaAsset(obj: Pick<SceneObject, 'assetId'> | null | undefined): boolean {
  return obj?.assetId === 'ninja_unit';
}

export function isRoboCopAsset(obj: Pick<SceneObject, 'assetId'> | null | undefined): boolean {
  return obj?.assetId === 'robot_unit';
}

export function isSuperheroAsset(obj: Pick<SceneObject, 'assetId'> | null | undefined): boolean {
  return obj?.assetId === 'citizen';
}

export function isSatriaBintangAsset(obj: Pick<SceneObject, 'assetId'> | null | undefined): boolean {
  return obj?.assetId === 'satria_bintang';
}

export function isNaturalNightHeroAsset(obj: Pick<SceneObject, 'assetId'> | null | undefined): boolean {
  return (
    obj?.assetId === 'penjaga_lampion' ||
    obj?.assetId === 'penjelajah_aurora' ||
    obj?.assetId === 'siluman_rubah'
  );
}

export function isHeroCharacter(obj: Pick<SceneObject, 'assetId'> | null | undefined): boolean {
  return (
    isRobloxCharacter(obj) ||
    isNinjaAsset(obj) ||
    isRoboCopAsset(obj) ||
    isSuperheroAsset(obj) ||
    isSatriaBintangAsset(obj) ||
    isNaturalNightHeroAsset(obj)
  );
}

export function isMonsterAsset(obj: Pick<SceneObject, 'assetId'> | null | undefined): boolean {
  return obj?.assetId === 'monster_titan';
}

export function isGankMotorAsset(obj: Pick<SceneObject, 'assetId'> | null | undefined): boolean {
  return obj?.assetId === 'gank_motor';
}

export function isBattleCombatant(
  obj: Pick<SceneObject, 'assetId' | 'battleTeam'> | null | undefined,
): boolean {
  return (
    isHeroCharacter(obj) ||
    isMonsterAsset(obj) ||
    isGankMotorAsset(obj) ||
    obj?.battleTeam === 'enemy' ||
    obj?.battleTeam === 'hero'
  );
}

/** True for any character, vehicle, or aircraft eligible to lead Mode Tempur (Vehicle Battle + Hero Battle). */
export function canBeBattleHero(
  obj: Pick<SceneObject, 'assetId' | 'interaction'> | null | undefined,
): boolean {
  if (!obj) return false;
  return (
    isBattleCombatant(obj) ||
    obj.interaction === 'character' ||
    obj.interaction === 'vehicle' ||
    obj.interaction === 'aircraft'
  );
}
