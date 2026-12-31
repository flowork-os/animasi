import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  buildSqueezeGateHudSnapshot,
  createSqueezeGateState,
  stepSqueezeGateState,
  type SqueezeGateEvent,
  type SqueezeGateHudSnapshot,
  type SqueezeGatePlan,
  type SqueezeGateState,
} from '../../sim/squeezeGate/index.ts';
import { makeSqueezeGroundSampler, type SqueezeGateStage } from '../squeezeGate3d.ts';
import { createSqueezeGateAudio, type SqueezeGateAudioController } from '../squeezeGateAudio.ts';
import type { SimulatorViewportProps } from './types.ts';

const FIXED_DT = 1 / 60;

export interface SqueezeGateStageState {
  currState: SqueezeGateState | null;
  accum: number;
  boundSeq: number;
  lastHudPushAt: number;
  audio: SqueezeGateAudioController | null;
  smoothLook: THREE.Vector3;
  latestHud: SqueezeGateHudSnapshot | null;
  doneHoldSec: number;
  loopFiredForSeq: number;
}

export interface SqueezeGateStageDeps {
  stage: SqueezeGateStage;
  waterMesh: THREE.Mesh;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  camPosTarget: THREE.Vector3;
  syncAdBillboards: (force?: boolean) => void;
}

export function disposeSqueezeGateRuntime(
  stage: SqueezeGateStage,
  state: SqueezeGateStageState,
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
  cur.onSqueezeGateHud?.(null);
  syncAdBillboards?.(true);
}

export function stepSqueezeGateStage(
  deps: SqueezeGateStageDeps,
  state: SqueezeGateStageState,
  cur: SimulatorViewportProps,
  plan: SqueezeGatePlan | null,
  dt: number,
  clockElapsed: number,
): void {
  const seq = cur.squeezeGateRunSeq ?? 0;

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
      const audio = createSqueezeGateAudio();
      audio.setMuted(Boolean(cur.squeezeGateMuted));
      audio.setPaused(Boolean(cur.squeezeGatePaused));
      state.audio = audio;

      const minWaterY = deps.waterMesh.visible ? deps.waterMesh.position.y : -999;
      const sampleY = makeSqueezeGroundSampler(cur.terrain, minWaterY);
      const adItems = cur.adBillboardsConfig?.items ?? [];
      deps.stage.populate(plan, sampleY, adItems);
      deps.syncAdBillboards(true);

      const initial = createSqueezeGateState(plan);
      state.currState = initial;
      const startFocus = deps.stage.applyState(initial, [], 0);
      state.smoothLook.set(0, startFocus.y, startFocus.z);

      const hud = buildSqueezeGateHudSnapshot(plan, initial);
      state.latestHud = hud;
      state.lastHudPushAt = clockElapsed;
      cur.onSqueezeGateHud?.(hud);
    }

    if (state.audio) {
      state.audio.setMuted(Boolean(cur.squeezeGateMuted));
      state.audio.setPaused(Boolean(cur.squeezeGatePaused));
    }

    if (state.currState) {
      let pendingEvents: SqueezeGateEvent[] = [];
      let hadEvents = false;
      if (!cur.squeezeGatePaused) {
        state.accum = Math.min(state.accum + dt, FIXED_DT * 4);
        while (state.accum >= FIXED_DT) {
          const stepped = stepSqueezeGateState(state.currState, plan, FIXED_DT);
          state.currState = stepped.state;
          if (stepped.events.length > 0) pendingEvents.push(...stepped.events);
          state.accum -= FIXED_DT;
        }

        const focus = deps.stage.applyState(state.currState, pendingEvents, dt);
        const activeContender = plan.contenders[state.currState.activeIndex] ?? plan.contenders[0];
        const engActive = state.currState.phase === 'approach' || state.currState.phase === 'pass';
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
            cur.onSqueezeGateLoopNext?.();
          }
        } else {
          state.doneHoldSec = 0;
        }

        const st = state.currState;
        const shake = st.cameraShake * 0.42;
        const t = st.elapsedSec;
        if (st.phase === 'intro_guess' || st.phase === 'countdown') {
          const carGroundY = deps.waterMesh.visible
            ? Math.max(deps.waterMesh.position.y + 0.35, focus.y - 4.4)
            : focus.y - 4.4;
          deps.camPosTarget.set(
            isPortrait ? 2.6 : 3.8,
            carGroundY + (isPortrait ? 3.8 : 3.4),
            plan.startZ - (isPortrait ? 9.5 : 8.8),
          );
        } else if (st.phase === 'finale' || st.phase === 'done') {
          deps.camPosTarget.set(
            Math.sin(t * 0.55) * 16,
            focus.y + (isPortrait ? 7.8 : 6.6),
            plan.gateZ - Math.cos(t * 0.55) * 18,
          );
        } else {
          const back = isPortrait ? 13.5 : 11.2;
          const side = st.phase === 'bonk_slowmo' ? (isPortrait ? 6.8 : 8.2) : (isPortrait ? 4.0 : 5.4);
          deps.camPosTarget.set(
            focus.x + side + Math.sin(t * 39) * shake,
            focus.y + (isPortrait ? 4.4 : 3.6),
            Math.max(plan.startZ - 11, st.vehicleZ - back) + Math.cos(t * 33) * shake,
          );
        }

        if (snapCamera) {
          deps.camera.position.copy(deps.camPosTarget);
        } else {
          deps.camera.position.lerp(deps.camPosTarget, 1 - Math.exp(-4.0 * dt));
        }
        const targetLookY = st.phase === 'intro_guess' || st.phase === 'countdown' ? focus.y : focus.y + 0.5;
        state.smoothLook.lerp(new THREE.Vector3(focus.x, targetLookY, focus.z), 1 - Math.exp(-5.0 * dt));
        deps.controls.target.copy(state.smoothLook);
        deps.camera.lookAt(state.smoothLook);
      } else if (snapCamera) {
        deps.camera.lookAt(state.smoothLook);
      }

      const hud = buildSqueezeGateHudSnapshot(plan, state.currState);
      state.latestHud = hud;
      if (clockElapsed - state.lastHudPushAt >= 0.08 || hadEvents) {
        state.lastHudPushAt = clockElapsed;
        cur.onSqueezeGateHud?.(hud);
      }
    }
  } else if (state.boundSeq !== -1) {
    disposeSqueezeGateRuntime(deps.stage, state, cur, deps.syncAdBillboards);
  }
}
