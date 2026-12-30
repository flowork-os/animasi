import type { SceneObject } from './types.ts';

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
  | 'energy_bolt';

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
  vehicleName: string;
  name: string;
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

function w(
  id: WeaponArchetype,
  defaultOwner: string,
  vehicleName: string,
  name: string,
  shortDesc: string,
  mode: WeaponFireMode,
  effectKind: WeaponEffectKind,
  cooldownSec: number,
  damage: number,
  blastRadius: number,
  speed: number,
  gravity: number,
  knockback: number,
  color: string,
  muzzleOffsetY = 1.6,
  muzzleOffsetForward = 2.6,
): WeaponSpec {
  return {
    weaponId: id,
    id,
    defaultOwner,
    vehicleName,
    name,
    shortDesc,
    hotkey: WEAPON_HOTKEY,
    color,
    mode,
    effectKind,
    cooldownSec,
    speed,
    gravity,
    damage,
    knockback,
    blastRadius,
    ttlSec: mode === 'beam' || mode === 'radial_wave' || mode === 'melee_slash' ? 0.5 : 3.2,
    muzzleOffsetY,
    muzzleOffsetForward,
  };
}

export const WEAPON_LIST: readonly WeaponSpec[] = [
  w('boulder_cannon', 'dump_truck', 'Truk Dump', 'Meriam Meteor Api', 'Bola meteor api membara', 'projectile', 'kinetic', 1.2, 0.36, 4.5, 42, 12, 18, '#ff6a00', 2.2, 3.4),
  w('crate_mortar', 'cargo_truck', 'Truk Kargo', 'Pelontar Kontainer', 'Mortir peti berapi', 'projectile', 'fire', 1.4, 0.44, 6.5, 36, 15, 22, '#f97316', 2.4, 3.6),
  w('sonic_pulse', 'city_bus', 'Bus Kota', 'Gelombang Sonik', 'Denyut gelombang api lebar', 'radial_wave', 'sonic', 2.0, 0.24, 15.0, 0, 0, 26, '#fb923c', 1.5, 0.5),
  w('harpoon_rail', 'suv_offroad', 'Mobil Off-Road', 'Harpun Baja', 'Proyektil harpun baja membara', 'projectile', 'kinetic', 0.9, 0.34, 3.2, 62, 4, 14, '#fbbf24', 1.5, 2.8),
  w('twin_plasma', 'sport_car', 'Mobil Sport', 'Twin Plasma', 'Tembakan ganda plasma api', 'dual_projectile', 'laser', 0.32, 0.22, 2.8, 72, 0, 8, '#ff5500', 1.2, 2.8),
  w('water_cannon', 'fire_truck', 'Truk Pemadam', 'Meriam Air', 'Semprotan air pemadam kebakaran', 'water_stream', 'water', 0.25, -0.35, 5.0, 44, 8, 12, '#38bdf8', 2.6, 3.2),
  w('emp_burst', 'police_car', 'Mobil Polisi', 'Pulsa EMP Taktis', 'Ledakan gelombang EMP ganda', 'radial_wave', 'electric', 1.3, 0.22, 13.5, 0, 0, 20, '#38bdf8', 1.6, 0.5),
  w('heal_wave', 'ambulance', 'Ambulans', 'Gelombang Pemulih', 'Pancaran pemulih kendaraan', 'radial_wave', 'heal', 1.6, -0.65, 14.5, 0, 0, 0, '#34d399', 1.6, 0.5),
  w('biker_smg', 'gank_motor', 'Motor Gank', 'SMG Gank Motor', 'Rentetan peluru api kembar', 'dual_projectile', 'fire', 0.34, 0.28, 3.4, 68, 2, 10, '#f97316', 1.3, 1.8),
  w('tank_cannon', 'tank_mini', 'Tank Mini', 'Meriam Tank Heavy', 'Bola api meriam lapis baja', 'projectile', 'fire', 0.95, 0.78, 8.8, 56, 7, 32, '#ef4444', 2.0, 3.8),
  w('monster_crush', 'monster_truck', 'Truk Monster', 'Hentak Monster', 'Gelombang kejut api raksasa', 'radial_wave', 'sonic', 1.35, 0.56, 14.5, 0, 0, 34, '#f59e0b', 1.2, 0.5),
  w('svj_plasma', 'supercar_svj', 'Aventador SVJ', 'Twin Plasma V12', 'Tembakan ganda plasma V12', 'dual_projectile', 'laser', 0.28, 0.34, 3.6, 82, 0, 12, '#ff4d00', 1.0, 2.9),
  w('amg_mortar', 'suv_g63', 'G-Class 63 AMG', 'Mortir Bullbar AMG', 'Peluru mortir api lapis baja', 'projectile', 'kinetic', 0.72, 0.58, 6.2, 52, 9, 24, '#f97316', 1.7, 3.0),
  w('raptor_baja_rocket', 'pickup_raptor', 'F-150 Raptor R', 'Roket Baja Raptor', 'Sepasang roket api berpemandu', 'homing', 'fire', 0.58, 0.62, 6.8, 58, 1, 24, '#ff5500', 1.8, 3.1),
  w('hay_launcher', 'farm_tractor', 'Traktor Pertanian', 'Pelontar Bola Api', 'Bola api membara berekor panjang', 'projectile', 'fire', 1.0, 0.34, 4.2, 38, 11, 16, '#fb923c', 1.9, 2.6),
  w('seismic_slam', 'heavy_tractor', 'Traktor Berat', 'Hantaman Seismik', 'Gelombang guncangan api ganda', 'radial_wave', 'fire', 1.9, 0.38, 14.5, 0, 0, 30, '#ea580c', 1.4, 0.5),
  w('naval_cannon', 'kapal_laut', 'Kapal Laut', 'Meriam Kapal', 'Bola meriam magma dari haluan', 'projectile', 'fire', 0.95, 0.48, 5.8, 54, 8, 22, '#ff6a00', 2.6, 5.0),
  w('dual_mg', 'prop_plane', 'Pesawat Propeller', 'Senapan Mesin Ganda', 'Rentetan peluru tracer api', 'dual_projectile', 'kinetic', 0.18, 0.18, 2.5, 92, 0, 6, '#fbbf24', 1.2, 3.5),
  w('heat_missile', 'light_jet', 'Jet Ringan', 'Rudal Pencari Panas', 'Rudal berapi pengejar target', 'homing', 'fire', 1.1, 0.56, 7.2, 74, 0, 22, '#ef4444', 1.0, 4.0),
  w('air_rocket', 'helicopter', 'Helikopter', 'Roket Udara Ganda', 'Roket api udara-ke-darat', 'homing', 'fire', 0.75, 0.42, 6.0, 66, 2, 18, '#f97316', 1.1, 3.6),
  w('laser_beam', 'robot_unit', 'RoboCop Cyber', 'Meriam Laser Plasma', 'Sinar laser api plasma', 'beam', 'laser', 0.48, 0.62, 4.5, 160, 0, 14, '#ff4500', 1.9, 1.4),
  w('bazoka_blok', 'roblox_avatar', 'Karakter Roblox', 'Bazoka Blok', 'Roket bazoka api besar', 'homing', 'fire', 0.72, 0.72, 8.8, 56, 1, 28, '#ff5500', 1.8, 1.6),
  w('lava_breath', 'monster_titan', 'Monster Raksasa', 'Palu Magma & Lava', 'Bola magma vulkanik raksasa', 'projectile', 'fire', 0.78, 0.92, 11.5, 44, 6, 36, '#dc2626', 3.4, 2.8),
  w('katana_slash', 'ninja_unit', 'Ninja Katana', 'Pedang Katana', 'Tebasan bulan sabit katana api', 'melee_slash', 'electric', 0.42, 0.95, 5.8, 0, 0, 24, '#f59e0b', 1.6, 1.4),
  w('citizen_blaster', 'citizen', 'Superhero Petir', 'Palu Petir Super', 'Tembakan baut petir-api emas', 'projectile', 'electric', 0.38, 0.64, 5.6, 70, 0, 16, '#facc15', 1.7, 1.4),
  w('star_nova_blaster', 'satria_bintang', 'Satria Bintang', 'Blaster Bintang Nova', 'Baut plasma api emas cepat', 'dual_projectile', 'electric', 0.34, 0.72, 5.8, 78, 0, 16, '#fde047', 1.7, 1.4),
  w('lantern_ember', 'penjaga_lampion', 'Penjaga Lampion', 'Bola Api Neraka', 'Bola api neraka berekor panjang', 'projectile', 'fire', 0.48, 0.62, 5.5, 58, 2, 18, '#ff4d00', 1.7, 1.4),
  w('aurora_lance', 'penjelajah_aurora', 'Penjelajah Aurora', 'Tombak Aurora', 'Tombak kristal api membara', 'projectile', 'electric', 0.38, 0.68, 4.8, 72, 0, 16, '#fb923c', 1.7, 1.5),
  w('kitsune_orb', 'siluman_rubah', 'Kitsune Cahaya', 'Bola Api Kembar', 'Sepasang bola api kembar', 'dual_projectile', 'electric', 0.35, 0.64, 5.2, 66, 0, 16, '#ff6a00', 1.7, 1.4),
  w('sniper_rail', 'sniper', 'Mode Sniper', 'Sniper Taktis', 'Sinar sniper api jarak jauh', 'beam', 'laser', 0.65, 1.0, 4.8, 220, 0, 22, '#facc15', 1.8, 1.8),
  w('energy_bolt', 'default', 'Default', 'Meriam Bola Api', 'Bola api bertekanan tinggi', 'projectile', 'kinetic', 0.65, 0.25, 3.0, 56, 3, 12, '#ff6a00', 1.6, 2.2),
];

