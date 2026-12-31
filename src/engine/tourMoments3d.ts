import * as THREE from 'three';
import type { TourMomentRuntimeState, TourMomentsPlan } from '../sim/tourMoments/index.ts';
import type { SceneObject, TerrainState } from '../sim/types.ts';
import { buildCarWashArchProp, type CarWashArchHandle } from './tourMoments/carWashArch.ts';
import { buildBridgeCountProp, type BridgeBuildPropHandle } from './tourMoments/bridgeBuild.ts';
import { buildPatternGateProp, type PatternGatePropHandle } from './tourMoments/patternGate.ts';
import {
  buildColorSplashProp,
  buildGarageMatchProp,
  buildTrafficLightProp,
  type Batch1PropHandle,
} from './tourMoments/batch1StageProps.ts';
import {
  buildShadowStopProp,
  buildSoundMysteryProp,
} from './tourMoments/batch1QuizProps.ts';
import {
  buildAnimalCrossingProp,
  buildMudPitProp,
} from './tourMoments/batch2NatureProps.ts';
import {
  buildJumpRampRingProp,
  buildRailCrossingProp,
  buildTollGateCountProp,
} from './tourMoments/batch2TrackProps.ts';
import {
  buildCraneDropProp,
  buildPitStopRefuelProp,
  buildTunnelSurpriseProp,
} from './tourMoments/batch2bProps.ts';
import {
  buildDriveThruOrderProp,
  buildMysteryBoxSmashProp,
  buildSpotTheImpostorProp,
} from './tourMoments/batch3aProps.ts';
import { buildBatch3bProp } from './tourMoments/batch3bProps.ts';
import { buildBatch3cProp } from './tourMoments/batch3cProps.ts';
import { buildBatch3dProp } from './tourMoments/batch3dProps.ts';
import { buildBatch3dFinaleProp } from './tourMoments/batch3dFinaleProps.ts';
import { buildBatch3eProp } from './tourMoments/batch3eProps.ts';

