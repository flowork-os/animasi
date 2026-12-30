import type { SceneObject } from '../types.ts';
import { canBeBattleHero, isBattleCombatant, isHeroCharacter, isMonsterAsset } from '../battle.ts';

export function shouldAutoTrafficMoveActor(
  obj: Pick<SceneObject, 'id' | 'assetId' | 'interaction' | 'battleTeam' | 'visible' | 'waypoints' | 'isParked'>,
  ctx: { battleActive: boolean; runActive: boolean; isPlayMode: boolean; activeControlId: string | null; isMainVehicle?: boolean },
): boolean {
  if (!obj.visible || obj.isParked) return false;
  if (ctx.battleActive && isBattleCombatant(obj)) return false;
  if (ctx.isPlayMode && ctx.activeControlId === obj.id) {
    return ctx.runActive && obj.waypoints.length < 2 && ctx.isMainVehicle ? canBeBattleHero(obj) : false;
  }
  if (ctx.runActive && obj.waypoints.length >= 2) return false;
  return obj.interaction === 'vehicle' || obj.interaction === 'aircraft';
}

export function pickFallbackMainActor<T extends Pick<SceneObject, 'isMainVehicle' | 'assetId' | 'interaction' | 'visible'>>(
  objects: readonly T[],
): T | null {
  return (
    objects.find((o) => o.isMainVehicle && o.visible) ??
    objects.find((o) => o.isMainVehicle) ??
    objects.find((o) => o.visible && o.interaction === 'vehicle') ??
    objects.find((o) => o.visible && o.interaction === 'aircraft') ??
    objects.find((o) => o.visible && o.interaction === 'character') ??
    objects.find((o) => canBeBattleHero(o)) ??
    null
  );
}

export function canTriggerMeleeParry(assetId: string): boolean {
  return (
    assetId === 'ninja_unit' || assetId === 'roblox_avatar' || assetId === 'monster_titan' ||
    assetId === 'satria_bintang' || assetId === 'penjaga_lampion' || assetId === 'penjelajah_aurora' || assetId === 'siluman_rubah'
  );
}

export function computeEliminationRaceWaypoints(
  startX: number, startZ: number, headingYaw: number, arenaLimit = 104, distance = 96,
): Array<{ x: number; y: number; z: number }> {
  const fwdX = -Math.sin(headingYaw), fwdZ = -Math.cos(headingYaw);
  const safeLim = Math.max(40, arenaLimit - 8);
  const clamp = (v: number) => Math.max(-safeLim, Math.min(safeLim, v));
  return [0, 0.25, 0.55, 0.85, 1.0].map((t) => ({ x: clamp(startX + fwdX * distance * t), y: 0, z: clamp(startZ + fwdZ * distance * t) }));
}

export function resolveCharacterAnimKind(obj: Pick<SceneObject, 'assetId' | 'interaction'>): 'hero_rig' | 'monster_stomp' | 'none' {
  if (isHeroCharacter(obj)) return 'hero_rig';
  if (isMonsterAsset(obj)) return 'monster_stomp';
  return obj.interaction === 'character' ? 'hero_rig' : 'none';
}

export function isPrimaryRoleEligible(obj: Pick<SceneObject, 'interaction'> | null | undefined): boolean {
  return Boolean(obj && obj.interaction === 'character');
}

export function canBoardVehicle(
  actor: Pick<SceneObject, 'interaction'> | null | undefined,
  target: Pick<SceneObject, 'interaction'> | null | undefined,
): boolean {
  return Boolean(actor && target && actor.interaction === 'character' && (target.interaction === 'vehicle' || target.interaction === 'aircraft'));
}

export function pickPlayMainCharacter<T extends Pick<SceneObject, 'isMainVehicle' | 'interaction' | 'visible'>>(
  objects: readonly T[],
): T | null {
  return (
    objects.find((o) => o.interaction === 'character' && o.isMainVehicle && o.visible) ??
    objects.find((o) => o.interaction === 'character' && o.isMainVehicle) ??
    objects.find((o) => o.interaction === 'character' && o.visible) ??
    objects.find((o) => o.interaction === 'character') ??
    null
  );
}

export function resolveTourMainActor<T extends Pick<SceneObject, 'id' | 'isMainVehicle' | 'assetId' | 'interaction' | 'visible'>>(
  objects: readonly T[],
  preferredId?: string | null,
): T | null {
  if (preferredId) {
    const picked = objects.find((o) => o.id === preferredId && (o.interaction === 'vehicle' || o.interaction === 'aircraft' || o.interaction === 'character'));
    if (picked) return picked;
  }
  return pickFallbackMainActor(objects);
}

export function getBoardingPromptEn(
  canEnterVehicle: string | null | undefined,
  canExitVehicle: string | null | undefined,
): { action: 'enter' | 'exit'; targetName: string; text: string } | null {
  if (canEnterVehicle) return { action: 'enter', targetName: canEnterVehicle, text: `Press [F] to Enter ${canEnterVehicle}` };
  if (canExitVehicle) return { action: 'exit', targetName: canExitVehicle, text: `Press [F] to Exit ${canExitVehicle}` };
  return null;
}

const CHARACTER_BASE_NAMES: Record<string, string> = {
  citizen: 'Superhero Petir', robot_unit: 'RoboCop Cyber', roblox_avatar: 'Karakter Roblox',
  ninja_unit: 'Ninja Katana', monster_titan: 'Monster Raksasa', satria_bintang: 'Satria Bintang',
  penjaga_lampion: 'Penjaga Lampion', penjelajah_aurora: 'Penjelajah Aurora', siluman_rubah: 'Kitsune Cahaya',
};
const LEGACY_GENERIC_NAME_RE = /^(?:warga|robot|karakter|citizen)\s*(?:#\s*(\d+)|\s+(\d+))?$/i;

export function formatActorDisplayName(obj: Pick<SceneObject, 'assetId' | 'name'>): string {
  const raw = (obj.name ?? '').trim();
  const base = CHARACTER_BASE_NAMES[obj.assetId];
  if (!base) return raw || obj.assetId;
  if (!raw) return base;
  const match = raw.match(LEGACY_GENERIC_NAME_RE);
  if (match) { const num = match[1] ?? match[2]; return num ? `${base} #${num}` : base; }
  if (/^warga\s+/i.test(raw)) { const s = raw.replace(/^warga\s+/i, '').trim(); return s ? `${base} ${s}` : base; }
  return raw;
}

export type CleanAutoSubMode = 'shapes' | 'az' | 'quiz';

export function filterCleanAutoModeObjects<T extends Pick<SceneObject, 'id' | 'assetId' | 'interaction' | 'visible'>>(
  objects: T[],
  autoSub: string | null | undefined,
  activeRunnerId?: string | null,
): T[] {
  if (autoSub !== 'shapes' && autoSub !== 'az' && autoSub !== 'quiz') return objects;
  let changed = false;
  const result = objects.map((obj) => {
    const keep = Boolean(activeRunnerId && obj.id === activeRunnerId) || (
      autoSub === 'shapes' ? obj.assetId === 'shape_block'
        : autoSub === 'az' ? obj.assetId === 'letter_block'
          : obj.assetId === 'letter_block' || obj.assetId === 'number_block' || obj.assetId === 'shape_block' || obj.interaction === 'animal'
    );
    const nextVisible = keep ? obj.visible : false;
    if (nextVisible !== obj.visible) { changed = true; return { ...obj, visible: nextVisible }; }
    return obj;
  });
  return changed ? result : objects;
}