const WEAPON_BY_ID = new Map<string, WeaponSpec>(WEAPON_LIST.map((spec) => [spec.weaponId, spec]));

const ASSET_WEAPON_MAP: Record<string, WeaponArchetype> = {};
for (const spec of WEAPON_LIST) {
  if (spec.defaultOwner !== 'default' && spec.defaultOwner !== 'sniper') {
    ASSET_WEAPON_MAP[spec.defaultOwner] = spec.weaponId;
  }
}
ASSET_WEAPON_MAP.tank_abrams = 'tank_cannon';
ASSET_WEAPON_MAP.tank_leopard = 'tank_cannon';
ASSET_WEAPON_MAP.tank_merkava = 'tank_cannon';
ASSET_WEAPON_MAP.tank_t90 = 'tank_cannon';

export const SNIPER_WEAPON: WeaponSpec = WEAPON_BY_ID.get('sniper_rail')!;

export function getWeaponById(id: string | null | undefined): WeaponSpec {
  if (!id) return WEAPON_BY_ID.get('energy_bolt')!;
  return WEAPON_BY_ID.get(id) ?? WEAPON_BY_ID.get('energy_bolt')!;
}

export function getWeaponForAsset(assetId: string): WeaponSpec {
  const mapped = ASSET_WEAPON_MAP[assetId];
  return mapped ? getWeaponById(mapped) : getWeaponById('energy_bolt');
}

