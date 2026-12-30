import * as THREE from 'three';
import {
  HERO_SKIN_PRESETS,
  computeAirDropSpawn,
  type BattleAgentState,
  type BattleCameraPreset,
  type BattleSettings,
} from '../../sim/battle.ts';
import type { HeroEvolutionState } from '../../sim/battleV4.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { ModelRig } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface ActiveAirDropState {
  x: number;
  y: number;
  z: number;
  groundY: number;
  landed: boolean;
  color: string;
  spawnedAt: number;
}

export interface BattleHookAndAuraState {
  battleHookDone: boolean;
  cameraShake: number;
  activeAirDrop: ActiveAirDropState | null;
  battleNextAirDropAt: number;
}

export interface BattleHookAndAuraDeps {
  heroAuraMat: THREE.MeshBasicMaterial;
  heroAuraRing: THREE.Mesh;
  airDropGroup: THREE.Group;
  adCrate: THREE.Mesh;
  adCrateMat: THREE.MeshStandardMaterial;
  adCanopy: THREE.Group;
  adBeaconRing: THREE.Mesh;
  adBeaconMat: THREE.MeshBasicMaterial;
  battleAgentMap: Map<string, BattleAgentState>;
  realisticVfx: RealisticVfxSystem;
  weaponFx: WeaponVisualSystem;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  emitHitMarker: (kind: 'hit' | 'kill') => void;
}

