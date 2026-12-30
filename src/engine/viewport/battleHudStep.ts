import {
  DEFAULT_HERO_USERNAME,
  computeBattleTotalKills,
  isGankMotorAsset,
  isMonsterAsset,
  sanitizeHeroUsername,
  type BattleAgentState,
  type BattleCameraPreset,
  type BattleSettings,
} from '../../sim/battle.ts';
import {
  computeCompassHeading,
  formatWeaponCooldownPct,
  getEnglishWeaponHudInfo,
  projectMinimapBlip,
  pruneKillFeed,
  type BattleEventBadge,
  type BattleKillFeedEntry,
  type BattleMinimapBlip,
  type BattleStreakState,
} from '../../sim/battleHud.ts';
import type { HeroEvolutionState, KothZoneState } from '../../sim/battleV4.ts';
import type { SceneObject } from '../../sim/types.ts';
import type { ModelRig } from '../models.ts';
import type { BattleCanvasHudData } from '../recordOverlays.ts';
import type { AirstrikeSlot } from './battleArenaProps.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface BattleHudStepState {
  battleGhostHpPct: number;
  battleKillFeed: BattleKillFeedEntry[];
  battleHudEmitAt: number;
  latestBattleOverlayHud: BattleCanvasHudData | null;
}

export interface BattleHudStepDeps {
  battleAgentMap: Map<string, BattleAgentState>;
  battleStats: { heroKos: number; monsterKos: number; gankKos: number; carKos: number; deaths: number; lastEvent: string | null };
  battleStreak: BattleStreakState;
  airstrikes: AirstrikeSlot[];
}

