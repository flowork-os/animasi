import type * as THREE from 'three';
import {
  DEFAULT_HERO_USERNAME,
  isGankMotorAsset,
  isMonsterAsset,
  isRobloxCharacter,
  sanitizeHeroUsername,
  type BattleSettings,
} from '../../sim/battle.ts';
import {
  formatCallsign,
  getEnglishWeaponHudInfo,
  pushKillFeedEntry,
  updateBattleStreak,
  type BattleKillFeedEntry,
  type BattleStreakState,
} from '../../sim/battleHud.ts';
import {
  applyCoverDamage,
  createCoverState,
  getCoverColorForStage,
  registerHeroKillEvolution,
  type DestructibleCoverState,
  type HeroEvolutionState,
} from '../../sim/battleV4.ts';
import { triggerSlowMo, type SlowMoState } from '../../sim/realism.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import type { SceneObject } from '../../sim/types.ts';
import type { ModelRig } from '../models.ts';
import { updateRigColor } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface BattleRagdollEntry {
  vel: { x: number; y: number; z: number };
  rot: { x: number; y: number; z: number };
  angVel: { x: number; y: number; z: number };
  until: number;
}

export interface BattleKoState {
  battleStats: { heroKos: number; monsterKos: number; gankKos: number; carKos: number; deaths: number; lastEvent: string | null };
  battleKillSeq: number;
  battleKillFeed: BattleKillFeedEntry[];
  battleLastKoAt: number;
  battleStreak: BattleStreakState;
  slowMoState: SlowMoState;
  cameraShake: number;
  heroEvo: HeroEvolutionState;
}

export interface BattleKoDeps {
  rigMap: Map<string, SceneRigEntry>;
  battleRagdollMap: Map<string, BattleRagdollEntry>;
  coverStateMap: Map<string, DestructibleCoverState>;
  brokenSet: Set<string>;
  camera?: THREE.PerspectiveCamera;
  weaponFx: WeaponVisualSystem;
  realisticVfx: RealisticVfxSystem;
  emitHitMarker: (kind: 'hit' | 'kill') => void;
}

