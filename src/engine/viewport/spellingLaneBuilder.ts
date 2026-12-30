import type * as THREE from 'three';
import { resolveTourMainActor } from '../../sim/actorModes.ts';
import { isLivingCreature, nudgeOutsideSpellingCorridor } from '../../sim/livingWorld.ts';
import {
  computeSpellingLayout,
  isPointInSpellingCorridor,
  parseWordList,
  sampleSpellingPath,
  type SpellingLayout,
  type SpellingRouteArchetype,
} from '../../sim/spelling.ts';
import type { SceneObject, SpellingSettings, TerrainState } from '../../sim/types.ts';
import type { SceneRigEntry } from './objectSync.ts';
import { populateSpellingLaneProps, type SpellingLetterRigItem } from './spellingLaneProps.ts';

export type { SpellingLetterRigItem };

export interface SpellingLaneState {
  layout: SpellingLayout | null;
  lastArchetype: SpellingRouteArchetype | undefined;
  targetRing: THREE.Mesh | null;
  wordsCount: number;
  wordIdx: number;
  smoothYaw: number;
  yawInit: boolean;
  camInit: boolean;
  buildKey: string;
}

export interface BuildSpellingLaneDeps {
  camera: THREE.PerspectiveCamera;
  waterMesh: THREE.Mesh;
  spellingGroup: THREE.Group;
  spellingGuideArrows: { mesh: THREE.Object3D; baseY: number; phase: number }[];
  spellingLetterRigs: SpellingLetterRigItem[];
  spellingHiddenIds: Set<string>;
  spellingRocketFiredSet: Set<number>;
  spellingBlastedSet: Set<number>;
  spellingCamLook: THREE.Vector3;
  rigMap: Map<string, SceneRigEntry>;
  brokenSet: Set<string>;
  livingAgentMap: Map<string, unknown>;
  trafficAgentMap: Map<string, unknown>;
  activeControlId: string | null;
  activeBiomeWaterBaseY: number;
  hashPhaseSeed: (id: string) => number;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
}

export function clearSpellingLaneScene(
  deps: Pick<
    BuildSpellingLaneDeps,
    | 'rigMap'
    | 'brokenSet'
    | 'spellingHiddenIds'
    | 'spellingRocketFiredSet'
    | 'spellingBlastedSet'
    | 'spellingGroup'
    | 'spellingGuideArrows'
    | 'spellingLetterRigs'
  >,
): void {
  deps.spellingHiddenIds.forEach((id) => {
    const e = deps.rigMap.get(id);
    if (e && !deps.brokenSet.has(id)) {
      e.rig.root.visible = e.meta.visible;
      e.shadowDisc.visible = e.meta.visible && e.meta.assetId !== 'road_strip';
    }
  });
  deps.spellingHiddenIds.clear();
  deps.spellingRocketFiredSet.clear();
  deps.spellingBlastedSet.clear();
  while (deps.spellingGroup.children.length > 0) {
    deps.spellingGroup.remove(deps.spellingGroup.children[0]);
  }
  deps.spellingGuideArrows.length = 0;
  deps.spellingLetterRigs.length = 0;
}

