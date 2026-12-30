import { computeMonsterStompPose } from '../../sim/actorModes.ts';
import {
  isHeroCharacter,
  isMonsterAsset,
  isNaturalNightHeroAsset,
  isNinjaAsset,
} from '../../sim/battle.ts';
import {
  createLivingWanderState,
  shouldLivingCreatureRoam,
  stepLivingCreatureWander,
  type LivingWanderState,
} from '../../sim/livingWorld.ts';
import type { VehicleDynState } from '../../sim/physics.ts';
import type { SpellingLayout } from '../../sim/spelling.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { ModelRig } from '../models.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface LivingWorldRoamDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  livingAgentMap: Map<string, LivingWanderState>;
  knockbackMap: Map<string, unknown>;
  smashFlyMap: Map<string, unknown>;
  spellingHiddenIds: Set<string>;
  brokenSet: Set<string>;
  waterMesh: { visible: boolean };
  hashPhaseSeed: (id: string) => number;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  animateRobloxWalkPose: (rig: ModelRig, id: string, speed: number, holding: boolean, isNinja: boolean) => void;
}

export function stepLivingWorldRoam(
  deps: LivingWorldRoamDeps,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  spellingActiveNow: boolean,
  spellingLayout: SpellingLayout | null,
  spellingFocusEntry: { rig: ModelRig; meta: SceneObject } | null | undefined,
  activeControlId: string | null,
  activeBiomeWaterBaseY: number,
  boundsHalf: number,
  dt: number,
  clockElapsed: number,
): void {
  if (cur.runSettings.paused) return;

  const battleActiveForLiving = Boolean(cur.battleSettings?.active) && !spellingActiveNow;
  const livingArenaLimit = Math.max(78, boundsHalf - 14);
  const livingCorridorOpts =
    spellingActiveNow && spellingLayout ? { corridorLayout: spellingLayout, corridorMargin: 13.5 } : undefined;
  const livingCtx = {
    paused: cur.runSettings.paused,
    spellingActive: spellingActiveNow,
    spellingRunnerId: spellingFocusEntry?.meta.id ?? null,
    battleActive: battleActiveForLiving,
    runActive: cur.runSettings.active,
    isPlayMode: cur.mode === 'play',
    activeControlId,
    selectedId: cur.selectedId,
    hiddenIds: deps.spellingHiddenIds,
    brokenIds: deps.brokenSet,
  };

  deps.rigMap.forEach((entry, id) => {
    if (deps.knockbackMap.has(id) || deps.smashFlyMap.has(id)) return;
    if (!shouldLivingCreatureRoam(entry.meta, livingCtx)) return;

    let agent = deps.livingAgentMap.get(id);
    if (!agent) {
      agent = createLivingWanderState(
        id, entry.rig.root.position.x, entry.rig.root.position.z,
        entry.meta.assetId, entry.meta.interaction, livingArenaLimit,
        clockElapsed, livingCorridorOpts,
      );
      deps.livingAgentMap.set(id, agent);
    }

    const prevX = entry.rig.root.position.x;
    const prevZ = entry.rig.root.position.z;
    const step = stepLivingCreatureWander(
      agent, prevX, prevZ, entry.rig.root.rotation.y,
      entry.meta.assetId, entry.meta.interaction, livingArenaLimit,
      dt, clockElapsed, livingCorridorOpts,
    );

    let finalX = step.x;
    let finalZ = step.z;
    let finalY = deps.sampleWorldGround(cur.terrain, objs, finalX, finalZ);
    if (deps.waterMesh.visible && finalY < activeBiomeWaterBaseY - 0.15) {
      const prevY = deps.sampleWorldGround(cur.terrain, objs, prevX, prevZ);
      if (prevY >= activeBiomeWaterBaseY - 0.15) {
        finalX = prevX; finalZ = prevZ; finalY = prevY;
        deps.livingAgentMap.delete(id);
      }
    }

    entry.rig.root.position.set(finalX, finalY, finalZ);
    entry.rig.root.rotation.y = step.rotationY;
    entry.shadowDisc.position.set(finalX, finalY + 0.04, finalZ);

    if (isHeroCharacter(entry.meta) && !isNaturalNightHeroAsset(entry.meta)) {
      deps.animateRobloxWalkPose(entry.rig, id, step.speed, false, isNinjaAsset(entry.meta));
    } else if (isMonsterAsset(entry.meta)) {
      const mp = computeMonsterStompPose(clockElapsed, step.speed, deps.hashPhaseSeed(id), null);
      if (entry.rig.limbs.length >= 4) {
        entry.rig.limbs[0].rotation.x = mp.legLX;
        entry.rig.limbs[1].rotation.x = mp.legRX;
        entry.rig.limbs[2].rotation.x = mp.armLX;
        entry.rig.limbs[3].rotation.x = mp.armRX;
      }
      entry.rig.bodyGroup.position.y = mp.bodyY;
      entry.rig.bodyGroup.rotation.set(mp.bodyPitch, 0, mp.bodyRoll);
    } else if (entry.meta.interaction === 'character' && !isNaturalNightHeroAsset(entry.meta)) {
      const amp = step.speed > 0.25 ? 0.56 : 0.04;
      entry.rig.limbs.forEach((l, i) => { l.rotation.x = Math.sin(clockElapsed * 9 + i * Math.PI) * amp; });
      entry.rig.bodyGroup.position.y = step.speed > 0.25 ? Math.abs(Math.sin(clockElapsed * 9)) * 0.1 : 0;
      entry.rig.bodyGroup.rotation.set(0, 0, 0);
    }

    const prevDyn = deps.dynMap.get(id) ?? {
      position: { x: finalX, y: finalY, z: finalZ },
      rotationY: step.rotationY, speed: step.speed,
      steerAngle: 0, wheelSpin: 0, pitch: 0, roll: 0, verticalVel: 0,
    };
    prevDyn.position = { x: finalX, y: finalY, z: finalZ };
    prevDyn.rotationY = step.rotationY;
    prevDyn.speed = step.speed;
    deps.dynMap.set(id, prevDyn);
  });
}
