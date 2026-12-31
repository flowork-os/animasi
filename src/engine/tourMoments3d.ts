import * as THREE from 'three';
import type { TourMomentRuntimeState, TourMomentsPlan } from '../sim/tourMoments/index.ts';
import type { SceneObject, TerrainState } from '../sim/types.ts';
import { buildCarWashArchProp, type CarWashArchHandle } from './tourMoments/carWashArch.ts';
import { buildBridgeCountProp, type BridgeBuildPropHandle } from './tourMoments/bridgeBuild.ts';
import { buildPatternGateProp, type PatternGatePropHandle } from './tourMoments/patternGate.ts';

interface MountedMomentProp {
  id: string;
  kind: 'car_wash' | 'bridge_count' | 'pattern_train';
  wash?: CarWashArchHandle;
  bridge?: BridgeBuildPropHandle;
  pattern?: PatternGatePropHandle;
}

export interface TourMomentsStageHandle {
  root: THREE.Group;
  builtSeq: number;
  build: (
    plan: TourMomentsPlan,
    terrain: TerrainState,
    objs: SceneObject[],
    sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number,
  ) => void;
  update: (runtime: TourMomentRuntimeState, clockSec: number, dt: number) => void;
  dispose: () => void;
}

export function createTourMomentsStage(): TourMomentsStageHandle {
  const root = new THREE.Group();
  root.name = 'tour_moments_stage';
  root.visible = false;

  const mounted: MountedMomentProp[] = [];
  let builtSeq = -1;

  const dispose = () => {
    for (const item of mounted) {
      item.wash?.dispose();
      item.bridge?.dispose();
      item.pattern?.dispose();
    }
    mounted.length = 0;
    while (root.children.length > 0) root.remove(root.children[0]);
    builtSeq = -1;
    root.visible = false;
  };

  const build = (
    plan: TourMomentsPlan,
    terrain: TerrainState,
    objs: SceneObject[],
    sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number,
  ) => {
    dispose();
    const isId = plan.lang === 'id';
    for (const m of plan.moments) {
      const gy = sampleWorldGround(terrain, objs, m.x, m.z);
      if (m.kind === 'car_wash') {
        const wash = buildCarWashArchProp(isId ? m.titleId : m.titleEn);
        wash.group.position.set(m.x, gy, m.z);
        wash.group.rotation.y = m.rotY;
        root.add(wash.group);
        mounted.push({ id: m.id, kind: m.kind, wash });
      } else if (m.kind === 'bridge_count') {
        const bridge = buildBridgeCountProp(m.plankCount ?? 5);
        bridge.group.position.set(m.x, gy, m.z);
        bridge.group.rotation.y = m.rotY;
        root.add(bridge.group);
        mounted.push({ id: m.id, kind: m.kind, bridge });
      } else if (m.kind === 'pattern_train' && m.patternSequence && m.patternAnswer) {
        const pattern = buildPatternGateProp(m.patternSequence, m.patternAnswer, isId);
        pattern.group.position.set(m.x, gy, m.z);
        pattern.group.rotation.y = m.rotY;
        root.add(pattern.group);
        mounted.push({ id: m.id, kind: m.kind, pattern });
      }
    }
    builtSeq = plan.seq;
    root.visible = mounted.length > 0;
  };

  const update = (runtime: TourMomentRuntimeState, clockSec: number, dt: number) => {
    if (!root.visible) return;
    for (const item of mounted) {
      const entry = runtime.entries[item.id];
      if (!entry) continue;
      if (item.wash) {
        item.wash.update(clockSec, entry.phase === 'washing', dt);
      } else if (item.bridge) {
        const isReady = entry.phase === 'bridge_ready' || entry.completed;
        item.bridge.update(clockSec, entry.completed ? 99 : entry.planksPlaced, isReady, dt);
      } else if (item.pattern) {
        const revealed = entry.phase === 'pattern_done' || entry.completed;
        item.pattern.update(clockSec, revealed);
      }
    }
  };

  return {
    root,
    get builtSeq() {
      return builtSeq;
    },
    build,
    update,
    dispose,
  };
}
