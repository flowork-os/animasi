import { WEAPON_MANIFESTS } from '../weapons/registry.generated.ts';
import { weaponManifestToSpec } from '../weapons/types.ts';

export type WeaponArchetype =
  | 'boulder_cannon'
  | 'crate_mortar'
  | 'sonic_pulse'
  | 'harpoon_rail'
  | 'twin_plasma'
  | 'water_cannon'
  | 'emp_burst'
  | 'heal_wave'
  | 'hay_launcher'
  | 'seismic_slam'
  | 'dual_mg'
  | 'heat_missile'
  | 'air_rocket'
  | 'laser_beam'
  | 'naval_cannon'
  | 'bazoka_blok'
  | 'lava_breath'
  | 'biker_smg'
  | 'sniper_rail'
  | 'energy_bolt'
  | 'katana_slash'
  | 'citizen_blaster'
  | 'star_nova_blaster'
  | 'tank_cannon'
  | 'monster_crush'
  | 'lantern_ember'
  | 'aurora_lance'
  | 'kitsune_orb'
  | 'svj_plasma'
  | 'amg_mortar'
  | 'raptor_baja_rocket'
  | 'abrams_apfsds'
  | 'leopard_l55'
  | 't90_atgm'
  | 'merkava_he';

export interface WeaponSpec {
  assetId: string;
  vehicleName: string;
  weaponId: WeaponArchetype;
  weaponName: string;
  shortDesc: string;
  hotkey: string;
  cooldownSec: number;
  speed: number;
  gravity: number;
  damage: number;
  knockback: number;
  blastRadius: number;
  ttlSec: number;
  color: string;
  muzzleOffsetY: number;
  muzzleOffsetForward: number;
  mode: 'projectile' | 'dual_projectile' | 'homing' | 'radial_wave' | 'beam' | 'water_stream' | 'melee_slash';
  effectKind: 'fire' | 'electric' | 'water' | 'heal' | 'kinetic' | 'sonic' | 'laser';
}

export const WEAPON_HOTKEY = 'E';

/**
 * Single Source of Truth: auto-built from isolated `src/weapons/<weaponId>/manifest.json` bundles.
 * Edit a weapon inside its own folder and run `npm run weapons:sync`.
 */
const builtVehicleWeapons: Record<string, WeaponSpec> = {};
for (const manifest of Object.values(WEAPON_MANIFESTS)) {
  if (manifest.id === 'energy_bolt' || manifest.id === 'sniper_rail') continue;
  builtVehicleWeapons[manifest.defaultOwner] = weaponManifestToSpec(manifest);
}

export const VEHICLE_WEAPONS: Record<string, WeaponSpec> = builtVehicleWeapons;

export const FALLBACK_WEAPON: WeaponSpec = weaponManifestToSpec(WEAPON_MANIFESTS.energy_bolt);

export const SNIPER_WEAPON: WeaponSpec = weaponManifestToSpec(WEAPON_MANIFESTS.sniper_rail);

export function getWeaponForAsset(assetId: string): WeaponSpec {
  return VEHICLE_WEAPONS[assetId] ?? FALLBACK_WEAPON;
}

export function getAllWeaponGuideEntries(): WeaponSpec[] {
  return Object.values(VEHICLE_WEAPONS);
}

export function getAllWeaponChoices(): WeaponSpec[] {
  return [...Object.values(VEHICLE_WEAPONS), SNIPER_WEAPON, FALLBACK_WEAPON];
}

export function getWeaponById(weaponId: string | undefined | null): WeaponSpec | null {
  if (!weaponId || weaponId === 'default') return null;
  if (SNIPER_WEAPON.weaponId === weaponId) return SNIPER_WEAPON;
  if (FALLBACK_WEAPON.weaponId === weaponId) return FALLBACK_WEAPON;
  return Object.values(VEHICLE_WEAPONS).find((w) => w.weaponId === weaponId) ?? null;
}

/**
 * Resolve effective weapon for any scene object (car, plane, ship, robot, roblox, etc.).
 * When an override weapon is chosen, preserve the host object's muzzle offsets so
 * projectiles always spawn cleanly in front of the carrier's nose/hand/barrel.
 */
export function getWeaponForObject(obj: {
  assetId: string;
  weaponOverride?: string | null;
}): WeaponSpec {
  const base = getWeaponForAsset(obj.assetId);
  const override = getWeaponById(obj.weaponOverride);
  if (!override) return base;
  if (override.weaponId === base.weaponId) return base;
  return {
    ...override,
    assetId: base.assetId,
    vehicleName: base.vehicleName,
    muzzleOffsetY: base.muzzleOffsetY,
    muzzleOffsetForward: base.muzzleOffsetForward,
  };
}

