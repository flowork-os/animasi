import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { computeGuessSoundDrivePose, getSoundQuizLabel, type GuessSoundEpisodePlan } from '../../sim/eduModes/guessSound.ts';
import {
  createAutoEduMachine,
  getEpisodeProgress,
  getPhaseProgress,
  startAutoEduMachine,
  stepAutoEduMachine,
  type AutoEduMachineState,
} from '../../sim/eduPhaseMachine.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import type { createGuessSoundStage } from '../guessSound3d.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface GuessSoundStageState {
  machine: AutoEduMachineState | null;
  boundSeq: number;
  loopTriggeredSeq: number;
  lastHudPushAt: number;
  countdownVal: 0 | 1 | 2 | 3;
}

export interface GuessSoundStageDeps {
  stage: ReturnType<typeof createGuessSoundStage>;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  camPosTarget: THREE.Vector3;
  camLookTarget: THREE.Vector3;
  syncAdBillboards: (force?: boolean) => void;
  triggerPartyEffects: (pos: THREE.Vector3, grand: boolean) => void;
}

export function stepGuessSoundStage(
  deps: GuessSoundStageDeps,
  state: GuessSoundStageState,
  cur: SimulatorViewportProps,
  gsPlan: GuessSoundEpisodePlan | null,
  dt: number,
  clockElapsed: number,
): void {
  const gsSeq = cur.guessSoundRunSeq ?? 0;
  if (gsPlan && cur.mode === 'play') {
    const sampleGroundGs = (x: number, z: number) => sampleTerrainHeight(cur.terrain, x, z);
    let snapCamera = false;
    if (gsSeq !== state.boundSeq) {
      state.boundSeq = gsSeq;
      state.countdownVal = 0;
      snapCamera = true;
      deps.stage.root.visible = true;
      deps.stage.root.position.set(0, 0, 0);
      const initM = createAutoEduMachine({
        format: cur.guessSoundFormat ?? 'short_9_16',
        roundCount: gsPlan.rounds.length,
        activeModes: ['guess_sound'],
      });
      state.machine = startAutoEduMachine(initM).state;
      deps.stage.populateEpisode(gsPlan, sampleGroundGs);
      deps.syncAdBillboards(true);
      cur.onGuessSoundHud?.(null);
    }

    if (state.machine) {
      const stepped = stepAutoEduMachine({ ...state.machine, paused: Boolean(cur.runSettings.paused) }, dt);
      state.machine = stepped.state;
      const activeRound = gsPlan.rounds[Math.min(state.machine.roundIndex, gsPlan.rounds.length - 1)];

      for (const ev of stepped.events) {
        if (ev.type === 'round_start' && gsPlan.rounds[ev.roundIndex]) {
          state.countdownVal = 0;
          deps.stage.setActiveRound(gsPlan.rounds[ev.roundIndex], sampleGroundGs, gsPlan.lang);
        } else if (ev.type === 'phase_enter' && ev.phase === 'ACTION' && activeRound) {
          state.countdownVal = 0;
          cur.audioEngine.playGuessSoundPromptThenClue(activeRound.winner.assetId, gsPlan.lang);
        } else if (ev.type === 'countdown_tick' && ev.countdownValue) {
          state.countdownVal = ev.countdownValue;
          cur.audioEngine.playCountdownTick(ev.countdownValue);
          if (ev.countdownValue === 2 && activeRound) {
            cur.audioEngine.playGuessSoundClue(activeRound.winner.assetId, gsPlan.lang);
          }
        } else if (ev.type === 'phase_enter' && ev.phase === 'REVEAL' && activeRound) {
          state.countdownVal = 0;
          cur.audioEngine.playGuessSoundReveal(activeRound.winner.assetId, gsPlan.lang);
          const fx = -Math.sin(activeRound.headingRotY);
          const fz = -Math.cos(activeRound.headingRotY);
          const burstX = activeRound.stopPos.x - fx * 6.5;
          const burstZ = activeRound.stopPos.z - fz * 6.5;
          const burstGy = sampleGroundGs(burstX, burstZ);
          deps.triggerPartyEffects(new THREE.Vector3(burstX, burstGy + 3.2, burstZ), true);
        } else if (
          ev.type === 'episode_done' ||
          (ev.type === 'phase_enter' && (ev.phase === 'CTA' || ev.phase === 'DONE'))
        ) {
          state.countdownVal = 0;
          if (state.loopTriggeredSeq !== gsSeq && cur.onGuessSoundLoopNext) {
            state.loopTriggeredSeq = gsSeq;
            cur.onGuessSoundLoopNext();
          }
        }
      }

      if (activeRound) {
        const pProg = getPhaseProgress(state.machine);
        const dPose = computeGuessSoundDrivePose(state.machine.phase, pProg);
        deps.stage.updatePose(activeRound, dPose, clockElapsed, dt, sampleGroundGs, gsPlan.lang);

        const isPortrait = cur.recordAspect === '9:16' || cur.guessSoundFormat === 'short_9_16';
        const fx = -Math.sin(activeRound.headingRotY);
        const fz = -Math.cos(activeRound.headingRotY);
        const actorPos = deps.stage.getActorWorldPos();
        const stopGy = sampleGroundGs(activeRound.stopPos.x, activeRound.stopPos.z);

        const camStyleLift = gsPlan.cameraStyle === 'high_arc' ? 1.2 : gsPlan.cameraStyle === 'low_hero' ? -0.6 : 0;
        const isTightShot =
          state.machine.phase === 'ACTION' ||
          state.machine.phase === 'COUNTDOWN' ||
          state.machine.phase === 'REVEAL';

        if (state.machine.phase === 'HOOK' || state.machine.phase === 'SETUP') {
          // Straight-on rear chase directly behind host looking forward at the closed garage
          const toGx = activeRound.stopPos.x - actorPos.x;
          const toGz = activeRound.stopPos.z - actorPos.z;
          const toGLen = Math.hypot(toGx, toGz);
          const dfx = toGLen > 1 ? toGx / toGLen : fx;
          const dfz = toGLen > 1 ? toGz / toGLen : fz;
          const backDist = isPortrait ? 13.5 : 11.5;
          const lookAhead = Math.min(toGLen, isPortrait ? 20 : 22);
          deps.camLookTarget.set(actorPos.x + dfx * lookAhead, actorPos.y + 2.8, actorPos.z + dfz * lookAhead);
          deps.camPosTarget.set(
            actorPos.x - dfx * backDist,
            actorPos.y + (isPortrait ? 5.2 : 4.2) + camStyleLift * 0.5,
            actorPos.z - dfz * backDist,
          );
        } else if (state.machine.phase === 'ACTION' || state.machine.phase === 'COUNTDOWN') {
          // Straight-on front close-up directly facing the closed vibrating garage shutter
          const backDist = isPortrait ? 15.5 : 11.8;
          deps.camLookTarget.set(activeRound.stopPos.x, stopGy + 3.0, activeRound.stopPos.z);
          deps.camPosTarget.set(
            activeRound.stopPos.x - fx * backDist,
            stopGy + (isPortrait ? 4.2 : 3.5) + camStyleLift * 0.35,
            activeRound.stopPos.z - fz * backDist,
          );
        } else if (state.machine.phase === 'REVEAL') {
          // Straight-on tight hero close-up directly in front of the emerging object
          const emergeX = activeRound.stopPos.x - fx * 7.8;
          const emergeZ = activeRound.stopPos.z - fz * 7.8;
          const emergeGy = sampleGroundGs(emergeX, emergeZ);
          const backDist = isPortrait ? 14.2 : 12.2;
          deps.camLookTarget.set(emergeX, emergeGy + 1.8, emergeZ);
          deps.camPosTarget.set(
            activeRound.stopPos.x - fx * backDist,
            emergeGy + (isPortrait ? 2.8 : 2.3),
            activeRound.stopPos.z - fz * backDist,
          );
        } else {
          // Straight-on centered follow while cruising to the next scattered garage
          const backDist = isPortrait ? 15.0 : 12.5;
          deps.camLookTarget.set(actorPos.x, actorPos.y + 2.2, actorPos.z);
          deps.camPosTarget.set(
            actorPos.x - fx * backDist,
            actorPos.y + (isPortrait ? 5.2 : 4.2) + camStyleLift * 0.4,
            actorPos.z - fz * backDist,
          );
        }

        if (snapCamera) {
          deps.camera.position.copy(deps.camPosTarget);
          deps.controls.target.copy(deps.camLookTarget);
        } else {
          const posRate = isTightShot ? 8.0 : 5.5;
          const lookRate = isTightShot ? 9.0 : 6.2;
          deps.camera.position.lerp(deps.camPosTarget, 1 - Math.exp(-posRate * dt));
          deps.controls.target.lerp(deps.camLookTarget, 1 - Math.exp(-lookRate * dt));
        }
        deps.camera.lookAt(deps.controls.target);

        if (clockElapsed - state.lastHudPushAt >= 0.1 || stepped.events.length > 0) {
          state.lastHudPushAt = clockElapsed;
          cur.onGuessSoundHud?.({
            active: true,
            phase: state.machine.phase,
            lang: gsPlan.lang,
            seedCode: gsPlan.seedCode,
            title: gsPlan.title,
            badge: gsPlan.badge,
            mapId: gsPlan.mapId,
            lanePreset: gsPlan.lanePreset,
            roundIndex: state.machine.roundIndex,
            roundCount: gsPlan.rounds.length,
            countdownValue: state.countdownVal,
            winnerSlot: activeRound.winnerSlot,
            winnerLabel: getSoundQuizLabel(activeRound.winner, gsPlan.lang),
            winnerEmoji: activeRound.winner.emoji,
            winnerSoundHint: gsPlan.lang === 'en' ? activeRound.winner.soundHintEn : activeRound.winner.soundHintId,
            stoppedAtGarage: dPose.stoppedAtGarage,
            gates: activeRound.gates.map((gt) => ({
              slotIndex: gt.slotIndex,
              hex: gt.color.hex,
              label: getSoundQuizLabel(gt.actor, gsPlan.lang),
              emoji: gt.actor.emoji,
              isWinner: gt.isWinner,
            })),
            progress: getEpisodeProgress(state.machine),
          });
        }
      }
    }
  } else if (state.boundSeq !== -1) {
    state.boundSeq = -1;
    state.loopTriggeredSeq = -1;
    state.machine = null;
    state.countdownVal = 0;
    deps.stage.root.visible = false;
    deps.stage.disposeActors();
    cur.audioEngine.stopGuessSoundAudio();
    cur.onGuessSoundHud?.(null);
    deps.syncAdBillboards(true);
  }
}
