import type { BattleWeaponHudInfo, WeaponIconShape } from './types.ts';

const WEAPON_ENGLISH_META: Record<
  string,
  { name: string; category: BattleWeaponHudInfo['category']; iconShape: WeaponIconShape; color: string; damageRating: number }
> = {
  bazoka_blok: { name: 'BAZOOKA', category: 'BLAST', iconShape: 'bazooka', color: '#f97316', damageRating: 5 },
  sniper_rail: { name: 'SNIPER RAIL', category: 'RAIL', iconShape: 'sniper', color: '#38bdf8', damageRating: 5 },
  dual_mg: { name: 'DUAL MG', category: 'RAPID', iconShape: 'mg', color: '#facc15', damageRating: 3 },
  heat_missile: { name: 'HEAT MISSILE', category: 'MISSILE', iconShape: 'missile', color: '#ef4444', damageRating: 5 },
  air_rocket: { name: 'AIR ROCKET', category: 'MISSILE', iconShape: 'missile', color: '#fb7185', damageRating: 4 },
  twin_plasma: { name: 'TWIN PLASMA', category: 'BEAM', iconShape: 'plasma', color: '#22d3ee', damageRating: 4 },
  laser_beam: { name: 'LASER BEAM', category: 'BEAM', iconShape: 'laser', color: '#38bdf8', damageRating: 4 },
  boulder_cannon: { name: 'BOULDER CANNON', category: 'HEAVY', iconShape: 'cannon', color: '#a8a29e', damageRating: 4 },
  crate_mortar: { name: 'MORTAR CRATE', category: 'BLAST', iconShape: 'cannon', color: '#ea580c', damageRating: 5 },
  sonic_pulse: { name: 'SONIC PULSE', category: 'PULSE', iconShape: 'pulse', color: '#38bdf8', damageRating: 3 },
  harpoon_rail: { name: 'HARPOON RAIL', category: 'RAIL', iconShape: 'sniper', color: '#cbd5e1', damageRating: 4 },
  water_cannon: { name: 'HYDRO CANNON', category: 'PULSE', iconShape: 'cannon', color: '#7dd3fc', damageRating: 2 },
  emp_burst: { name: 'EMP BURST', category: 'PULSE', iconShape: 'pulse', color: '#3b82f6', damageRating: 3 },
  heal_wave: { name: 'MED WAVE', category: 'PULSE', iconShape: 'pulse', color: '#10b981', damageRating: 2 },
  hay_launcher: { name: 'HAY LAUNCHER', category: 'HEAVY', iconShape: 'bazooka', color: '#eab308', damageRating: 3 },
  seismic_slam: { name: 'SEISMIC SLAM', category: 'PULSE', iconShape: 'pulse', color: '#f59e0b', damageRating: 4 },
  naval_cannon: { name: 'NAVAL CANNON', category: 'HEAVY', iconShape: 'cannon', color: '#64748b', damageRating: 5 },
  lava_breath: { name: 'LAVA BREATH', category: 'FLAME', iconShape: 'flame', color: '#f97316', damageRating: 5 },
  biker_smg: { name: 'BIKER SMG', category: 'RAPID', iconShape: 'smg', color: '#fbbf24', damageRating: 3 },
  tank_cannon: { name: 'TANK CANNON', category: 'HEAVY', iconShape: 'cannon', color: '#f97316', damageRating: 5 },
  abrams_apfsds: { name: '120MM APFSDS', category: 'HEAVY', iconShape: 'cannon', color: '#f97316', damageRating: 5 },
  leopard_l55: { name: '120MM L/55', category: 'RAIL', iconShape: 'cannon', color: '#eab308', damageRating: 5 },
  t90_atgm: { name: '125MM ATGM', category: 'MISSILE', iconShape: 'missile', color: '#ef4444', damageRating: 5 },
  merkava_he: { name: '120MM HEAT-MP', category: 'BLAST', iconShape: 'cannon', color: '#38bdf8', damageRating: 5 },
  monster_crush: { name: 'MONSTER CRUSH', category: 'PULSE', iconShape: 'pulse', color: '#f59e0b', damageRating: 4 },
  energy_bolt: { name: 'ENERGY BOLT', category: 'BEAM', iconShape: 'plasma', color: '#a855f7', damageRating: 4 },
};

export function getEnglishWeaponHudInfo(
  weaponId: string,
  opts?: {
    fallbackColor?: string;
    cooldownPct?: number;
    cooldownSec?: number;
    fireRateMult?: number;
    lockedDistM?: number | null;
  },
): BattleWeaponHudInfo {
  const m = WEAPON_ENGLISH_META[weaponId] ?? {
    name: weaponId.replace(/_/g, ' ').toUpperCase() || 'BLASTER',
    category: 'BLAST' as const,
    iconShape: 'bazooka' as const,
    color: opts?.fallbackColor ?? '#38bdf8',
    damageRating: 3,
  };
  return {
    weaponId,
    name: m.name,
    category: m.category,
    color: m.color,
    iconShape: m.iconShape,
    cooldownPct: Math.max(0, Math.min(100, Math.round(opts?.cooldownPct ?? 100))),
    cooldownSec: Number(Math.max(0.1, opts?.cooldownSec ?? 1).toFixed(1)),
    damageRating: m.damageRating,
    fireRateMult: Number(Math.max(0.4, opts?.fireRateMult ?? 1).toFixed(1)),
    lockedDistM:
      opts?.lockedDistM !== undefined && opts?.lockedDistM !== null && Number.isFinite(opts.lockedDistM)
        ? Math.max(0, Math.round(opts.lockedDistM))
        : null,
  };
}

export function formatWeaponCooldownPct(elapsedSinceShotSec: number, cooldownSec: number): number {
  const cd = Math.max(0.05, cooldownSec);
  const raw = Math.max(0, Math.min(1, elapsedSinceShotSec / cd));
  return Math.round(raw * 100);
}