export function getWeaponForObject(obj: Pick<SceneObject, 'assetId' | 'weaponId'> | null | undefined): WeaponSpec {
  if (!obj) return getWeaponById('energy_bolt');
  if (obj.weaponId && WEAPON_BY_ID.has(obj.weaponId)) {
    return WEAPON_BY_ID.get(obj.weaponId)!;
  }
  return getWeaponForAsset(obj.assetId);
}

export function getAllWeaponChoices(): WeaponSpec[] {
  return [...WEAPON_LIST];
}

export function getAllWeaponGuideEntries(): Array<{
  id: WeaponArchetype;
  name: string;
  vehicleName: string;
  shortDesc: string;
  mode: WeaponFireMode;
  effectKind: WeaponEffectKind;
  cooldownSec: number;
  damage: number;
  blastRadius: number;
  color: string;
}> {
  return WEAPON_LIST.map((s) => ({
    id: s.weaponId,
    name: s.name,
    vehicleName: s.vehicleName,
    shortDesc: s.shortDesc,
    mode: s.mode,
    effectKind: s.effectKind,
    cooldownSec: s.cooldownSec,
    damage: s.damage,
    blastRadius: s.blastRadius,
    color: s.color,
  }));
}

export function canFireWeapon(lastFiredAtSec: number, nowSec: number, spec: WeaponSpec, rateMult = 1): boolean {
  const cd = Math.max(0.08, spec.cooldownSec / Math.max(0.2, rateMult));
  return nowSec - lastFiredAtSec >= cd;
}

