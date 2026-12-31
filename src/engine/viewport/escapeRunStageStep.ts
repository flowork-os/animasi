import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  buildEscapeRunHudSnapshot,
  createEscapeRunState,
  interpolateEscapeRunState,
  stepEscapeRun,
  type EscapeEvent,
  type EscapeRunHudSnapshot,
  type EscapeRunPlan,
  type EscapeRunState,
} from '../../sim/escapeRun/index.ts';
import { createEscapeRunAudio, type EscapeRunAudioController } from '../escapeRunAudio.ts';
import type { EscapeRunStage } from '../escapeRun3d.ts';
import { computeSafeEscapeTrackBaseY } from '../escapeRunTrackBuilder.ts';
import type { SimulatorViewportProps } from './types.ts';

const FIXED_DT = 1 / 60;

export interface EscapeRunStageState {
  prevState: EscapeRunState | null;
  currState: EscapeRunState | null;
  accum: number;
  boundSeq: number;
  lastHudPushAt: number;
  audio: EscapeRunAudioController | null;
  smoothFocus: THREE.Vector3;
  smoothLook: THREE.Vector3;
  latestHud: EscapeRunHudSnapshot | null;
  finaleHoldSec: number;
  loopFiredForSeq: number;
}

export interface EscapeRunStageDeps {
  stage: EscapeRunStage;
  waterMesh: THREE.Mesh;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  camPosTarget: THREE.Vector3;
  syncAdBillboards: (force?: boolean) => void;
}

export function disposeEscapeRunRuntime(
  stage: EscapeRunStage,
  state: EscapeRunStageState,
  cur: SimulatorViewportProps,
  syncAdBillboards?: (force?: boolean) => void,
): void {
  state.boundSeq = -1;
  state.prevState = null;
  state.currState = null;
  state.accum = 0;
  state.latestHud = null;
  state.finaleHoldSec = 0;
  state.loopFiredForSeq = -1;
  if (state.audio) {
    state.audio.dispose();
    state.audio = null;
  }
  stage.root.visible = false;
  stage.dispose();
  cur.onEscapeRunHud?.(null);
  syncAdBillboards?.(true);
}