export function canFireWeapon(lastFiredAt: number, nowSec: number, spec: WeaponSpec): boolean {
  return nowSec - lastFiredAt >= spec.cooldownSec - 0.001;
}

export function getWeaponCooldownRatio(lastFiredAt: number, nowSec: number, spec: WeaponSpec): number {
  if (spec.cooldownSec <= 0) return 1;
  const elapsed = nowSec - lastFiredAt;
  return Math.max(0, Math.min(1, elapsed / spec.cooldownSec));
}

export interface SimpleVec3 {
  x: number;
  y: number;
  z: number;
}

/**
 * Forward direction in FLOW-ANIMATION matches Three.js vehicle convention:
 * heading forward = (-sin(yaw), 0, -cos(yaw)).
 */
export function computeWeaponSpawn(
  origin: SimpleVec3,
  yaw: number,
  pitch: number,
  spec: WeaponSpec,
  sideOffset = 0,
): { pos: SimpleVec3; vel: SimpleVec3; dir: SimpleVec3 } {
  const cp = Math.cos(pitch);
  const dirX = -Math.sin(yaw) * cp;
  const dirY = Math.sin(pitch) + (spec.gravity > 12 ? 0.24 : 0);
  const dirZ = -Math.cos(yaw) * cp;
  const len = Math.hypot(dirX, dirY, dirZ) || 1;
  const nx = dirX / len;
  const ny = dirY / len;
  const nz = dirZ / len;

  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  const pos: SimpleVec3 = {
    x: origin.x + -Math.sin(yaw) * spec.muzzleOffsetForward + rightX * sideOffset,
    y: origin.y + spec.muzzleOffsetY,
    z: origin.z + -Math.cos(yaw) * spec.muzzleOffsetForward + rightZ * sideOffset,
  };
  const vel: SimpleVec3 = {
    x: nx * spec.speed,
    y: ny * spec.speed,
    z: nz * spec.speed,
  };
  return { pos, vel, dir: { x: nx, y: ny, z: nz } };
}

export function findWeaponTargetInCone(
  origin: SimpleVec3,
  dir: SimpleVec3,
  candidates: { id: string; pos: SimpleVec3 }[],
  maxRange: number,
  minDot = 0.55,
): { id: string; pos: SimpleVec3; dist: number } | null {
  let best: { id: string; pos: SimpleVec3; dist: number } | null = null;
  let bestScore = Infinity;
  for (const c of candidates) {
    const dx = c.pos.x - origin.x;
    const dy = c.pos.y - origin.y;
    const dz = c.pos.z - origin.z;
    const dist = Math.hypot(dx, dy, dz);
    if (dist < 0.8 || dist > maxRange) continue;
    const dot = (dx * dir.x + dy * dir.y + dz * dir.z) / dist;
    if (dot < minDot) continue;
    const score = dist * (1.25 - dot * 0.5);
    if (score < bestScore) {
      bestScore = score;
      best = { id: c.id, pos: c.pos, dist };
    }
  }
  return best;
}

export function stepProjectileMotion(
  pos: SimpleVec3,
  vel: SimpleVec3,
  gravity: number,
  dt: number,
  homingTarget: SimpleVec3 | null = null,
  turnRate = 5.5,
): { pos: SimpleVec3; vel: SimpleVec3 } {
  let vx = vel.x;
  let vy = vel.y - gravity * dt;
  let vz = vel.z;

  if (homingTarget) {
    const spd = Math.hypot(vx, vy, vz) || 1;
    const dx = homingTarget.x - pos.x;
    const dy = homingTarget.y + 1.0 - pos.y;
    const dz = homingTarget.z - pos.z;
    const dLen = Math.hypot(dx, dy, dz) || 1;
    const blend = Math.min(1, turnRate * dt);
    const nx = (vx / spd) * (1 - blend) + (dx / dLen) * blend;
    const ny = (vy / spd) * (1 - blend) + (dy / dLen) * blend;
    const nz = (vz / spd) * (1 - blend) + (dz / dLen) * blend;
    const nLen = Math.hypot(nx, ny, nz) || 1;
    vx = (nx / nLen) * spd;
    vy = (ny / nLen) * spd;
    vz = (nz / nLen) * spd;
  }

  return {
    pos: { x: pos.x + vx * dt, y: pos.y + vy * dt, z: pos.z + vz * dt },
    vel: { x: vx, y: vy, z: vz },
  };
}