export function getWeaponCooldownRatio(lastFiredAtSec: number, nowSec: number, spec: WeaponSpec, rateMult = 1): number {
  const cd = Math.max(0.08, spec.cooldownSec / Math.max(0.2, rateMult));
  return Math.max(0, Math.min(1, (nowSec - lastFiredAtSec) / cd));
}

export function computeWeaponSpawn(
  origin: { x: number; y: number; z: number },
  yaw: number,
  spec: WeaponSpec,
  lateralOffset = 0,
): { pos: { x: number; y: number; z: number }; dir: { x: number; y: number; z: number }; vel: { x: number; y: number; z: number } } {
  const fwdX = -Math.sin(yaw);
  const fwdZ = -Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);
  const speed = Math.max(0, spec.speed);
  return {
    pos: {
      x: origin.x + fwdX * spec.muzzleOffsetForward + rightX * lateralOffset,
      y: origin.y + spec.muzzleOffsetY,
      z: origin.z + fwdZ * spec.muzzleOffsetForward + rightZ * lateralOffset,
    },
    dir: { x: fwdX, y: 0, z: fwdZ },
    vel: { x: fwdX * speed, y: spec.gravity > 0 ? Math.min(12, spec.gravity * 0.45) : 0, z: fwdZ * speed },
  };
}

export function stepProjectileMotion(
  pos: { x: number; y: number; z: number },
  vel: { x: number; y: number; z: number },
  gravity: number,
  dt: number,
  homingTarget?: { x: number; y: number; z: number } | null,
  turnRate = 5.5,
): { pos: { x: number; y: number; z: number }; vel: { x: number; y: number; z: number } } {
  let vx = vel.x;
  let vy = vel.y - gravity * dt;
  let vz = vel.z;
  if (homingTarget) {
    const speed = Math.max(1, Math.hypot(vx, vy, vz));
    const dx = homingTarget.x - pos.x;
    const dy = homingTarget.y - pos.y;
    const dz = homingTarget.z - pos.z;
    const dist = Math.max(0.001, Math.hypot(dx, dy, dz));
    const blend = Math.min(1, turnRate * dt);
    vx = vx + ((dx / dist) * speed - vx) * blend;
    vy = vy + ((dy / dist) * speed - vy) * blend;
    vz = vz + ((dz / dist) * speed - vz) * blend;
    const nSpeed = Math.max(0.001, Math.hypot(vx, vy, vz));
    vx = (vx / nSpeed) * speed;
    vy = (vy / nSpeed) * speed;
    vz = (vz / nSpeed) * speed;
  }
  return {
    pos: { x: pos.x + vx * dt, y: pos.y + vy * dt, z: pos.z + vz * dt },
    vel: { x: vx, y: vy, z: vz },
  };
}

export function findWeaponTargetInCone<T extends { id: string; x: number; y: number; z: number }>(
  origin: { x: number; y: number; z: number },
  yaw: number,
  candidates: readonly T[],
  maxDist = 110,
  minDot = 0.72,
): T | null {
  const fx = -Math.sin(yaw);
  const fz = -Math.cos(yaw);
  let best: T | null = null;
  let bestScore = Infinity;
  for (const c of candidates) {
    const dx = c.x - origin.x;
    const dz = c.z - origin.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.5 || d > maxDist) continue;
    const dot = (dx * fx + dz * fz) / d;
    if (dot < minDot) continue;
    const score = d * (1.25 - dot * 0.45);
    if (score < bestScore) {
      bestScore = score;
      best = c;
    }
  }
  return best;
}