export function recordBattleKoEvent(
  deps: BattleKoDeps,
  state: BattleKoState,
  cur: SimulatorViewportProps,
  battleCfg: BattleSettings,
  heroId: string | null,
  battleHeroEntry: { rig: ModelRig; meta: SceneObject } | null | undefined,
  battleHeroWeaponId: string,
  battleStartElapsed: number,
  targetMeta: SceneObject,
  targetId: string,
  shooterId: string,
  shooterName: string,
  koPos: THREE.Vector3 | undefined,
  wasSniperShot: boolean,
  clockElapsed: number,
): void {
  const heroCallsign = formatCallsign(sanitizeHeroUsername(battleCfg.heroUsername) || DEFAULT_HERO_USERNAME, 10);
  const isMeteor = shooterName === 'METEOR';
  if (targetId === heroId) {
    state.battleStats.deaths += 1;
    state.battleStats.lastEvent = `${shooterName} KO KAMU!`;
    cur.audioEngine.playVocalReaction('groan', { priority: true, distanceScale: 1 });
    state.battleKillSeq += 1;
    state.battleKillFeed = pushKillFeedEntry(
      state.battleKillFeed,
      {
        id: `kf_${state.battleKillSeq}`,
        killer: isMeteor ? 'METEOR' : formatCallsign(shooterName, 9),
        victim: heroCallsign,
        weaponTag: isMeteor ? 'STRIKE' : 'KO',
        heroInvolved: 'victim',
        createdAt: clockElapsed,
      },
      clockElapsed,
    );
    return;
  }
  const heroScored = shooterId === heroId;
  const koRefPos = koPos ?? deps.rigMap.get(targetId)?.rig.root.position;
  const koVocalGain = deps.camera && koRefPos ? computeSpatialGain(deps.camera.position, koRefPos, 'vocal') : 1;
  if (koVocalGain > 0.02) {
    if (targetMeta.isBoss || isMonsterAsset(targetMeta)) {
      cur.audioEngine.playVocalReaction('rage', { priority: true, distanceScale: 0.96 * koVocalGain });
    } else {
      cur.audioEngine.playVocalReaction(Math.random() < 0.72 ? 'scream' : 'groan', {
        priority: heroScored,
        distanceScale: (heroScored ? 0.95 : 0.72) * koVocalGain,
      });
    }
    if (heroScored && Math.random() < 0.45) {
      cur.audioEngine.playVocalReaction('cheer', { priority: false, distanceScale: 0.72 * koVocalGain });
    }
  }
  if (battleCfg.ragdollKo !== false) {
    const koEntry = deps.rigMap.get(targetId);
    if (koEntry) {
      const src = shooterId ? deps.rigMap.get(shooterId)?.rig.root.position : undefined;
      const dx = src ? koEntry.rig.root.position.x - src.x : (Math.random() - 0.5) * 2;
      const dz = src ? koEntry.rig.root.position.z - src.z : (Math.random() - 0.5) * 2;
      const len = Math.hypot(dx, dz) || 1;
      const kick = targetMeta.isBoss ? 14 : 21;
      deps.battleRagdollMap.set(targetId, {
        vel: { x: (dx / len) * kick + (Math.random() - 0.5) * 6, y: targetMeta.isBoss ? 13 : 16 + Math.random() * 5, z: (dz / len) * kick + (Math.random() - 0.5) * 6 },
        rot: { x: 0, y: koEntry.rig.root.rotation.y, z: 0 },
        angVel: { x: (Math.random() > 0.5 ? 1 : -1) * (8 + Math.random() * 5), y: (Math.random() - 0.5) * 9, z: (Math.random() > 0.5 ? 1 : -1) * (7 + Math.random() * 5) },
        until: clockElapsed + (targetMeta.isBoss ? 1.55 : 1.15),
      });
    }
  }
  if (heroScored) {
    state.battleLastKoAt = clockElapsed;
    state.battleStreak = updateBattleStreak(state.battleStreak, clockElapsed, 6.2);
    deps.emitHitMarker('kill');
    const dramaticKill = wasSniperShot || Boolean(targetMeta.isBoss) || isMonsterAsset(targetMeta) || isGankMotorAsset(targetMeta);
    if (dramaticKill && battleCfg.killCamSlowMo !== false && koPos) {
      state.slowMoState = triggerSlowMo(koPos, targetMeta.isBoss ? 0.72 : 0.52);
      state.cameraShake = Math.max(state.cameraShake, targetMeta.isBoss ? 0.55 : 0.34);
    }
  }
  cur.onHighlightEvent?.(
    shooterName === 'TONG PELEDAK' || isMeteor ? 'explosion' : 'ko',
    `${shooterName} KO ${targetMeta.name}`,
    targetMeta.isBoss ? 'Boss berhasil ditumbangkan!' : shooterName === 'TONG PELEDAK' ? 'Ledakan tong berantai spektakuler!' : 'Eliminasi dramatis di menit aksi!',
    Math.max(0, clockElapsed - battleStartElapsed),
  );
  const heroWTag = isMeteor ? 'METEOR' : wasSniperShot ? 'RAIL' : heroScored ? getEnglishWeaponHudInfo(battleHeroWeaponId).name.split(' ')[0] : 'KO';
  state.battleKillSeq += 1;
  state.battleKillFeed = pushKillFeedEntry(
    state.battleKillFeed,
    {
      id: `kf_${state.battleKillSeq}`,
      killer: isMeteor ? 'METEOR' : heroScored ? heroCallsign : formatCallsign(shooterName, 9),
      victim: targetMeta.isBoss ? 'BOSS' : formatCallsign(targetMeta.name, 9),
      weaponTag: heroWTag, heroInvolved: heroScored ? 'killer' : 'none', isBoss: Boolean(targetMeta.isBoss), createdAt: clockElapsed,
    },
    clockElapsed,
  );
  if (heroScored && battleCfg.comboEvolution !== false) {
    const koKind = targetMeta.isBoss ? 'boss' : isMonsterAsset(targetMeta) ? 'monster' : isGankMotorAsset(targetMeta) ? 'gank' : 'rival';
    const evoRes = registerHeroKillEvolution(state.heroEvo, koKind);
    state.heroEvo = evoRes.next;
    if (evoRes.justEvolved && battleHeroEntry) {
      const ep = battleHeroEntry.rig.root.position;
      deps.weaponFx.spawnWave(ep, 16, 0.85, evoRes.newTier.auraColor);
      deps.realisticVfx.emitSparks(ep, 32, 1.85);
      cur.audioEngine.playFireworkBurst();
      state.battleStats.lastEvent = `EVOLVE LV.${evoRes.newTier.level} ${evoRes.newTier.label}!`;
    }
  }
  if (isMonsterAsset(targetMeta)) {
    state.battleStats.monsterKos += 1;
    state.battleStats.lastEvent = `KO ${targetMeta.name}!`;
  } else if (isGankMotorAsset(targetMeta)) {
    state.battleStats.gankKos += 1;
    state.battleStats.lastEvent = `KO ${targetMeta.name}!`;
  } else if (heroScored || !isRobloxCharacter(targetMeta)) {
    state.battleStats.heroKos += 1;
    state.battleStats.lastEvent = `KO ${targetMeta.name}!`;
  } else {
    state.battleStats.heroKos += 1;
    state.battleStats.lastEvent = `${shooterName} KO ${targetMeta.name}!`;
  }
}

export function applyArenaCoverDamage(
  deps: BattleKoDeps,
  state: BattleKoState,
  cur: SimulatorViewportProps,
  battleCfg: BattleSettings,
  heroId: string | null,
  coverId: string,
  amount: number,
  shooterId: string,
): void {
  if (battleCfg.destructibleCover === false) return;
  const cEntry = deps.rigMap.get(coverId);
  if (!cEntry || !cEntry.meta.isArenaCover || deps.brokenSet.has(coverId)) return;
  const prev = deps.coverStateMap.get(coverId) ?? createCoverState(100);
  const res = applyCoverDamage(prev, amount);
  deps.coverStateMap.set(coverId, res.next);
  const pos = cEntry.rig.root.position;
  if (res.stageChanged) updateRigColor(cEntry.rig, getCoverColorForStage(res.next.stage));
  deps.realisticVfx.emitSparks(pos, res.justDestroyed ? 24 : 7, res.justDestroyed ? 1.5 : 0.85);
  if (res.justDestroyed) {
    deps.brokenSet.add(coverId);
    cEntry.rig.root.visible = false;
    cEntry.shadowDisc.visible = false;
    deps.realisticVfx.emitExplosionPlume(pos);
    deps.realisticVfx.emitSmoke(pos, '#94a3b8', 8, 1.9, 0.75);
    deps.weaponFx.spawnWave(pos, 7.5, 0.45, '#f59e0b');
    const coverGain = deps.camera ? computeSpatialGain(deps.camera.position, pos, 'explosion') : 0.65;
    if (coverGain > 0.02) cur.audioEngine.playExplosion(0.55, { priority: false, distanceScale: coverGain });
    if (shooterId === heroId && battleCfg.comboEvolution !== false) {
      state.heroEvo = registerHeroKillEvolution(state.heroEvo, 'cover').next;
    }
  }
}
