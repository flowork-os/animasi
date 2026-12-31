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
import type { EngineAudioCandidate } from '../audio.ts';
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
  onOverlayHud?: (hud: import('../../sim/eduModes/guessSound.ts').GuessSoundHudSnapshot | null) => void;
}

export function stepGuessSoundStage(
  deps: GuessSoundStageDeps,
  state: GuessSoundStageState,
  cur: SimulatorViewportProps,
  gsPlan: GuessSoundEpisodePlan | null,
  dt: number,
  clockElapsed: number,
): EngineAudioCandidate | null {
  const gsSeq = cur.guessSoundRunSeq ?? 0;
  let hostEngineCandidate: EngineAudioCandidate | null = null;
  if (gsPlan && cur.mode === 'play') {
    const sampleGroundGs = (x: number, z: number) => sampleTerrainHeight(cur.terrain, x, z);
    let snapCamera = false;
    if (gsSeq !== state.boundSeq) {
      state.boundSeq = gsSeq;
      state.countdownVal = 0;
      snapCamera = true;
      deps.controls.enabled = false;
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
          if (activeRound.winner.customItemId && activeRound.winner.hasCustomAudio) {
            cur.audioEngine.playBlackboxMysterySound(0.8);
            void cur.audioEngine.playCustomQuizAudio(activeRound.winner.customItemId, { gain: 1.05, skipStop: true });
          } else {
            cur.audioEngine.playGuessSoundPromptThenClue(activeRound.winner.assetId, gsPlan.lang);
          }
        } else if (ev.type === 'countdown_tick' && ev.countdownValue) {
          state.countdownVal = ev.countdownValue;
          cur.audioEngine.playCountdownTick(ev.countdownValue);
          if (ev.countdownValue === 2 && activeRound) {
            if (activeRound.winner.customItemId && activeRound.winner.hasCustomAudio) {
              void cur.audioEngine.playCustomQuizAudio(activeRound.winner.customItemId, { gain: 1.0, skipStop: true });
            } else {
              cur.audioEngine.playGuessSoundClue(activeRound.winner.assetId, gsPlan.lang);
            }
          } else {
            cur.audioEngine.playBlackboxMysterySound(ev.countdownValue === 1 ? 0.9 : 0.7);
          }
        } else if (ev.type === 'phase_enter' && ev.phase === 'REVEAL' && activeRound) {
          state.countdownVal = 0;
          const label = getSoundQuizLabel(activeRound.winner, gsPlan.lang);
          if (activeRound.winner.customItemId) {
            cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
            if (activeRound.winner.hasCustomAudio) {
              void cur.audioEngine.playCustomQuizAudio(activeRound.winner.customItemId, { gain: 1.0, skipStop: true });
            }
            cur.audioEngine.playPhraseVoice(
              gsPlan.lang === 'en' ? `Awesome! It's ${label}!` : `Hebat! Ini ${label}!`,
              gsPlan.lang === 'en' ? 'en' : 'id',
              gsPlan.lang === 'en' ? 'en' : 'id',
              { allowEvenIfNoTts: true },
            );
          } else {
            cur.audioEngine.playGuessSoundReveal(activeRound.winner.assetId, gsPlan.lang, {
              label,
              kind: activeRound.winner.kind,
            });
          }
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

        const isPortrait = cur.recordAspect === '9:16' || deps.camera.aspect < 0.85;
        const fx = -Math.sin(activeRound.headingRotY);
        const fz = -Math.cos(activeRound.headingRotY);
        const actorPos = deps.stage.getActorWorldPos();
        const stopGy = sampleGroundGs(activeRound.stopPos.x, activeRound.stopPos.z);

        const hostMeta = deps.stage.getHostMeta();
        if (!dPose.stoppedAtGarage && dPose.speedNorm > 0.08 && !cur.runSettings.paused) {
          const hostSpeed = dPose.speedNorm * 16;
          const soundClass = hostMeta.isCharacter
            ? 'foot'
            : /tank/i.test(hostMeta.assetId)
              ? 'tank'
              : /truck|bus|fire|dump|cargo/i.test(hostMeta.assetId)
                ? 'truck'
                : /tractor/i.test(hostMeta.assetId)
                  ? 'tractor'
                  : /heli/i.test(hostMeta.assetId)
                    ? 'heli'
                    : /plane|jet/i.test(hostMeta.assetId)
                      ? 'plane'
                      : 'sedan';
          hostEngineCandidate = {
            assetId: hostMeta.assetId,
            soundClass,
            speedAbs: hostSpeed,
            maxSpeed: 18,
            isCharacter: hostMeta.isCharacter,
            distanceScale: 0.92,
            worldPos: { x: actorPos.x, y: actorPos.y, z: actorPos.z },
          };
          if (hostMeta.isCharacter) {
            cur.audioEngine.tickMovementStep(hostMeta.assetId, hostSpeed, 18, clockElapsed);
          } else if (
            hostMeta.assetId === 'police_car' ||
            hostMeta.assetId === 'fire_truck' ||
            hostMeta.assetId === 'ambulance'
          ) {
            cur.audioEngine.tickMovingSiren(hostMeta.assetId, clockElapsed, false, 0.7);
          }
        }

        const camStyleLift = gsPlan.cameraStyle === 'high_arc' ? 1.2 : gsPlan.cameraStyle === 'low_hero' ? -0.6 : 0;
        const isTightShot =
          state.machine.phase === 'ACTION' ||
          state.machine.phase === 'COUNTDOWN' ||
          state.machine.phase === 'REVEAL';

        if (state.machine.phase === 'HOOK' || state.machine.phase === 'SETUP') {
          // Smooth elevated rear chase behind host looking ahead toward the mystery garage
          const toGx = activeRound.stopPos.x - actorPos.x;
          const toGz = activeRound.stopPos.z - actorPos.z;
          const toGLen = Math.hypot(toGx, toGz);
          const dfx = toGLen > 1 ? toGx / toGLen : fx;
          const dfz = toGLen > 1 ? toGz / toGLen : fz;
          const backDist = isPortrait ? 20.5 : 18.5;
          const lookAhead = Math.min(toGLen, isPortrait ? 22 : 24);
          deps.camLookTarget.set(actorPos.x + dfx * lookAhead, actorPos.y + 3.0, actorPos.z + dfz * lookAhead);
          deps.camPosTarget.set(
            actorPos.x - dfx * backDist,
            actorPos.y + (isPortrait ? 6.4 : 5.4) + camStyleLift * 0.5,
            actorPos.z - dfz * backDist,
          );
        } else if (state.machine.phase === 'ACTION' || state.machine.phase === 'COUNTDOWN') {
          // Wide front framing keeping full garage, marquee, and pad inside the 9:16 Shorts crop
          const backDist = isPortrait ? 34.5 : 27.5;
          deps.camLookTarget.set(
            activeRound.stopPos.x,
            stopGy + (isPortrait ? 2.4 : 3.2),
            activeRound.stopPos.z,
          );
          deps.camPosTarget.set(
            activeRound.stopPos.x - fx * backDist,
            stopGy + (isPortrait ? 6.6 : 5.0) + camStyleLift * 0.35,
            activeRound.stopPos.z - fz * backDist,
          );
        } else if (state.machine.phase === 'REVEAL') {
          // Wide hero framing keeping open garage + emerging actor cleanly inside 9:16 Shorts crop
          const emergeX = activeRound.stopPos.x - fx * 7.8;
          const emergeZ = activeRound.stopPos.z - fz * 7.8;
          const emergeGy = sampleGroundGs(emergeX, emergeZ);
          const backDist = isPortrait ? 30.5 : 24.0;
          deps.camLookTarget.set(emergeX, emergeGy + (isPortrait ? 1.8 : 2.5), emergeZ);
          deps.camPosTarget.set(
            activeRound.stopPos.x - fx * backDist,
            emergeGy + (isPortrait ? 5.2 : 3.8),
            activeRound.stopPos.z - fz * backDist,
          );
        } else {
          // Calm smooth follow while host curves smoothly away to the next garage
          const backDist = isPortrait ? 22.5 : 20.0;
          deps.camLookTarget.set(actorPos.x, actorPos.y + 2.6, actorPos.z);
          deps.camPosTarget.set(
            actorPos.x - fx * backDist,
            actorPos.y + (isPortrait ? 6.2 : 5.2) + camStyleLift * 0.4,
            actorPos.z - fz * backDist,
          );
        }

        if (snapCamera) {
          deps.camera.position.copy(deps.camPosTarget);
          deps.controls.target.copy(deps.camLookTarget);
        } else {
          const posRate = isTightShot ? 3.2 : 2.2;
          const lookRate = isTightShot ? 3.8 : 2.8;
          deps.camera.position.lerp(deps.camPosTarget, 1 - Math.exp(-posRate * dt));
          deps.controls.target.lerp(deps.camLookTarget, 1 - Math.exp(-lookRate * dt));
        }
        deps.camera.lookAt(deps.controls.target);

        const liveHud = {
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
        };
        deps.onOverlayHud?.(liveHud);
        if (clockElapsed - state.lastHudPushAt >= 0.1 || stepped.events.length > 0) {
          state.lastHudPushAt = clockElapsed;
          cur.onGuessSoundHud?.(liveHud);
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
    deps.onOverlayHud?.(null);
    cur.onGuessSoundHud?.(null);
    deps.syncAdBillboards(true);
  }
  return hostEngineCandidate;
}