export function buildSpellingLaneScene(
  deps: BuildSpellingLaneDeps,
  cfg: SpellingSettings,
  terrainState: TerrainState,
  objs: SceneObject[],
  lastArchetype: SpellingRouteArchetype | undefined,
): SpellingLaneState | null {
  clearSpellingLaneScene(deps);
  const words = parseWordList(cfg.rawInput);
  if (words.length === 0) return null;

  const wordsCount = words.length;
  const wordIdx = ((cfg.wordIndex % words.length) + words.length) % words.length;
  const activeWord = words[wordIdx];
  const randomSeed =
    Math.floor(Math.random() * 1e9) +
    wordIdx * 997 +
    (cfg.rerollSeed ?? 0) * 7919 +
    (Date.now() % 10000);
  const layout = computeSpellingLayout(activeWord, {
    mapSize: terrainState.size,
    secondsPerLetter: cfg.secondsPerLetter,
    celebrateSec: cfg.celebrateSec,
    routeSeed: randomSeed,
    excludeArchetype: lastArchetype,
  });

  const spellArenaLim = Math.max(78, terrainState.size / 2 - 14);
  const spellRunnerChosen = resolveTourMainActor(objs, cfg.tourActorId);
  deps.rigMap.forEach((entry, id) => {
    if (id === deps.activeControlId || entry.meta.isMainVehicle || id === spellRunnerChosen?.id) return;
    if (entry.meta.assetId === 'hot_air_balloon') return;
    if (!isPointInSpellingCorridor(entry.meta.position.x, entry.meta.position.z, layout, 10.5)) return;
    if (
      isLivingCreature(entry.meta) ||
      entry.meta.interaction === 'vehicle' ||
      entry.meta.interaction === 'aircraft'
    ) {
      const nudged = nudgeOutsideSpellingCorridor(
        entry.rig.root.position.x,
        entry.rig.root.position.z,
        layout,
        14.5,
        spellArenaLim,
        Math.round(deps.hashPhaseSeed(id) * 100),
      );
      const ny = deps.sampleWorldGround(terrainState, objs, nudged.x, nudged.z);
      const isBoatOnWater =
        entry.meta.assetId === 'kapal_laut' &&
        deps.waterMesh.visible &&
        ny < deps.activeBiomeWaterBaseY;
      const elevY =
        entry.meta.interaction === 'aircraft'
          ? Math.max(ny + 11, entry.meta.position.y)
          : isBoatOnWater
            ? deps.activeBiomeWaterBaseY - 0.12
            : ny;
      entry.rig.root.position.set(nudged.x, elevY, nudged.z);
      entry.shadowDisc.position.set(nudged.x, ny + 0.04, nudged.z);
      entry.rig.root.visible = entry.meta.visible && !deps.brokenSet.has(id);
      entry.shadowDisc.visible = entry.meta.visible && !deps.brokenSet.has(id);
      deps.livingAgentMap.delete(id);
      deps.trafficAgentMap.delete(id);
    } else {
      entry.rig.root.visible = false;
      entry.shadowDisc.visible = false;
      deps.spellingHiddenIds.add(id);
    }
  });

  const targetRing = populateSpellingLaneProps({
    layout,
    terrainState,
    objs,
    spellingGroup: deps.spellingGroup,
    spellingGuideArrows: deps.spellingGuideArrows,
    spellingLetterRigs: deps.spellingLetterRigs,
    sampleWorldGround: deps.sampleWorldGround,
  });

  const approachLen = layout.letters[0]
    ? Math.max(10, Math.hypot(layout.letters[0].x - layout.startX, layout.letters[0].z - layout.startZ))
    : 0;
  const sp0 = sampleSpellingPath(layout, -approachLen);
  const gy0 = deps.sampleWorldGround(terrainState, objs, sp0.x, sp0.z);
  const fX = -Math.sin(sp0.rotationY);
  const fZ = -Math.cos(sp0.rotationY);
  deps.camera.position.set(sp0.x - fX * 14.0, gy0 + 5.6, sp0.z - fZ * 14.0);
  deps.spellingCamLook.set(sp0.x + fX * 14, gy0 + 2.0, sp0.z + fZ * 14);
  deps.camera.lookAt(deps.spellingCamLook);

  return {
    layout,
    lastArchetype: layout.archetype,
    targetRing,
    wordsCount,
    wordIdx,
    smoothYaw: sp0.rotationY,
    yawInit: true,
    camInit: true,
    buildKey: `${cfg.rawInput}|${cfg.secondsPerLetter}|${cfg.celebrateSec}|${cfg.wordIndex}|${cfg.rerollSeed ?? 0}|${terrainState.size}`,
  };
}
