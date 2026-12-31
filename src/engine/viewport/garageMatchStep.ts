import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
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
    const baseY = sampleTerrainHeight(cur.terrain, plan.anchorX, plan.anchorZ);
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
        deps.stage.populateRound(activeRound, plan.lang, baseY, cur.adBillboardsConfig?.items);
        cur.audioEngine.playPhraseVoice(plan.lang === 'en' ? activeRound.promptEn : activeRound.promptId, plan.lang);
      }

      const stepped = stepGarageMatchMachine({ ...state.machine, paused: Boolean(cur.runSettings.paused) }, activeRound, dt);
      state.machine = stepped.state;

      const nextRoundIdx = Math.min(state.machine.roundIndex, plan.rounds.length - 1);
      const renderRound = plan.rounds[nextRoundIdx];

      for (const ev of stepped.events) {
        if (ev.type === 'wrong_bounce') {
          cur.audioEngine.playBoing();
          cur.audioEngine.setHorn(true);
          window.setTimeout(() => cur.audioEngine.setHorn(false), 320);
          cur.audioEngine.playPhraseVoice(plan.lang === 'en' ? activeRound.wrongEn : activeRound.wrongId, plan.lang);
        } else if (ev.type === 'park_success') {
          const bay = activeRound.bays[ev.bayIndex];
          cur.audioEngine.playGarageSuccessChime();
          cur.audioEngine.playPhraseVoice(plan.lang === 'en' ? activeRound.praiseEn : activeRound.praiseId, plan.lang);
          if (bay) {
            deps.triggerPartyEffects(new THREE.Vector3(bay.bayX, baseY + 3.2, bay.bayZ + 3.2), true);
          }
        } else if (ev.type === 'episode_done') {
          if (state.loopTriggeredSeq !== seq && cur.onGarageMatchLoopNext) {
            state.loopTriggeredSeq = seq;
            cur.onGarageMatchLoopNext();
          }
        }
      }

      const pose = computeGarageMatchPose(renderRound, state.machine);
      deps.stage.updatePose(renderRound, pose, baseY, clockElapsed, dt);
      const actorPos = deps.stage.getActorWorldPos();

      if (pose.speedNorm > 0.05 && !cur.runSettings.paused) {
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

      // Frame all 3 garage bays, overhead Reklame billboard, and the vehicle cleanly in 16:9 & 9:16
      const isPortrait = cur.recordAspect === '9:16' || deps.camera.aspect < 0.85;
      if (state.machine.phase === 'PARK') {
        const bay = renderRound.bays[renderRound.correctBayIndex];
        deps.camLookTarget.set(bay.bayX * 0.58, baseY + (isPortrait ? 4.4 : 4.2), -5.0);
        deps.camPosTarget.set(bay.bayX * 0.4 + 3.0, baseY + (isPortrait ? 10.6 : 8.2), isPortrait ? 42.0 : 25.0);
      } else {
        deps.camLookTarget.set(pose.x * 0.2, baseY + (isPortrait ? 4.2 : 4.0), -3.2);
        deps.camPosTarget.set(pose.x * 0.15, baseY + (isPortrait ? 13.6 : 9.8), isPortrait ? 56.0 : 33.5);
      }

      if (snapCamera) {
        deps.camera.position.copy(deps.camPosTarget);
        deps.controls.target.copy(deps.camLookTarget);
      } else {
        deps.camera.position.lerp(deps.camPosTarget, 1 - Math.exp(-2.2 * dt));
        deps.controls.target.lerp(deps.camLookTarget, 1 - Math.exp(-2.6 * dt));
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