export function stepEscapeRunStage(
  deps: EscapeRunStageDeps,
  state: EscapeRunStageState,
  cur: SimulatorViewportProps,
  plan: EscapeRunPlan | null,
  dt: number,
  clockElapsed: number,
): void {
  const seq = cur.escapeRunRunSeq ?? 0;

  if (plan && cur.mode === 'play') {
    const isPortrait = cur.recordAspect === '9:16' || deps.camera.aspect < 0.85;
    let snapCamera = false;

    if (seq !== state.boundSeq) {
      state.boundSeq = seq;
      state.accum = 0;
      state.finaleHoldSec = 0;
      state.loopFiredForSeq = -1;
      snapCamera = true;
      deps.controls.enabled = false;
      deps.stage.root.visible = true;

      if (state.audio) {
        state.audio.dispose();
        state.audio = null;
      }
      const audio = createEscapeRunAudio(plan.racers[0]?.assetId ?? 'supercar_svj');
      audio.setMuted(Boolean(cur.escapeRunMuted));
      audio.setPaused(Boolean(cur.escapeRunPaused));
      state.audio = audio;

      const minWaterY = deps.waterMesh.visible ? deps.waterMesh.position.y : -999;
      const baseY = computeSafeEscapeTrackBaseY(cur.terrain, plan, minWaterY);
      const adItems = cur.adBillboardsConfig?.enabled ? cur.adBillboardsConfig.items : [];
      deps.stage.populate(plan, baseY, cur.terrain, adItems);
      deps.syncAdBillboards(true);

      const initial = createEscapeRunState(plan);
      state.prevState = initial;
      state.currState = initial;
      state.smoothFocus.set(0, baseY + 1.5, 0);
      state.smoothLook.set(0, baseY + 2.5, -10);

      const hud = buildEscapeRunHudSnapshot(plan, initial);
      state.latestHud = hud;
      state.lastHudPushAt = clockElapsed;
      cur.onEscapeRunHud?.(hud);
    }

    if (state.audio) {
      state.audio.setMuted(Boolean(cur.escapeRunMuted));
      state.audio.setPaused(Boolean(cur.escapeRunPaused));
    }

    if (state.prevState && state.currState) {
      let pendingEvents: EscapeEvent[] = [];
      let hadEvents = false;
      if (!cur.escapeRunPaused) {
        state.accum = Math.min(state.accum + dt, FIXED_DT * 4);
        while (state.accum >= FIXED_DT) {
          state.prevState = state.currState;
          const stepped = stepEscapeRun(state.currState, plan, FIXED_DT);
          state.currState = stepped.state;
          if (stepped.events.length > 0) pendingEvents.push(...stepped.events);
          state.accum -= FIXED_DT;
        }

        const alpha = state.accum / FIXED_DT;
        const renderState = interpolateEscapeRunState(state.prevState, state.currState, alpha);
        const focus = deps.stage.applyState(renderState, pendingEvents, dt);
        const hero = state.currState.racers[0];
        state.audio?.updateEngine(
          hero?.speed ?? 0,
          state.currState.timeScale,
          state.currState.phase === 'running' || state.currState.phase === 'slowmo',
        );
        if (pendingEvents.length > 0) {
          hadEvents = true;
          state.audio?.handleEvents(pendingEvents, plan.lang);
          pendingEvents = [];
        }

        if (state.currState.phase === 'finale') {
          state.finaleHoldSec += dt;
          if (state.finaleHoldSec >= 3.8 && state.loopFiredForSeq !== seq) {
            state.loopFiredForSeq = seq;
            cur.onEscapeRunLoopNext?.();
          }
        } else {
          state.finaleHoldSec = 0;
        }

        const fk = 1 - Math.exp(-6.5 * dt);
        state.smoothFocus.x += (focus.x - state.smoothFocus.x) * fk;
        state.smoothFocus.y += (focus.y - state.smoothFocus.y) * fk;
        state.smoothFocus.z += (focus.z - state.smoothFocus.z) * fk;

        // Rear-threat cinematic chase camera: sits ahead-side of fleeing racers,
        // looking slightly back so BOTH the giant ball/boulder AND fleeing cars dominate the shot.
        const isSlowMo = renderState.timeScale < 0.85;
        const shake = renderState.cameraShake * 0.45;
        const side = isSlowMo ? 11.4 : (isPortrait ? 7.4 : 12.6);
        const ahead = isSlowMo ? 14.0 : (isPortrait ? 19.5 : 18.8);
        const height = isSlowMo ? 6.0 : (isPortrait ? 9.4 : 7.6);
        const t = renderState.elapsedSec;
        deps.camPosTarget.set(
          state.smoothFocus.x + side + Math.sin(t * 48) * shake,
          state.smoothFocus.y + height + Math.cos(t * 41) * shake,
          state.smoothFocus.z + ahead,
        );
        if (snapCamera) {
          deps.camera.position.copy(deps.camPosTarget);
        } else {
          deps.camera.position.lerp(deps.camPosTarget, 1 - Math.exp(-6.5 * dt));
        }
        const lookZ = state.smoothFocus.z * 0.8 + renderState.chaser.z * 0.2 + 0.8;
        state.smoothLook.set(state.smoothFocus.x * 0.72, state.smoothFocus.y + 1.4, lookZ);
        deps.controls.target.copy(state.smoothLook);
        deps.camera.lookAt(state.smoothLook);
      } else if (snapCamera) {
        deps.camera.lookAt(state.smoothLook);
      }

      const hud = buildEscapeRunHudSnapshot(plan, state.currState);
      state.latestHud = hud;
      if (clockElapsed - state.lastHudPushAt >= 0.08 || hadEvents) {
        state.lastHudPushAt = clockElapsed;
        cur.onEscapeRunHud?.(hud);
      }
    }
  } else if (state.boundSeq !== -1) {
    disposeEscapeRunRuntime(deps.stage, state, cur, deps.syncAdBillboards);
  }
}