export function stepBattleHookAuraAndAirDrop(
  deps: BattleHookAndAuraDeps,
  state: BattleHookAndAuraState,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  battleCfg: BattleSettings,
  battleHeroEntry: { rig: ModelRig; meta: SceneObject } | null | undefined,
  heroId: string | null,
  heroEvo: HeroEvolutionState,
  battleEffectiveCamPreset: BattleCameraPreset,
  battleStartElapsed: number,
  battleHookTriggerAt: number,
  arenaLimit: number,
  dt: number,
  clockElapsed: number,
): void {
  if (!state.battleHookDone && battleCfg.openingHook !== false && battleHeroEntry && clockElapsed - battleStartElapsed >= battleHookTriggerAt) {
    state.battleHookDone = true;
    const hp = battleHeroEntry.rig.root.position;
    const hy = battleHeroEntry.rig.root.rotation.y;
    const hx = hp.x - Math.sin(hy) * 16;
    const hz = hp.z - Math.cos(hy) * 16;
    const hookPos = new THREE.Vector3(hx, deps.sampleWorldGround(cur.terrain, objs, hx, hz) + 0.6, hz);
    deps.realisticVfx.emitExplosionPlume(hookPos);
    deps.realisticVfx.emitFlame(hookPos, 2.2, 1.3);
    deps.realisticVfx.emitSparks(hookPos, 28, 1.9);
    deps.weaponFx.spawnWave(hookPos, 18, 0.72, '#f97316');
    state.cameraShake = Math.max(state.cameraShake, 0.48);
    cur.audioEngine.playExplosion(0.85, { priority: true, distanceScale: 1 });
  }

  if (battleHeroEntry && battleHeroEntry.rig.root.visible) {
    const skinPreset = HERO_SKIN_PRESETS.find((s) => s.id === battleCfg.heroSkin) ?? HERO_SKIN_PRESETS[1];
    const evoColor = battleCfg.comboEvolution !== false && heroEvo.level >= 2 ? heroEvo.auraColor : skinPreset.auraColor;
    const evoScale = battleCfg.comboEvolution !== false ? 1 + (heroEvo.level - 1) * 0.16 : 1;
    deps.heroAuraMat.color.set(evoColor);
    deps.heroAuraRing.position.set(
      battleHeroEntry.rig.root.position.x,
      battleHeroEntry.rig.root.position.y + 0.24,
      battleHeroEntry.rig.root.position.z,
    );
    deps.heroAuraRing.scale.setScalar((1 + Math.sin(clockElapsed * 6.5) * 0.14) * evoScale);
    deps.heroAuraRing.rotation.y += dt * (1.4 + (heroEvo.level - 1) * 0.6);
    deps.heroAuraRing.visible = battleEffectiveCamPreset !== 'sniper';
    if (Math.random() < 0.26 && battleEffectiveCamPreset !== 'sniper') {
      deps.realisticVfx.emitMist(battleHeroEntry.rig.root.position, skinPreset.trailColor, 1, 0.55);
    }
  } else {
    deps.heroAuraRing.visible = false;
  }

  if (battleCfg.airDrops !== false && battleHeroEntry) {
    if (!state.activeAirDrop && clockElapsed >= state.battleNextAirDropAt) {
      const sp = computeAirDropSpawn(battleHeroEntry.rig.root.position, arenaLimit, clockElapsed * 3.1);
      const gy = deps.sampleWorldGround(cur.terrain, objs, sp.x, sp.z);
      state.activeAirDrop = { x: sp.x, y: sp.startY, z: sp.z, groundY: gy, landed: false, color: sp.color, spawnedAt: clockElapsed };
      deps.adCrateMat.color.set(sp.color);
      deps.adCrateMat.emissive.set(sp.color);
      deps.adBeaconMat.color.set(sp.color);
      deps.adCanopy.visible = true;
      deps.airDropGroup.visible = true;
    }
    if (state.activeAirDrop) {
      if (!state.activeAirDrop.landed) {
        state.activeAirDrop.y = Math.max(state.activeAirDrop.groundY, state.activeAirDrop.y - dt * 7.8);
        if (Math.random() < 0.45) {
          deps.realisticVfx.emitSmoke(new THREE.Vector3(state.activeAirDrop.x, state.activeAirDrop.y + 1.4, state.activeAirDrop.z), state.activeAirDrop.color, 1, 0.95, 0.5);
        }
        if (state.activeAirDrop.y <= state.activeAirDrop.groundY + 0.05) {
          state.activeAirDrop.landed = true;
          deps.adCanopy.visible = false;
          deps.weaponFx.spawnWave(new THREE.Vector3(state.activeAirDrop.x, state.activeAirDrop.groundY, state.activeAirDrop.z), 9, 0.5, state.activeAirDrop.color);
        }
      }
      deps.airDropGroup.position.set(state.activeAirDrop.x, state.activeAirDrop.y, state.activeAirDrop.z);
      deps.adCrate.rotation.y += dt * 0.9;
      deps.adBeaconRing.scale.setScalar(1 + Math.sin(clockElapsed * 6) * 0.25);

      const distHero = Math.hypot(
        battleHeroEntry.rig.root.position.x - state.activeAirDrop.x,
        battleHeroEntry.rig.root.position.z - state.activeAirDrop.z,
      );
      if ((state.activeAirDrop.landed && distHero < 8.5) || clockElapsed - state.activeAirDrop.spawnedAt > 24) {
        if (state.activeAirDrop.landed && distHero < 8.5) {
          const pt = new THREE.Vector3(state.activeAirDrop.x, state.activeAirDrop.groundY + 1, state.activeAirDrop.z);
          deps.weaponFx.spawnWave(pt, 16, 0.65, '#facc15');
          deps.realisticVfx.emitSparks(pt, 26, 1.7);
          const hBag = heroId ? deps.battleAgentMap.get(heroId) : undefined;
          if (hBag) hBag.hp = 1.0;
          cur.audioEngine.playExplosion(0.55, { priority: true, distanceScale: 1 });
          cur.audioEngine.playVocalReaction('cheer', { priority: true, distanceScale: 0.88 });
          cur.onAirDropPickup?.();
          deps.emitHitMarker('kill');
        }
        state.activeAirDrop = null;
        deps.airDropGroup.visible = false;
        state.battleNextAirDropAt = clockElapsed + 11;
      }
    }
  } else {
    deps.airDropGroup.visible = false;
    state.activeAirDrop = null;
  }
}
