import type { TimeOfDay, Vec3 } from '../types.ts';
import type { SceneThemeEffect } from '../studioPro.ts';
import { HERO_SHORT_WEAPONS, HERO_SKIN_PRESETS } from './constants.ts';
import { seededUnit } from './director.ts';
import { clampRecordDurationSec } from './helpers.ts';
import type {
  BattleBatchShortItem,
  BattleMode,
  BattleRecordAspect,
  ConcreteBattleZoneId,
  HeroSkinId,
  HeroSkinPreset,
  OneClickShortConfig,
} from './types.ts';
import { resolveBattleZone } from './zones.ts';

/** Pick a hero skin & glowing aura preset avoiding repeating previous skin */
export function pickHeroSkin(seed: number, excludeSkinId?: HeroSkinId | null): HeroSkinPreset {
  const pool = excludeSkinId ? HERO_SKIN_PRESETS.filter((s) => s.id !== excludeSkinId) : HERO_SKIN_PRESETS;
  const idx = Math.floor(seededUnit(seed + 41.9) * pool.length) % pool.length;
  return pool[idx];
}

/** One-click Shorts preset generator: non-repeating zone, mood lighting, weather, skin, mode, and hero weapon */
export function buildOneClickShortConfig(
  seed: number,
  excludeZoneId?: ConcreteBattleZoneId | null,
  excludeSkinId?: HeroSkinId | null,
): OneClickShortConfig {
  const pick = (offset: number, len: number) => {
    const v = Math.abs(Math.sin((seed + offset) * 53.719) * 43758.5453) % 1;
    return Math.floor(v * len) % len;
  };
  const zone = resolveBattleZone('random', excludeZoneId, seed);
  const tods: TimeOfDay[] = ['siang', 'sore', 'senja', 'malam'];
  const effects: SceneThemeEffect[] = ['none', 'storm', 'neon_party', 'rainbow_rain', 'snow'];
  const modes: BattleMode[] = ['ffa', 'team', 'boss', 'chase', 'derby', 'koth'];
  return {
    zone,
    timeOfDay: tods[pick(3.1, tods.length)],
    weatherEffect: effects[pick(7.9, effects.length)],
    heroWeaponId: HERO_SHORT_WEAPONS[pick(11.4, HERO_SHORT_WEAPONS.length)],
    battleMode: modes[pick(17.2, modes.length)],
    heroSkin: pickHeroSkin(seed + 23.5, excludeSkinId),
  };
}

/** 4 distant corner-to-corner sprint checkpoints for Boss Chase mode */
export function computeChaseWaypoints(arenaLimit: number, seed = 1): Array<{ x: number; z: number }> {
  const lim = Math.max(40, arenaLimit * 0.78);
  const corners = [
    { x: -lim, z: -lim },
    { x: lim, z: -lim },
    { x: lim, z: lim },
    { x: -lim, z: lim },
  ];
  const shift = Math.floor(seededUnit(seed + 5.7) * corners.length) % corners.length;
  return [...corners.slice(shift), ...corners.slice(0, shift)];
}

/** Spawn point for a falling parachute Air Drop supply crate near the hero */
export function computeAirDropSpawn(
  heroPos: Vec3,
  arenaLimit: number,
  seed: number,
): { x: number; startY: number; z: number; color: string } {
  const safeLim = Math.max(24, arenaLimit - 12);
  const ang = seededUnit(seed + 3.7) * Math.PI * 2;
  const dist = 12 + seededUnit(seed + 9.2) * 16;
  const x = Math.max(-safeLim, Math.min(safeLim, heroPos.x + Math.cos(ang) * dist));
  const z = Math.max(-safeLim, Math.min(safeLim, heroPos.z + Math.sin(ang) * dist));
  const colors = ['#38bdf8', '#facc15', '#34d399', '#f472b6'];
  return {
    x,
    startY: heroPos.y + 34,
    z,
    color: colors[Math.floor(seededUnit(seed + 15.1) * colors.length) % colors.length],
  };
}

/** Choose dramatic meteor/airstrike ground target rings near enemy clusters */
export function computeAirstrikeTargets(
  enemyPositions: readonly Vec3[],
  heroPos: Vec3,
  arenaLimit: number,
  count = 3,
  seed = 1,
): Array<{ x: number; z: number; radius: number }> {
  const safeLim = Math.max(24, arenaLimit - 10);
  const out: Array<{ x: number; z: number; radius: number }> = [];
  const farEnemies = enemyPositions.filter((e) => Math.hypot(e.x - heroPos.x, e.z - heroPos.z) >= 12);
  for (let i = 0; i < count; i++) {
    if (farEnemies.length > 0) {
      const idx = Math.floor(seededUnit(seed + i * 7.3) * farEnemies.length) % farEnemies.length;
      const e = farEnemies[idx];
      const jx = (seededUnit(seed + i * 11.1) - 0.5) * 6;
      const jz = (seededUnit(seed + i * 13.7) - 0.5) * 6;
      out.push({
        x: Math.max(-safeLim, Math.min(safeLim, e.x + jx)),
        z: Math.max(-safeLim, Math.min(safeLim, e.z + jz)),
        radius: 6.5,
      });
    } else {
      const a = seededUnit(seed + i * 5.9) * Math.PI * 2;
      const r = 18 + seededUnit(seed + i * 8.4) * 18;
      out.push({
        x: Math.max(-safeLim, Math.min(safeLim, heroPos.x + Math.cos(a) * r)),
        z: Math.max(-safeLim, Math.min(safeLim, heroPos.z + Math.sin(a) * r)),
        radius: 6.5,
      });
    }
  }
  return out;
}

/** Build sequential batch queue (default 5 clips) of varied non-repeating 9:16 Short or 16:9 Landscape battle videos */
export function buildBattleBatchShortQueue(
  count = 5,
  seed = 1,
  initialZoneId?: ConcreteBattleZoneId | null,
  durationSec = 18,
  aspect: BattleRecordAspect = '9:16',
): BattleBatchShortItem[] {
  const safeCount = Math.max(1, Math.min(10, Math.floor(count)));
  const items: BattleBatchShortItem[] = [];
  let prevZone: ConcreteBattleZoneId | null = initialZoneId ?? null;
  let prevSkin: HeroSkinId | null = null;
  const prefix = aspect === '16:9' ? 'yt-battle' : 'short-battle';
  for (let i = 0; i < safeCount; i++) {
    const cfg = buildOneClickShortConfig(seed + i * 29.7, prevZone, prevSkin);
    prevZone = cfg.zone.id;
    prevSkin = cfg.heroSkin.id;
    items.push({
      index: i + 1,
      filename: `${prefix}-${i + 1}-${cfg.battleMode}-${cfg.zone.id}`,
      durationSec: clampRecordDurationSec(durationSec, aspect),
      config: cfg,
    });
  }
  return items;
}
