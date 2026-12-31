import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  buildCrashRaceHudSnapshot,
  createCrashRaceState,
  interpolateCrashRaceState,
  stepCrashRace,
  type CrashEvent,
  type CrashRaceHudSnapshot,
  type CrashRacePlan,
  type CrashRaceState,
} from '../../sim/crashRace/index.ts';
import { createCrashRaceAudio, type CrashRaceAudioController } from '../crashRaceAudio.ts';
import type { createCrashRaceStage } from '../crashRace3d.ts';
import { computeSafeCrashTrackBaseY } from '../crashRaceTrackBuilder.ts';
import type { SimulatorViewportProps } from './types.ts';

const FIXED_DT = 1 / 60;

export interface CrashRaceStageState {
  prevState: CrashRaceState | null;
  currState: CrashRaceState | null;
  accum: number;
  boundSeq: number;
  lastHudPushAt: number;
  audio: CrashRaceAudioController | null;
  smoothFocus: THREE.Vector3;
  smoothLook: THREE.Vector3;
  smSide: number;
  smBack: number;
  smHeight: number;
  smLookAhead: number;
  latestHud: CrashRaceHudSnapshot | null;
}

export interface CrashRaceStageDeps {
  stage: ReturnType<typeof createCrashRaceStage>;
  waterMesh: THREE.Mesh;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  camPosTarget: THREE.Vector3;
  syncAdBillboards: (force?: boolean) => void;
}

export function disposeCrashRaceRuntime(
  stage: ReturnType<typeof createCrashRaceStage>,
  state: CrashRaceStageState,
  cur: SimulatorViewportProps,
  syncAdBillboards?: (force?: boolean) => void,
): void {
  state.boundSeq = -1;
  state.prevState = null;
  state.currState = null;
  state.accum = 0;
  state.latestHud = null;
  if (state.audio) {
    state.audio.dispose();
    state.audio = null;
  }
  stage.root.visible = false;
  stage.dispose();
  cur.onCrashRaceHud?.(null);
  syncAdBillboards?.(true);
}

