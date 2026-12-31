import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  buildDominoHudSnapshot,
  createDominoState,
  stepDominoState,
  type DominoEvent,
  type DominoHudSnapshot,
  type DominoPlan,
  type DominoState,
} from '../../sim/dominoChain/index.ts';
import { makeDominoGroundSampler, type DominoChainStage } from '../dominoChain3d.ts';
import { createDominoChainAudio, type DominoAudioController } from '../dominoChainAudio.ts';
import type { SimulatorViewportProps } from './types.ts';

const FIXED_DT = 1 / 60;

export interface DominoChainStageState {
  currState: DominoState | null;
  accum: number;
  boundSeq: number;
  lastHudPushAt: number;
  audio: DominoAudioController | null;
  smoothLook: THREE.Vector3;
  latestHud: DominoHudSnapshot | null;
  doneHoldSec: number;
  loopFiredForSeq: number;
}

export interface DominoChainStageDeps {
  stage: DominoChainStage;
  waterMesh: THREE.Mesh;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  camPosTarget: THREE.Vector3;
  syncAdBillboards: (force?: boolean) => void;
}

export function disposeDominoChainRuntime(
  stage: DominoChainStage,
  state: DominoChainStageState,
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
  cur.onDominoChainHud?.(null);
  syncAdBillboards?.(true);
}

export function stepDominoChainStage(
  deps: DominoChainStageDeps,
  state: DominoChainStageState,
  cur: SimulatorViewportProps,
  plan: DominoPlan | null,
  dt: number,
  clockElapsed: number,
): void {
  const seq = cur.dominoChainRunSeq ?? 0;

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
      const audio = createDominoChainAudio(plan.heroAssetId);
      audio.setMuted(Boolean(cur.dominoChainMuted));
      audio.setPaused(Boolean(cur.dominoChainPaused));
      state.audio = audio;

      const minWaterY = deps.waterMesh.visible ? deps.waterMesh.position.y : -999;
      const sampleY = makeDominoGroundSampler(cur.terrain, minWaterY);
      const adItems = cur.adBillboardsConfig?.items ?? [];
      deps.stage.populate(plan, sampleY, adItems, minWaterY, cur.terrain);
      deps.syncAdBillboards(true);

      const initial = createDominoState(plan);
      state.currState = initial;
      state.smoothLook.set(initial.heroX, sampleY(initial.heroX, initial.heroZ) + 1.8, initial.heroZ);

      const hud = buildDominoHudSnapshot(plan, initial);
      state.latestHud = hud;
      state.lastHudPushAt = clockElapsed;
      cur.onDominoChainHud?.(hud);
    }

    if (state.audio) {
      state.audio.setMuted(Boolean(cur.dominoChainMuted));
      state.audio.setPaused(Boolean(cur.dominoChainPaused));
    }

    if (state.currState) {
      let pendingEvents: DominoEvent[] = [];
      let hadEvents = false;
      if (!cur.dominoChainPaused) {
        state.accum = Math.min(state.accum + dt, FIXED_DT * 4);
        while (state.accum >= FIXED_DT) {
          const stepped = stepDominoState(state.currState, plan, FIXED_DT);
          state.currState = stepped.state;
          if (stepped.events.length > 0) pendingEvents.push(...stepped.events);
          state.accum -= FIXED_DT;
        }

        const focus = deps.stage.applyState(state.currState, pendingEvents, dt);
        const engActive = state.currState.phase === 'launch' || state.currState.heroSpeed > 1.2;
        state.audio?.updateEngine(state.currState.heroSpeed, state.currState.timeScale, engActive);
        if (pendingEvents.length > 0) {
          hadEvents = true;
          state.audio?.handleEvents(pendingEvents, plan.lang);
          pendingEvents = [];
        }

        if (state.currState.phase === 'done') {
          state.doneHoldSec += dt;
          if (state.doneHoldSec >= 3.2 && state.loopFiredForSeq !== seq) {
            state.loopFiredForSeq = seq;
            cur.onDominoChainLoopNext?.();
          }
        } else {
          state.doneHoldSec = 0;
        }

        const st = state.currState;
        const shake = st.cameraShake * 0.35;
        const t = st.elapsedSec;
        if (st.phase === 'countdown' || st.phase === 'launch') {
          const dx = Math.sin(plan.startYawRad);
          const dz = Math.cos(plan.startYawRad);
          deps.camPosTarget.set(
            focus.x - dx * 15 + dz * 9.5,
            focus.y + (isPortrait ? 11.5 : 8.8),
            focus.z - dz * 15 - dx * 9.5,
          );
        } else if (st.phase === 'finale_slowmo' || st.phase === 'done') {
          deps.camPosTarget.set(
            focus.x + Math.sin(t * 0.65) * 14 + Math.sin(t * 41) * shake,
            focus.y + (isPortrait ? 17 : 13.5),
            focus.z + Math.cos(t * 0.65) * 14,
          );
        } else {
          // Dynamic follow wave camera framing the toppling rainbow crest
          const waveBlk = plan.blocks[Math.min(plan.blocks.length - 1, st.activeWaveIdx)];
          const sideX = Math.cos(waveBlk.yawRad);
          const sideZ = -Math.sin(waveBlk.yawRad);
          const fwdX = Math.sin(waveBlk.yawRad);
          const fwdZ = Math.cos(waveBlk.yawRad);
          const distSide = isPortrait ? 20 : 16.5;
          deps.camPosTarget.set(
            focus.x + sideX * distSide - fwdX * 10 + Math.sin(t * 41) * shake,
            focus.y + (isPortrait ? 15.5 : 12.2),
            focus.z + sideZ * distSide - fwdZ * 10 + Math.cos(t * 37) * shake,
          );
        }

        if (snapCamera) {
          deps.camera.position.copy(deps.camPosTarget);
        } else {
          deps.camera.position.lerp(deps.camPosTarget, 1 - Math.exp(-3.8 * dt));
        }
        state.smoothLook.lerp(new THREE.Vector3(focus.x, focus.y + 0.6, focus.z), 1 - Math.exp(-5.0 * dt));
        deps.controls.target.copy(state.smoothLook);
        deps.camera.lookAt(state.smoothLook);
      } else if (snapCamera) {
        deps.camera.lookAt(state.smoothLook);
      }

      const hud = buildDominoHudSnapshot(plan, state.currState);
      state.latestHud = hud;
      if (clockElapsed - state.lastHudPushAt >= 0.08 || hadEvents) {
        state.lastHudPushAt = clockElapsed;
        cur.onDominoChainHud?.(hud);
      }
    }
  } else if (state.boundSeq !== -1) {
    disposeDominoChainRuntime(deps.stage, state, cur, deps.syncAdBillboards);
  }
}
