import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  buildTugHudSnapshot,
  createTugState,
  stepTugState,
  type TugEvent,
  type TugHudSnapshot,
  type TugPlan,
  type TugState,
} from '../../sim/tugOfWar/index.ts';
import { createTugOfWarAudio, type TugAudioController } from '../tugOfWarAudio.ts';
import type { TugOfWarStage } from '../tugOfWar3d.ts';
import { computeSafeTugArenaBaseY } from '../tugArenaBuilder.ts';
import type { SimulatorViewportProps } from './types.ts';

const FIXED_DT = 1 / 60;

export interface TugOfWarStageState {
  currState: TugState | null;
  accum: number;
  boundSeq: number;
  lastHudPushAt: number;
  audio: TugAudioController | null;
  smoothLook: THREE.Vector3;
  latestHud: TugHudSnapshot | null;
  champHoldSec: number;
  loopFiredForSeq: number;
}

export interface TugOfWarStageDeps {
  stage: TugOfWarStage;
  waterMesh: THREE.Mesh;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  camPosTarget: THREE.Vector3;
  syncAdBillboards: (force?: boolean) => void;
}

export function disposeTugOfWarRuntime(
  stage: TugOfWarStage,
  state: TugOfWarStageState,
  cur: SimulatorViewportProps,
  syncAdBillboards?: (force?: boolean) => void,
): void {
  state.boundSeq = -1;
  state.currState = null;
  state.accum = 0;
  state.latestHud = null;
  state.champHoldSec = 0;
  state.loopFiredForSeq = -1;
  if (state.audio) {
    state.audio.dispose();
    state.audio = null;
  }
  stage.root.visible = false;
  stage.dispose();
  cur.onTugOfWarHud?.(null);
  syncAdBillboards?.(true);
}

export function stepTugOfWarStage(
  deps: TugOfWarStageDeps,
  state: TugOfWarStageState,
  cur: SimulatorViewportProps,
  plan: TugPlan | null,
  dt: number,
  clockElapsed: number,
): void {
  const seq = cur.tugOfWarRunSeq ?? 0;

  if (plan && cur.mode === 'play') {
    const isPortrait = cur.recordAspect === '9:16' || deps.camera.aspect < 0.85;
    let snapCamera = false;

    if (seq !== state.boundSeq) {
      state.boundSeq = seq;
      state.accum = 0;
      state.champHoldSec = 0;
      state.loopFiredForSeq = -1;
      snapCamera = true;
      deps.controls.enabled = false;
      deps.stage.root.visible = true;

      if (state.audio) {
        state.audio.dispose();
        state.audio = null;
      }
      const audio = createTugOfWarAudio(plan.contenders[0]?.assetId ?? 'monster_truck');
      audio.setMuted(Boolean(cur.tugOfWarMuted));
      audio.setPaused(Boolean(cur.tugOfWarPaused));
      state.audio = audio;

      const minWaterY = deps.waterMesh.visible ? deps.waterMesh.position.y : -999;
      let baseY = computeSafeTugArenaBaseY(cur.terrain, plan, minWaterY);
      const halfZ = plan.bridgeLength * 0.58;
      const halfX = plan.bridgeWidth * 0.72;
      for (const obj of cur.objects) {
        if (!obj.visible) continue;
        if (Math.abs(obj.position.x) <= halfX && Math.abs(obj.position.z) <= halfZ) {
          const estTop = obj.position.y + Math.max(4.5, (obj.scale || 1) * 6.0);
          baseY = Math.max(baseY, estTop + 2.2);
        }
      }
      const adItems = cur.adBillboardsConfig?.items ?? [];
      deps.stage.populate(plan, baseY, adItems);
      deps.syncAdBillboards(true);

      const initial = createTugState(plan);
      state.currState = initial;
      state.smoothLook.set(0, baseY + 1.8, 0);

      const hud = buildTugHudSnapshot(plan, initial);
      state.latestHud = hud;
      state.lastHudPushAt = clockElapsed;
      cur.onTugOfWarHud?.(hud);
    }

    if (state.audio) {
      state.audio.setMuted(Boolean(cur.tugOfWarMuted));
      state.audio.setPaused(Boolean(cur.tugOfWarPaused));
    }

    if (state.currState) {
      let pendingEvents: TugEvent[] = [];
      let hadEvents = false;
      if (!cur.tugOfWarPaused) {
        state.accum = Math.min(state.accum + dt, FIXED_DT * 4);
        while (state.accum >= FIXED_DT) {
          const stepped = stepTugState(state.currState, plan, FIXED_DT);
          state.currState = stepped.state;
          if (stepped.events.length > 0) pendingEvents.push(...stepped.events);
          state.accum -= FIXED_DT;
        }

        const focus = deps.stage.applyState(state.currState, pendingEvents, dt);
        const active = state.currState.phase === 'clashing' || state.currState.phase === 'ko_slowmo';
        const slipAvg = (state.currState.left.slip01 + state.currState.right.slip01) * 0.5;
        state.audio?.updateEngine(slipAvg, state.currState.timeScale, active);
        if (pendingEvents.length > 0) {
          hadEvents = true;
          state.audio?.handleEvents(pendingEvents, plan.lang);
          pendingEvents = [];
        }

        if (state.currState.phase === 'champion') {
          state.champHoldSec += dt;
          if (state.champHoldSec >= 4.0 && state.loopFiredForSeq !== seq) {
            state.loopFiredForSeq = seq;
            cur.onTugOfWarLoopNext?.();
          }
        } else {
          state.champHoldSec = 0;
        }

        const t = state.currState.elapsedSec;
        const isSlowMo = state.currState.timeScale < 0.85;
        const isFalling = state.currState.left.falling || state.currState.right.falling;
        const shake = state.currState.cameraShake * 0.4;
        const distX = -(isFalling ? (isPortrait ? 31.0 : 28.0) : isSlowMo ? 19.0 : (isPortrait ? 24.5 : 22.0));
        const heightY = isFalling ? 11.2 : isSlowMo ? 6.4 : (isPortrait ? 9.8 : 7.4);
        const swayZ = isFalling ? 0 : Math.sin(t * 0.35) * 3.8;
        deps.camPosTarget.set(
          distX + Math.sin(t * 44) * shake,
          focus.y + heightY + Math.cos(t * 39) * shake,
          focus.z + swayZ,
        );
        if (snapCamera) {
          deps.camera.position.copy(deps.camPosTarget);
        } else {
          deps.camera.position.lerp(deps.camPosTarget, 1 - Math.exp(-5.8 * dt));
        }
        state.smoothLook.lerp(new THREE.Vector3(0, focus.y + 0.6, focus.z), 1 - Math.exp(-6.5 * dt));
        deps.controls.target.copy(state.smoothLook);
        deps.camera.lookAt(state.smoothLook);
      } else if (snapCamera) {
        deps.camera.lookAt(state.smoothLook);
      }

      const hud = buildTugHudSnapshot(plan, state.currState);
      state.latestHud = hud;
      if (clockElapsed - state.lastHudPushAt >= 0.08 || hadEvents) {
        state.lastHudPushAt = clockElapsed;
        cur.onTugOfWarHud?.(hud);
      }
    }
  } else if (state.boundSeq !== -1) {
    disposeTugOfWarRuntime(deps.stage, state, cur, deps.syncAdBillboards);
  }
}
