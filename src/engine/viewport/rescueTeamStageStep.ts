import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  buildRescueTeamHudSnapshot,
  createRescueTeamState,
  stepRescueTeamState,
  type RescueTeamEvent,
  type RescueTeamHudSnapshot,
  type RescueTeamPlan,
  type RescueTeamState,
} from '../../sim/rescueTeam/index.ts';
import { makeRescueGroundSampler, type RescueTeamStage } from '../rescueTeam3d.ts';
import { createRescueTeamAudio, type RescueTeamAudioController } from '../rescueTeamAudio.ts';
import type { SimulatorViewportProps } from './types.ts';

const FIXED_DT = 1 / 60;

export interface RescueTeamStageState {
  currState: RescueTeamState | null;
  accum: number;
  boundSeq: number;
  lastHudPushAt: number;
  audio: RescueTeamAudioController | null;
  smoothLook: THREE.Vector3;
  latestHud: RescueTeamHudSnapshot | null;
  doneHoldSec: number;
  loopFiredForSeq: number;
}

export interface RescueTeamStageDeps {
  stage: RescueTeamStage;
  waterMesh: THREE.Mesh;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  camPosTarget: THREE.Vector3;
  syncAdBillboards: (force?: boolean) => void;
}

export function disposeRescueTeamRuntime(
  stage: RescueTeamStage,
  state: RescueTeamStageState,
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
  cur.onRescueTeamHud?.(null);
  syncAdBillboards?.(true);
}

export function stepRescueTeamStage(
  deps: RescueTeamStageDeps,
  state: RescueTeamStageState,
  cur: SimulatorViewportProps,
  plan: RescueTeamPlan | null,
  dt: number,
  clockElapsed: number,
): void {
  const seq = cur.rescueTeamRunSeq ?? 0;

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
      const audio = createRescueTeamAudio();
      audio.setMuted(Boolean(cur.rescueTeamMuted));
      audio.setPaused(Boolean(cur.rescueTeamPaused));
      state.audio = audio;

      const minWaterY = deps.waterMesh.visible ? deps.waterMesh.position.y : -999;
      const sampleY = makeRescueGroundSampler(cur.terrain, minWaterY);
      const adItems = cur.adBillboardsConfig?.items ?? [];
      deps.stage.populate(plan, sampleY, adItems);
      deps.syncAdBillboards(true);

      const initial = createRescueTeamState(plan);
      state.currState = initial;
      const startFocus = deps.stage.applyState(initial, [], 0);
      state.smoothLook.copy(startFocus);

      const hud = buildRescueTeamHudSnapshot(plan, initial);
      state.latestHud = hud;
      state.lastHudPushAt = clockElapsed;
      cur.onRescueTeamHud?.(hud);
    }

    if (state.audio) {
      state.audio.setMuted(Boolean(cur.rescueTeamMuted));
      state.audio.setPaused(Boolean(cur.rescueTeamPaused));
    }

    if (state.currState) {
      let pendingEvents: RescueTeamEvent[] = [];
      let hadEvents = false;
      if (!cur.rescueTeamPaused) {
        state.accum = Math.min(state.accum + dt, FIXED_DT * 4);
        while (state.accum >= FIXED_DT) {
          const stepped = stepRescueTeamState(state.currState, plan, FIXED_DT);
          state.currState = stepped.state;
          if (stepped.events.length > 0) pendingEvents.push(...stepped.events);
          state.accum -= FIXED_DT;
        }

        const focus = deps.stage.applyState(state.currState, pendingEvents, dt);
        const sirenActive =
          state.currState.phase === 'act1_alarm' ||
          state.currState.phase === 'act2_rescue' ||
          state.currState.phase === 'act3_wash';
        state.audio?.setSirenActive(sirenActive);
        if (pendingEvents.length > 0) {
          hadEvents = true;
          state.audio?.handleEvents(pendingEvents, plan.lang);
          pendingEvents = [];
        }

        if (state.currState.phase === 'done') {
          state.doneHoldSec += dt;
          if (state.doneHoldSec >= 0.9 && state.loopFiredForSeq !== seq) {
            state.loopFiredForSeq = seq;
            cur.onRescueTeamLoopNext?.();
          }
        } else {
          state.doneHoldSec = 0;
        }

        const st = state.currState;
        const roadY = deps.stage.getRoadY();
        const shake = st.cameraShake * 0.35;
        const t = st.elapsedSec;
        if (st.phase === 'intro_guess' || st.phase === 'countdown') {
          deps.camPosTarget.set(
            isPortrait ? 0 : 1.0,
            roadY + (isPortrait ? 7.2 : 6.2),
            plan.startZ - (isPortrait ? 22.5 : 18.5),
          );
        } else if (st.phase === 'act2_rescue') {
          deps.camPosTarget.set(
            Math.sin(t * 0.35) * (isPortrait ? 7.5 : 11.0),
            roadY + (isPortrait ? 6.8 : 5.6),
            plan.accidentZ - (isPortrait ? 17.5 : 14.5),
          );
        } else if (st.phase === 'finale' || st.phase === 'done') {
          deps.camPosTarget.set(
            Math.sin(t * 0.55) * 14,
            roadY + (isPortrait ? 7.0 : 6.0),
            plan.washZ - Math.cos(t * 0.55) * 16,
          );
        } else {
          const leadZ = st.phase === 'act3_wash'
            ? st.victimZ - (isPortrait ? 16.5 : 14.0)
            : (st.unitStates[plan.fastestIndex]?.z ?? plan.startZ) - (isPortrait ? 15.5 : 13.0);
          deps.camPosTarget.set(
            (isPortrait ? 3.5 : 5.5) + Math.sin(t * 36) * shake,
            roadY + (isPortrait ? 5.6 : 4.8),
            Math.max(plan.startZ - 14, leadZ) + Math.cos(t * 31) * shake,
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

      const hud = buildRescueTeamHudSnapshot(plan, state.currState);
      state.latestHud = hud;
      if (clockElapsed - state.lastHudPushAt >= 0.08 || hadEvents) {
        state.lastHudPushAt = clockElapsed;
        cur.onRescueTeamHud?.(hud);
      }
    }
  } else if (state.boundSeq !== -1) {
    disposeRescueTeamRuntime(deps.stage, state, cur, deps.syncAdBillboards);
  }
}