export function stepCrashRaceStage(
  deps: CrashRaceStageDeps,
  state: CrashRaceStageState,
  cur: SimulatorViewportProps,
  plan: CrashRacePlan | null,
  dt: number,
  clockElapsed: number,
): void {
  const seq = cur.crashRaceRunSeq ?? 0;

  if (plan && cur.mode === 'play') {
    const isPortrait = cur.recordAspect === '9:16' || deps.camera.aspect < 0.85;
    let snapCamera = false;

    if (seq !== state.boundSeq) {
      state.boundSeq = seq;
      state.accum = 0;
      snapCamera = true;
      deps.controls.enabled = false;
      deps.stage.root.visible = true;

      if (state.audio) {
        state.audio.dispose();
        state.audio = null;
      }
      const resolvedHero = plan.racers[0]?.assetId ?? 'supercar_svj';
      const audio = createCrashRaceAudio(resolvedHero);
      audio.setMuted(Boolean(cur.crashRaceMuted));
      audio.setPaused(Boolean(cur.crashRacePaused));
      state.audio = audio;

      const minWaterY = deps.waterMesh.visible ? deps.waterMesh.position.y : -999;
      const baseY = computeSafeCrashTrackBaseY(cur.terrain, plan, minWaterY);
      const adItems = cur.adBillboardsConfig?.enabled ? cur.adBillboardsConfig.items : [];
      deps.stage.populate(plan, baseY, cur.terrain, adItems);
      deps.syncAdBillboards(true);

      const initial = createCrashRaceState(plan);
      state.prevState = initial;
      state.currState = initial;
      state.smoothFocus.set(0, baseY + 1, 0);
      state.smoothLook.set(0, baseY + 2, 10);
      state.smSide = isPortrait ? 5.2 : 8.2;
      state.smBack = isPortrait ? 19.0 : 17.5;
      state.smHeight = isPortrait ? 10.2 : 7.8;
      state.smLookAhead = 11.5;

      const hud = buildCrashRaceHudSnapshot(plan, initial);
      state.latestHud = hud;
      state.lastHudPushAt = clockElapsed;
      cur.onCrashRaceHud?.(hud);
    }

    if (state.audio) {
      state.audio.setMuted(Boolean(cur.crashRaceMuted));
      state.audio.setPaused(Boolean(cur.crashRacePaused));
    }

    if (state.prevState && state.currState) {
      let pendingEvents: CrashEvent[] = [];
      let hadEvents = false;
      if (!cur.crashRacePaused) {
        state.accum = Math.min(state.accum + dt, FIXED_DT * 4);
        while (state.accum >= FIXED_DT) {
          state.prevState = state.currState;
          const stepped = stepCrashRace(state.currState, plan, FIXED_DT);
          state.currState = stepped.state;
          if (stepped.events.length > 0) pendingEvents.push(...stepped.events);
          state.accum -= FIXED_DT;
        }

        const alpha = state.accum / FIXED_DT;
        const renderState = interpolateCrashRaceState(state.prevState, state.currState, alpha);
        const focus = deps.stage.applyState(renderState, pendingEvents, dt);
        const hero = state.currState.racers[0];
        state.audio?.updateEngine(
          hero?.speed ?? 0,
          state.currState.timeScale,
          state.currState.phase === 'racing' || state.currState.phase === 'crash_slowmo',
        );
        if (pendingEvents.length > 0) {
          hadEvents = true;
          state.audio?.handleEvents(pendingEvents, plan.lang);
          pendingEvents = [];
        }

        const isIntro = renderState.phase === 'intro_guess' || renderState.phase === 'countdown';
        const isSlowMo = renderState.timeScale < 0.85;
        const k = 1 - Math.exp(-5.0 * dt);
        const fk = 1 - Math.exp(-6.5 * dt);
        const targetSide = isIntro ? 0 : (isSlowMo ? 10.5 : (isPortrait ? 5.2 : 8.2));
        const targetBack = isIntro ? (isPortrait ? 24.5 : 22.0) : (isSlowMo ? 12.0 : (isPortrait ? 19.0 : 17.5));
        const targetHeight = isIntro ? (isPortrait ? 10.2 : 9.2) : (isSlowMo ? 5.0 : (isPortrait ? 10.2 : 7.8));
        const targetLookAhead = isIntro ? 38.0 : (isSlowMo ? 1.5 : 11.5);
        state.smSide += (targetSide - state.smSide) * k;
        state.smBack += (targetBack - state.smBack) * k;
        state.smHeight += (targetHeight - state.smHeight) * k;
        state.smLookAhead += (targetLookAhead - state.smLookAhead) * k;

        state.smoothFocus.x += (focus.x - state.smoothFocus.x) * fk;
        state.smoothFocus.y += (focus.y - state.smoothFocus.y) * fk;
        state.smoothFocus.z += (focus.z - state.smoothFocus.z) * fk;

        const t = renderState.elapsedSec;
        const shake = renderState.cameraShake * 0.45;
        deps.camPosTarget.set(
          (isIntro ? 0 : state.smoothFocus.x) + Math.sin(t * 0.22) * state.smSide + Math.sin(t * 48) * shake,
          state.smoothFocus.y + state.smHeight + Math.cos(t * 41) * shake,
          state.smoothFocus.z - state.smBack,
        );
        if (snapCamera) {
          deps.camera.position.copy(deps.camPosTarget);
        } else {
          deps.camera.position.lerp(deps.camPosTarget, 1 - Math.exp(-7.5 * dt));
        }
        state.smoothLook.set(isIntro ? 0 : state.smoothFocus.x, state.smoothFocus.y + (isIntro ? 6.8 : 1.8), state.smoothFocus.z + state.smLookAhead);
        deps.controls.target.copy(state.smoothLook);
        deps.camera.lookAt(state.smoothLook);
      } else if (snapCamera) {
        deps.camera.lookAt(state.smoothLook);
      }

      const hud = buildCrashRaceHudSnapshot(plan, state.currState);
      state.latestHud = hud;
      if (clockElapsed - state.lastHudPushAt >= 0.08 || hadEvents) {
        state.lastHudPushAt = clockElapsed;
        cur.onCrashRaceHud?.(hud);
      }
      if (
        plan.variant === 'edu' &&
        state.currState.phase === 'finale' &&
        state.currState.rescueProgress01 >= 1 &&
        cur.onCrashRaceLoopNext
      ) {
        cur.onCrashRaceLoopNext();
      }
    }
  } else if (state.boundSeq !== -1) {
    disposeCrashRaceRuntime(deps.stage, state, cur, deps.syncAdBillboards);
  }
}
