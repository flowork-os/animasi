import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  buildFragileBridgeHudSnapshot,
  createFragileBridgeState,
  stepFragileBridgeState,
  type FragileBridgeEvent,
  type FragileBridgeHudSnapshot,
  type FragileBridgePlan,
  type FragileBridgeState,
} from '../../sim/fragileBridge/index.ts';
import { makeBridgeGroundSampler, type FragileBridgeStage } from '../fragileBridge3d.ts';
import { createFragileBridgeAudio, type FragileBridgeAudioController } from '../fragileBridgeAudio.ts';
import type { SimulatorViewportProps } from './types.ts';

const FIXED_DT = 1 / 60;

export interface FragileBridgeStageState {
  currState: FragileBridgeState | null;
  accum: number;
  boundSeq: number;
  lastHudPushAt: number;
  audio: FragileBridgeAudioController | null;
  smoothLook: THREE.Vector3;
  latestHud: FragileBridgeHudSnapshot | null;
  doneHoldSec: number;
  loopFiredForSeq: number;
}

export interface FragileBridgeStageDeps {
  stage: FragileBridgeStage;
  waterMesh: THREE.Mesh;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  camPosTarget: THREE.Vector3;
  syncAdBillboards: (force?: boolean) => void;
}

export function disposeFragileBridgeRuntime(
  stage: FragileBridgeStage,
  state: FragileBridgeStageState,
  cur: SimulatorViewportProps,
  syncAdBillboards?: (force?: boolean) => void,
): void {
  state.boundSeq = -1;
  state.currState = null;
  state.accum = 0;
  state.latestHud = null;
  state.doneHoldSec = 0;
  state.loopFiredForSeq = -1;
  if (state.audio) {
    state.audio.dispose();
    state.audio = null;
  }
  stage.root.visible = false;
  stage.dispose();
  cur.onFragileBridgeHud?.(null);
  syncAdBillboards?.(true);
}

export function stepFragileBridgeStage(
  deps: FragileBridgeStageDeps,
  state: FragileBridgeStageState,
  cur: SimulatorViewportProps,
  plan: FragileBridgePlan | null,
  dt: number,
  clockElapsed: number,
): void {
  const seq = cur.fragileBridgeRunSeq ?? 0;

  if (plan && cur.mode === 'play') {
    const isPortrait = cur.recordAspect === '9:16' || deps.camera.aspect < 0.85;
    let snapCamera = false;

    if (seq !== state.boundSeq) {
      state.boundSeq = seq;
      state.accum = 0;
      state.doneHoldSec = 0;
      state.loopFiredForSeq = -1;
      snapCamera = true;
      deps.controls.enabled = false;
      deps.stage.root.visible = true;

      if (state.audio) {
        state.audio.dispose();
        state.audio = null;
      }
      const audio = createFragileBridgeAudio();
      audio.setMuted(Boolean(cur.fragileBridgeMuted));
      audio.setPaused(Boolean(cur.fragileBridgePaused));
      state.audio = audio;

      const minWaterY = deps.waterMesh.visible ? deps.waterMesh.position.y : -999;
      const sampleY = makeBridgeGroundSampler(cur.terrain, minWaterY);
      const adItems = cur.adBillboardsConfig?.items ?? [];
      deps.stage.populate(plan, sampleY, adItems);
      deps.syncAdBillboards(true);

      const initial = createFragileBridgeState(plan);
      state.currState = initial;
      const startFocus = deps.stage.applyState(initial, [], 0);
      state.smoothLook.copy(startFocus);

      const hud = buildFragileBridgeHudSnapshot(plan, initial);
      state.latestHud = hud;
      state.lastHudPushAt = clockElapsed;
      cur.onFragileBridgeHud?.(hud);
    }

    if (state.audio) {
      state.audio.setMuted(Boolean(cur.fragileBridgeMuted));
      state.audio.setPaused(Boolean(cur.fragileBridgePaused));
    }

    if (state.currState) {
      let pendingEvents: FragileBridgeEvent[] = [];
      let hadEvents = false;
      if (!cur.fragileBridgePaused) {
        state.accum = Math.min(state.accum + dt, FIXED_DT * 4);
        while (state.accum >= FIXED_DT) {
          const stepped = stepFragileBridgeState(state.currState, plan, FIXED_DT);
          state.currState = stepped.state;
          if (stepped.events.length > 0) pendingEvents.push(...stepped.events);
          state.accum -= FIXED_DT;
        }

        const focus = deps.stage.applyState(state.currState, pendingEvents, dt);
        const activeContender = plan.contenders[state.currState.activeIndex] ?? plan.contenders[0];
        const engActive = state.currState.phase === 'approach' || state.currState.phase === 'crossing' || state.currState.phase === 'wash_finish';
        state.audio?.updateEngine(activeContender.assetId, state.currState.vehicleSpeed, state.currState.timeScale, engActive);
        if (pendingEvents.length > 0) {
          hadEvents = true;
          state.audio?.handleEvents(pendingEvents, plan.lang);
          pendingEvents = [];
        }

        if (state.currState.phase === 'done') {
          state.doneHoldSec += dt;
          if (state.doneHoldSec >= 0.9 && state.loopFiredForSeq !== seq) {
            state.loopFiredForSeq = seq;
            cur.onFragileBridgeLoopNext?.();
          }
        } else {
          state.doneHoldSec = 0;
        }

        const st = state.currState;
        const deckY = deps.stage.getDeckY();
        const shake = st.cameraShake * 0.35;
        const t = st.elapsedSec;
        if (st.phase === 'intro_guess' || st.phase === 'countdown') {
          deps.camPosTarget.set(
            isPortrait ? 0 : 2.0,
            deckY + (isPortrait ? 5.8 : 4.8),
            plan.startZ - (isPortrait ? 16.2 : 13.8),
          );
        } else if (st.phase === 'finale' || st.phase === 'done') {
          deps.camPosTarget.set(
            Math.sin(t * 0.55) * 14,
            deckY + (isPortrait ? 7.0 : 6.0),
            plan.washZ - Math.cos(t * 0.55) * 16,
          );
        } else {
          const back = isPortrait ? 13.5 : 11.5;
          const side = st.phase === 'splash_slowmo' ? (isPortrait ? 7.2 : 9.0) : (isPortrait ? 4.4 : 6.0);
          deps.camPosTarget.set(
            side + Math.sin(t * 36) * shake,
            deckY + (isPortrait ? 5.2 : 4.2),
            Math.max(plan.startZ - 11, st.vehicleZ - back) + Math.cos(t * 31) * shake,
          );
        }

        if (snapCamera) deps.camera.position.copy(deps.camPosTarget);
        else deps.camera.position.lerp(deps.camPosTarget, 1 - Math.exp(-4.0 * dt));

        state.smoothLook.lerp(focus, 1 - Math.exp(-5.0 * dt));
        deps.controls.target.copy(state.smoothLook);
        deps.camera.lookAt(state.smoothLook);
      } else if (snapCamera) {
        deps.camera.lookAt(state.smoothLook);
      }

      const hud = buildFragileBridgeHudSnapshot(plan, state.currState);
      state.latestHud = hud;
      if (clockElapsed - state.lastHudPushAt >= 0.08 || hadEvents) {
        state.lastHudPushAt = clockElapsed;
        cur.onFragileBridgeHud?.(hud);
      }
    }
  } else if (state.boundSeq !== -1) {
    disposeFragileBridgeRuntime(deps.stage, state, cur, deps.syncAdBillboards);
  }
}