interface MountedMomentProp {
  id: string;
  wash?: CarWashArchHandle;
  bridge?: BridgeBuildPropHandle;
  pattern?: PatternGatePropHandle;
  batch1?: Batch1PropHandle;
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
      item.batch1?.dispose();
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
      let handle: MountedMomentProp | null = null;
      if (m.kind === 'car_wash') {
        const wash = buildCarWashArchProp(isId ? m.titleId : m.titleEn);
        wash.group.position.set(m.x, gy, m.z);
        wash.group.rotation.y = m.rotY;
        root.add(wash.group);
        handle = { id: m.id, wash };
      } else if (m.kind === 'bridge_count') {
        const bridge = buildBridgeCountProp(m.plankCount ?? 5);
        bridge.group.position.set(m.x, gy, m.z);
        bridge.group.rotation.y = m.rotY;
        root.add(bridge.group);
        handle = { id: m.id, bridge };
      } else if (m.kind === 'pattern_train' && m.patternSequence && m.patternAnswer) {
        const pattern = buildPatternGateProp(m.patternSequence, m.patternAnswer, isId);
        pattern.group.position.set(m.x, gy, m.z);
        pattern.group.rotation.y = m.rotY;
        root.add(pattern.group);
        handle = { id: m.id, pattern };
      } else if (m.kind === 'color_splash') {
        const b1 = buildColorSplashProp(m, isId);
        b1.group.position.set(m.x, gy, m.z);
        b1.group.rotation.y = m.rotY;
        root.add(b1.group);
        handle = { id: m.id, batch1: b1 };
      } else if (m.kind === 'garage_match') {
        const b1 = buildGarageMatchProp(m);
        b1.group.position.set(m.x, gy, m.z);
        b1.group.rotation.y = m.rotY;
        root.add(b1.group);
        handle = { id: m.id, batch1: b1 };
      } else if (m.kind === 'shadow_stop') {
        const b1 = buildShadowStopProp(m);
        b1.group.position.set(m.x, gy, m.z);
        b1.group.rotation.y = m.rotY;
        root.add(b1.group);
        handle = { id: m.id, batch1: b1 };
      } else if (m.kind === 'sound_mystery') {
        const b1 = buildSoundMysteryProp(m);
        b1.group.position.set(m.x, gy, m.z);
        b1.group.rotation.y = m.rotY;
        root.add(b1.group);
        handle = { id: m.id, batch1: b1 };
      } else if (m.kind === 'traffic_light') {
        const b1 = buildTrafficLightProp();
        b1.group.position.set(m.x, gy, m.z);
        b1.group.rotation.y = m.rotY;
        root.add(b1.group);
        handle = { id: m.id, batch1: b1 };
      } else if (m.kind === 'mud_pit') {
        const b2 = buildMudPitProp(m);
        b2.group.position.set(m.x, gy, m.z);
        b2.group.rotation.y = m.rotY;
        root.add(b2.group);
        handle = { id: m.id, batch1: b2 };
      } else if (m.kind === 'animal_crossing') {
        const b2 = buildAnimalCrossingProp(m, isId);
        b2.group.position.set(m.x, gy, m.z);
        b2.group.rotation.y = m.rotY;
        root.add(b2.group);
        handle = { id: m.id, batch1: b2 };
      } else if (m.kind === 'rail_crossing') {
        const b2 = buildRailCrossingProp(m);
        b2.group.position.set(m.x, gy, m.z);
        b2.group.rotation.y = m.rotY;
        root.add(b2.group);
        handle = { id: m.id, batch1: b2 };
      } else if (m.kind === 'jump_ramp_ring') {
        const b2 = buildJumpRampRingProp(m, isId);
        b2.group.position.set(m.x, gy, m.z);
        b2.group.rotation.y = m.rotY;
        root.add(b2.group);
        handle = { id: m.id, batch1: b2 };
      } else if (m.kind === 'toll_gate_count') {
        const b2 = buildTollGateCountProp(m, isId);
        b2.group.position.set(m.x, gy, m.z);
        b2.group.rotation.y = m.rotY;
        root.add(b2.group);
        handle = { id: m.id, batch1: b2 };
      } else if (m.kind === 'crane_drop') {
        const b2b = buildCraneDropProp(m, isId);
        b2b.group.position.set(m.x, gy, m.z);
        b2b.group.rotation.y = m.rotY;
        root.add(b2b.group);
        handle = { id: m.id, batch1: b2b };
      } else if (m.kind === 'pit_stop_refuel') {
        const b2b = buildPitStopRefuelProp(m, isId);
        b2b.group.position.set(m.x, gy, m.z);
        b2b.group.rotation.y = m.rotY;
        root.add(b2b.group);
        handle = { id: m.id, batch1: b2b };
      } else if (m.kind === 'tunnel_surprise') {
        const b2b = buildTunnelSurpriseProp(m, isId);
        b2b.group.position.set(m.x, gy, m.z);
        b2b.group.rotation.y = m.rotY;
        root.add(b2b.group);
        handle = { id: m.id, batch1: b2b };
      } else if (m.kind === 'mystery_box_smash') {
        const b3 = buildMysteryBoxSmashProp(m, isId);
        b3.group.position.set(m.x, gy, m.z);
        b3.group.rotation.y = m.rotY;
        root.add(b3.group);
        handle = { id: m.id, batch1: b3 };
      } else if (m.kind === 'spot_the_impostor') {
        const b3 = buildSpotTheImpostorProp(m, isId);
        b3.group.position.set(m.x, gy, m.z);
        b3.group.rotation.y = m.rotY;
        root.add(b3.group);
        handle = { id: m.id, batch1: b3 };
      } else if (m.kind === 'drive_thru_order') {
        const b3 = buildDriveThruOrderProp(m, isId);
        b3.group.position.set(m.x, gy, m.z);
        b3.group.rotation.y = m.rotY;
        root.add(b3.group);
        handle = { id: m.id, batch1: b3 };
      } else {
        const b3x = buildBatch3bProp(m, isId) ?? buildBatch3cProp(m, isId) ?? buildBatch3dProp(m, isId) ?? buildBatch3dFinaleProp(m, isId) ?? buildBatch3eProp(m, isId);
        if (b3x) {
          b3x.group.position.set(m.x, gy, m.z); b3x.group.rotation.y = m.rotY; root.add(b3x.group);
          handle = { id: m.id, batch1: b3x };
        }
      }
      if (handle) mounted.push(handle);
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
      } else if (item.batch1) {
        item.batch1.update(clockSec, entry.phase, entry.completed, dt);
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
