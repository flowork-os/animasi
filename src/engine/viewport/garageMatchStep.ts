import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { colorHeadingForward } from '../../sim/colorMode/index.ts';
import {
  buildGarageMatchHudSnapshot,
  computeGarageMatchPose,
  createGarageMatchMachine,
  startGarageMatchMachine,
  stepGarageMatchMachine,
  type GarageMatchEpisodePlan,
  type GarageMatchMachineState,
} from '../../sim/garageMatch/index.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import type { EngineAudioCandidate } from '../audio.ts';
import type { createGarageMatchStage } from '../garageMatch3d.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface GarageMatchStageState {
  machine: GarageMatchMachineState | null;
  boundSeq: number;
  builtRoundIndex: number;
  loopTriggeredSeq: number;
  lastHudPushAt: number;
}

export interface GarageMatchStageDeps {
  stage: ReturnType<typeof createGarageMatchStage>;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  camPosTarget: THREE.Vector3;
  camLookTarget: THREE.Vector3;
  syncAdBillboards: (force?: boolean) => void;
  triggerPartyEffects: (pos: THREE.Vector3, grand: boolean) => void;
}

export function stepGarageMatchStage(
  deps: GarageMatchStageDeps,
  state: GarageMatchStageState,
  cur: SimulatorViewportProps,
  plan: GarageMatchEpisodePlan | null,
  dt: number,
  clockElapsed: number,
): EngineAudioCandidate | null {
  const seq = cur.garageMatchRunSeq ?? 0;
  let hostCandidate: EngineAudioCandidate | null = null;

  if (plan && cur.mode === 'play') {
    const sampleGround = (x: number, z: number) => sampleTerrainHeight(cur.terrain, x, z);
    let snapCamera = false;

    if (seq !== state.boundSeq) {
      state.boundSeq = seq;
      state.builtRoundIndex = -1;
      snapCamera = true;
      deps.controls.enabled = false;
      deps.stage.root.visible = true;
      state.machine = startGarageMatchMachine(createGarageMatchMachine(plan.rounds.length)).state;
      deps.syncAdBillboards(true);
      cur.onGarageMatchHud?.(null);
    }

    if (state.machine) {
      const roundIdx = Math.min(state.machine.roundIndex, plan.rounds.length - 1);
      const activeRound = plan.rounds[roundIdx];

      if (roundIdx !== state.builtRoundIndex) {
        state.builtRoundIndex = roundIdx;
        state.lastHudPushAt = clockElapsed;
        snapCamera = true;
        deps.stage.populateRound(activeRound, plan.lang, sampleGround, cur.adBillboardsConfig?.items);
        cur.audioEngine.playPhraseVoice(
          plan.lang === 'en' ? activeRound.promptEn : activeRound.promptId,
          plan.lang,
          'tts-only',
          { rate: 0.94, pitch: 1.05, minDuckMs: 2200, allowEvenIfNoTts: true },
        );
        const initPose = computeGarageMatchPose(activeRound, state.machine);
        cur.onGarageMatchHud?.(buildGarageMatchHudSnapshot(plan, state.machine, activeRound, initPose));
      }

      const stepped = stepGarageMatchMachine({ ...state.machine, paused: Boolean(cur.runSettings.paused) }, activeRound, dt);
      state.machine = stepped.state;

      const nextRoundIdx = Math.min(state.machine.roundIndex, plan.rounds.length - 1);
      const renderRound = plan.rounds[nextRoundIdx];

      for (const ev of stepped.events) {
        if (ev.type === 'cta_inspect') {
          const bay = activeRound.bays[ev.bayIndex];
          if (bay) {
            cur.audioEngine.playPop();
            cur.audioEngine.playPhraseVoice(
              plan.lang === 'en' ? bay.ctaVoiceEn : bay.ctaVoiceId,
              plan.lang,
              'tts-only',
              { rate: 0.95, pitch: 1.06, minDuckMs: 2500, allowEvenIfNoTts: true },
            );
          }
        } else if (ev.type === 'countdown_tick') {
          cur.audioEngine.playCountdownTick(ev.value);
        } else if (ev.type === 'right_approach') {
          cur.audioEngine.playTunnelWashChime();
          cur.audioEngine.playPhraseVoice(
            plan.lang === 'en' ? 'Here is the right garage!' : 'Ini dia jawabannya!',
            plan.lang,
            'tts-only',
            { rate: 0.98, pitch: 1.06, minDuckMs: 1400, allowEvenIfNoTts: true },
          );
        } else if (ev.type === 'park_success') {
          const bay = activeRound.bays[ev.bayIndex];
          cur.audioEngine.playGarageSuccessChime();
          cur.audioEngine.playPhraseVoice(
            plan.lang === 'en' ? activeRound.praiseEn : activeRound.praiseId,
            plan.lang,
            'tts-only',
            { rate: 0.94, pitch: 1.08, minDuckMs: 2400, allowEvenIfNoTts: true },
          );
          if (bay) {
            const by = sampleGround(bay.bayX, bay.bayZ);
            deps.triggerPartyEffects(new THREE.Vector3(bay.bayX, by + 3.6, bay.bayZ), true);
          }
        } else if (ev.type === 'episode_done') {
          if (state.loopTriggeredSeq !== seq && cur.onGarageMatchLoopNext) {
            state.loopTriggeredSeq = seq;
            cur.onGarageMatchLoopNext();
          }
        }
      }

      const pose = computeGarageMatchPose(renderRound, state.machine);
      deps.stage.updatePose(renderRound, pose, sampleGround, clockElapsed, dt);
      const actorPos = deps.stage.getActorWorldPos();

      if (pose.speedNorm > 0.08 && !cur.runSettings.paused) {
        hostCandidate = {
          assetId: renderRound.vehicle.assetId,
          soundClass: renderRound.vehicle.soundClass,
          speedAbs: pose.speedNorm * 14,
          maxSpeed: 18,
          isCharacter: false,
          distanceScale: 0.94,
          worldPos: { x: actorPos.x, y: actorPos.y, z: actorPos.z },
        };
        if (
          renderRound.vehicle.hasSiren &&
          (renderRound.vehicle.assetId === 'police_car' ||
            renderRound.vehicle.assetId === 'fire_truck' ||
            renderRound.vehicle.assetId === 'ambulance')
        ) {
          cur.audioEngine.tickMovingSiren(renderRound.vehicle.assetId, clockElapsed, false, 0.72);
        }
      }

      const isPortrait = cur.recordAspect === '9:16' || deps.camera.aspect < 0.85;
      const fwd = colorHeadingForward(pose.rotY);
      const rightX = -fwd.z;
      const rightZ = fwd.x;

      if (state.machine.phase === 'INTRO') {
        const backDist = isPortrait ? 19.0 : 15.0;
        const sideOff = isPortrait ? 4.2 : 6.0;
        deps.camLookTarget.set(actorPos.x + fwd.x * 11.0, baseHeight(sampleGround, actorPos.x + fwd.x * 11.0, actorPos.z + fwd.z * 11.0) + 4.8, actorPos.z + fwd.z * 11.0);
        deps.camPosTarget.set(actorPos.x - fwd.x * backDist + rightX * sideOff, actorPos.y + (isPortrait ? 8.2 : 6.4), actorPos.z - fwd.z * backDist + rightZ * sideOff);
      } else if (pose.inspecting && pose.visitingBayIndex !== null) {
        const bay = renderRound.bays[pose.visitingBayIndex];
        const outX = Math.sin(bay.headingRad);
        const outZ = Math.cos(bay.headingRad);
        const baySideX = outZ;
        const baySideZ = -outX;
        const bayGy = sampleGround(bay.bayX, bay.bayZ);
        const camDist = isPortrait ? 36.5 : 29.5;
        const sideOff = isPortrait ? 3.8 : 6.4;
        deps.camLookTarget.set(bay.bayX + outX * 2.2, bayGy + (isPortrait ? 7.2 : 6.8), bay.bayZ + outZ * 2.2);
        deps.camPosTarget.set(bay.bayX + outX * camDist + baySideX * sideOff, bayGy + (isPortrait ? 9.4 : 7.8), bay.bayZ + outZ * camDist + baySideZ * sideOff);
      } else if (state.machine.phase === 'COUNTDOWN') {
        const bay = renderRound.bays[2];
        const outX = Math.sin(bay.headingRad);
        const outZ = Math.cos(bay.headingRad);
        const bayGy = sampleGround(bay.bayX, bay.bayZ);
        const orbit = Math.sin(clockElapsed * 1.4) * (isPortrait ? 5.5 : 8.5);
        deps.camLookTarget.set(bay.bayX + outX * 3.0, bayGy + 6.2, bay.bayZ + outZ * 3.0);
        deps.camPosTarget.set(bay.bayX + outX * (isPortrait ? 34.0 : 28.0) + outZ * orbit, bayGy + (isPortrait ? 10.6 : 9.2), bay.bayZ + outZ * (isPortrait ? 34.0 : 28.0) - outX * orbit);
      } else if (state.machine.phase === 'PARK') {
        const bay = renderRound.bays[renderRound.correctBayIndex];
        const outX = Math.sin(bay.headingRad);
        const outZ = Math.cos(bay.headingRad);
        const baySideX = outZ;
        const baySideZ = -outX;
        const bayGy = sampleGround(bay.bayX, bay.bayZ);
        const camDist = isPortrait ? 33.0 : 26.0;
        const sideOff = isPortrait ? 4.2 : 6.5;
        deps.camLookTarget.set(bay.bayX + outX * 1.0, bayGy + (isPortrait ? 6.8 : 6.4), bay.bayZ + outZ * 1.0);
        deps.camPosTarget.set(bay.bayX + outX * camDist + baySideX * sideOff, bayGy + (isPortrait ? 8.6 : 7.0), bay.bayZ + outZ * camDist + baySideZ * sideOff);
      } else {
        // Elevated heading-aligned chase framing vehicle, curved adventure road, upcoming garage & roadside Reklame
        const backDist = isPortrait ? 24.5 : 20.5;
        const lookAhead = isPortrait ? 13.0 : 14.5;
        deps.camLookTarget.set(actorPos.x + fwd.x * lookAhead, actorPos.y + (isPortrait ? 6.2 : 5.4), actorPos.z + fwd.z * lookAhead);
        deps.camPosTarget.set(actorPos.x - fwd.x * backDist, actorPos.y + (isPortrait ? 8.0 : 6.6), actorPos.z - fwd.z * backDist);
      }

      if (snapCamera) {
        deps.camera.position.copy(deps.camPosTarget);
        deps.controls.target.copy(deps.camLookTarget);
      } else {
        const rate = pose.inspecting || state.machine.phase === 'PARK' ? 2.5 : 2.1;
        deps.camera.position.lerp(deps.camPosTarget, 1 - Math.exp(-rate * dt));
        deps.controls.target.lerp(deps.camLookTarget, 1 - Math.exp(-2.8 * dt));
      }
      deps.camera.lookAt(deps.controls.target);

      if (clockElapsed - state.lastHudPushAt >= 0.1 || stepped.events.length > 0) {
        state.lastHudPushAt = clockElapsed;
        cur.onGarageMatchHud?.(buildGarageMatchHudSnapshot(plan, state.machine, renderRound, pose));
      }
    }
  } else if (state.boundSeq !== -1) {
    state.boundSeq = -1;
    state.builtRoundIndex = -1;
    state.loopTriggeredSeq = -1;
    state.machine = null;
    deps.stage.root.visible = false;
    deps.stage.dispose();
    cur.onGarageMatchHud?.(null);
    deps.syncAdBillboards(true);
  }

  return hostCandidate;
}

function baseHeight(sampler: (x: number, z: number) => number, x: number, z: number): number {
  return sampler(x, z);
}