export function emitBattleHudFrame(
  deps: BattleHudStepDeps,
  state: BattleHudStepState,
  cur: SimulatorViewportProps,
  battleCfg: BattleSettings,
  combatantEntries: Array<[string, SceneRigEntry]>,
  battleHeroEntry: { rig: ModelRig; meta: SceneObject } | null | undefined,
  battleHeroTargetEntry: { rig: ModelRig; meta: SceneObject } | null | undefined,
  heroId: string | null,
  heroTargetName: string | null,
  heroSniperActive: boolean,
  battleEffectiveCamPreset: BattleCameraPreset,
  battleHeroWeaponId: string,
  battleHeroCooldownSec: number,
  battleHeroLastShotAt: number,
  heroEvo: HeroEvolutionState,
  kothZone: KothZoneState,
  activeAirDrop: { x: number; z: number; landed: boolean } | null,
  activeBossTelegraph: boolean,
  derbyRingRadiusLive: number,
  rivalAliveCount: number,
  monsterAliveCount: number,
  gankAliveCount: number,
  arenaLimit: number,
  dt: number,
  clockElapsed: number,
): void {
  const heroBagLive = heroId ? deps.battleAgentMap.get(heroId) : undefined;
  const totalKillsLive = computeBattleTotalKills(deps.battleStats);
  const heroHpPctLive = Math.round((heroBagLive?.hp ?? 1) * 100);
  state.battleGhostHpPct = heroHpPctLive >= state.battleGhostHpPct
    ? heroHpPctLive
    : Math.max(heroHpPctLive, state.battleGhostHpPct - dt * 28);

  const cleanUsername = sanitizeHeroUsername(battleCfg.heroUsername);
  const heroPosLive = battleHeroEntry?.rig.root.position;
  const heroYawLive = battleHeroEntry?.rig.root.rotation.y ?? 0;
  const compassLive = computeCompassHeading(heroYawLive);
  const radarRangeLive = Math.max(48, Math.min(95, arenaLimit * 1.15));
  const minimapBlipsLive: BattleMinimapBlip[] = [];

  if (heroPosLive) {
    minimapBlipsLive.push({ id: 'hero', kind: 'hero', nx: 0, ny: 0, yawRad: heroYawLive });
    for (const [cid, ce] of combatantEntries) {
      if (cid === heroId || !ce.rig.root.visible) continue;
      const p = projectMinimapBlip(ce.rig.root.position.x, ce.rig.root.position.z, heroPosLive.x, heroPosLive.z, radarRangeLive);
      minimapBlipsLive.push({
        id: cid,
        kind: ce.meta.isBoss ? 'boss' : isMonsterAsset(ce.meta) ? 'monster' : isGankMotorAsset(ce.meta) ? 'gank' : 'rival',
        nx: p.nx, ny: p.ny, clamped: p.clamped,
      });
    }
    if (activeAirDrop) {
      const p = projectMinimapBlip(activeAirDrop.x, activeAirDrop.z, heroPosLive.x, heroPosLive.z, radarRangeLive);
      minimapBlipsLive.push({ id: 'airdrop', kind: 'airdrop', nx: p.nx, ny: p.ny, clamped: p.clamped });
    }
    deps.airstrikes.forEach((s, idx) => {
      if (!s.active) return;
      const p = projectMinimapBlip(s.x, s.z, heroPosLive.x, heroPosLive.z, radarRangeLive);
      minimapBlipsLive.push({ id: `m_${idx}`, kind: 'meteor', nx: p.nx, ny: p.ny, clamped: p.clamped });
    });
    if (battleCfg.battleMode === 'koth') {
      const p = projectMinimapBlip(kothZone.x, kothZone.z, heroPosLive.x, heroPosLive.z, radarRangeLive);
      minimapBlipsLive.push({ id: 'koth_zone', kind: 'zone', nx: p.nx, ny: p.ny, clamped: p.clamped });
    }
  }

  state.battleKillFeed = pruneKillFeed(state.battleKillFeed, clockElapsed, 6.5);
  const streakActiveLabel = deps.battleStreak.label && clockElapsed - deps.battleStreak.lastKoAt <= 2.4 ? deps.battleStreak.label : null;
  const lockedDistMLive = battleHeroEntry && battleHeroTargetEntry
    ? Math.round(battleHeroEntry.rig.root.position.distanceTo(battleHeroTargetEntry.rig.root.position))
    : null;
  const weaponHudLive = getEnglishWeaponHudInfo(battleHeroWeaponId, {
    cooldownPct: formatWeaponCooldownPct(clockElapsed - battleHeroLastShotAt, battleHeroCooldownSec),
    cooldownSec: battleHeroCooldownSec,
    fireRateMult: battleCfg.fireRateMult || 1,
    lockedDistM: lockedDistMLive,
  });

  const activeEventBadgeLive: BattleEventBadge | null = (() => {
    if (activeAirDrop && heroPosLive) {
      return {
        kind: 'AIRDROP',
        label: activeAirDrop.landed ? 'DROP READY' : 'AIRDROP',
        distM: Math.round(Math.hypot(activeAirDrop.x - heroPosLive.x, activeAirDrop.z - heroPosLive.z)),
        color: '#38bdf8',
      };
    }
    const firstStrike = deps.airstrikes.find((s) => s.active);
    if (firstStrike && heroPosLive) {
      return {
        kind: 'METEOR',
        label: 'METEOR',
        distM: Math.round(Math.hypot(firstStrike.x - heroPosLive.x, firstStrike.z - heroPosLive.z)),
        color: '#ef4444',
      };
    }
    return null;
  })();

  const zoneCodeLive = (battleCfg.activeZoneId ?? 'center').replace('corner_', '').replace('edge_', '').replace('center', 'MID').toUpperCase();
  const radarSweepDegLive = Math.round((clockElapsed * 145) % 360);

  state.latestBattleOverlayHud = {
    username: cleanUsername || 'PLAYER',
    hpPct: heroHpPctLive,
    ghostHpPct: Math.round(state.battleGhostHpPct),
    kills: totalKillsLive,
    wave: battleCfg.waveNumber ?? 1,
    mode: battleCfg.battleMode ?? 'ffa',
    enemiesLeft: rivalAliveCount + monsterAliveCount + gankAliveCount,
    compassDeg: compassLive.deg,
    compassLabel: compassLive.cardinal,
    zoneCode: zoneCodeLive,
    radarSweepDeg: radarSweepDegLive,
    weaponHud: weaponHudLive,
    minimapBlips: minimapBlipsLive,
    killFeed: state.battleKillFeed,
    streakLabel: streakActiveLabel,
    activeEventBadge: activeEventBadgeLive,
    comboCount: heroEvo.comboCount,
    score: heroEvo.score,
    scoreMult: heroEvo.multiplier,
    weaponLevel: heroEvo.level,
    weaponTierLabel: heroEvo.tierLabel,
    kothProgressPct: battleCfg.battleMode === 'koth' ? Math.round(kothZone.progressPct) : undefined,
    kothStatus: battleCfg.battleMode === 'koth' ? kothZone.status : undefined,
    telegraphWarning: activeBossTelegraph,
  };

  if (clockElapsed - state.battleHudEmitAt >= 0.14) {
    state.battleHudEmitAt = clockElapsed;
    cur.onBattleHud?.({
      active: true,
      heroName: battleHeroEntry?.meta.name ?? 'Roblox',
      heroHpPct: heroHpPctLive,
      heroGhostHpPct: Math.round(state.battleGhostHpPct),
      heroKos: deps.battleStats.heroKos,
      monsterKos: deps.battleStats.monsterKos,
      gankKos: deps.battleStats.gankKos,
      carKos: deps.battleStats.carKos,
      deaths: deps.battleStats.deaths,
      rivalAliveCount,
      monsterAliveCount,
      gankAliveCount,
      activeTargetName: heroTargetName,
      lastEvent: deps.battleStats.lastEvent,
      sniperActive: heroSniperActive,
      sniperDistanceM: lockedDistMLive,
      cameraPreset: battleEffectiveCamPreset,
      zoneLabel: battleCfg.activeZoneLabel,
      battleMode: battleCfg.battleMode ?? 'ffa',
      waveNumber: battleCfg.waveNumber ?? 1,
      autoDirector: Boolean(battleCfg.autoDirector),
      heroUsername: cleanUsername || DEFAULT_HERO_USERNAME,
      totalKills: totalKillsLive,
      showBattleHud: battleCfg.showBattleHud !== false,
      compassDeg: compassLive.deg,
      compassLabel: compassLive.cardinal,
      zoneCode: zoneCodeLive,
      radarSweepDeg: radarSweepDegLive,
      weaponHud: weaponHudLive,
      minimapBlips: minimapBlipsLive,
      killFeed: state.battleKillFeed,
      streakCount: deps.battleStreak.count,
      streakLabel: streakActiveLabel,
      activeEventBadge: activeEventBadgeLive,
      comboCount: heroEvo.comboCount,
      score: heroEvo.score,
      scoreMult: heroEvo.multiplier,
      weaponLevel: heroEvo.level,
      weaponTierLabel: heroEvo.tierLabel,
      evolutionPct: heroEvo.progressPct,
      kothProgressPct: battleCfg.battleMode === 'koth' ? Math.round(kothZone.progressPct) : undefined,
      kothStatus: battleCfg.battleMode === 'koth' ? kothZone.status : undefined,
      kothCaptures: battleCfg.battleMode === 'koth' ? kothZone.capturesCount : undefined,
      derbyRingRadius: battleCfg.battleMode === 'derby' ? Math.round(derbyRingRadiusLive) : undefined,
      telegraphWarning: activeBossTelegraph,
    });
  }
}
