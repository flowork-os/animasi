export type WeaponArchetype =
  | 'boulder_cannon'
  | 'crate_mortar'
  | 'sonic_pulse'
  | 'harpoon_rail'
  | 'twin_plasma'
  | 'water_cannon'
  | 'emp_burst'
  | 'heal_wave'
  | 'biker_smg'
  | 'tank_cannon'
  | 'monster_crush'
  | 'svj_plasma'
  | 'amg_mortar'
  | 'raptor_baja_rocket'
  | 'hay_launcher'
  | 'seismic_slam'
  | 'naval_cannon'
  | 'dual_mg'
  | 'heat_missile'
  | 'air_rocket'
  | 'laser_beam'
  | 'bazoka_blok'
  | 'lava_breath'
  | 'katana_slash'
  | 'citizen_blaster'
  | 'star_nova_blaster'
  | 'lantern_ember'
  | 'aurora_lance'
  | 'kitsune_orb'
  | 'sniper_rail'
  | 'energy_bolt'
  | 'abrams_apfsds'
  | 'leopard_l55'
  | 'merkava_he'
  | 't90_atgm';

export type WeaponFireMode =
  | 'projectile'
  | 'dual_projectile'
  | 'homing'
  | 'radial_wave'
  | 'beam'
  | 'water_stream'
  | 'melee_slash';

export type WeaponEffectKind =
  | 'fire'
  | 'electric'
  | 'water'
  | 'heal'
  | 'kinetic'
  | 'sonic'
  | 'laser';

export interface WeaponSpec {
  weaponId: WeaponArchetype;
  id: WeaponArchetype;
  defaultOwner: string;
  assetId?: string;
  vehicleName: string;
  name: string;
  weaponName: string;
  shortDesc: string;
  hotkey: string;
  color: string;
  mode: WeaponFireMode;
  effectKind: WeaponEffectKind;
  cooldownSec: number;
  speed: number;
  gravity: number;
  damage: number;
  knockback: number;
  blastRadius: number;
  ttlSec: number;
  muzzleOffsetY: number;
  muzzleOffsetForward: number;
}

export const WEAPON_HOTKEY = 'F';
