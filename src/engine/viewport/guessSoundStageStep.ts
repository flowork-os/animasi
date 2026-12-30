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
          cur.audioEngine.playGuessSoundClue(activeRound.winner.assetId, gsPlan.lang);
        } else if (ev.type === 'countdown_tick' && ev.countdownValue) {
          state.countdownVal = ev.countdownValue;
          cur.audioEngine.playCountdownTick(ev.countdownValue);
          if (ev.countdownValue === 2 && activeRound) {
            cur.audioEngine.playGuessSoundClue(activeRound.winner.assetId, gsPlan.lang);
          }
        } else if (ev.type === 'phase_enter' && ev.phase === 'REVEAL' && activeRound) {
          state.countdownVal = 0;
          cur.audioEngine.playGuessSoundReveal(activeRound.winner.assetId, gsPlan.lang);
          const stopGy = sampleGroundGs(activeRound.stopPos.x, activeRound.stopPos.z);
          deps.triggerPartyEffects(new THREE.Vector3(activeRound.stopPos.x, stopGy + 3.4, activeRound.stopPos.z), true);
        } else if (ev.type === 'phase_enter' && ev.phase === 'CTA') {
          state.countdownVal = 0;
        }
      }

      if (activeRound) {
        const pProg = getPhaseProgress(state.machine);
        const dPose = computeGuessSoundDrivePose(state.machine.phase, pProg);
        deps.stage.updatePose(activeRound, dPose, clockElapsed, dt, sampleGroundGs, gsPlan.lang);

        const isPortrait = cur.recordAspect === '9:16' || cur.guessSoundFormat === 'short_9_16';
        const fx = -Math.sin(activeRound.headingRotY);
        const fz = -Math.cos(activeRound.headingRotY);
        const rx = -fz;
        const rz = fx;
        const side = activeRound.cameraSide;
        const actorPos = deps.stage.getActorWorldPos();
        const stopGy = sampleGroundGs(activeRound.stopPos.x, activeRound.stopPos.z);

        const camStyleLift = gsPlan.cameraStyle === 'high_arc' ? 2.2 : gsPlan.cameraStyle === 'low_hero' ? -0.9 : 0;
        const styleLatScale = gsPlan.cameraStyle === 'chase' ? 0.65 : gsPlan.cameraStyle === 'orbit' ? 1.0 : 0.85;
        if (state.machine.phase === 'HOOK' || state.machine.phase === 'SETUP') {
          // Chase behind host looking forward toward roadside reklame billboards and destination closed garage
          const toGx = activeRound.stopPos.x - actorPos.x;
          const toGz = activeRound.stopPos.z - actorPos.z;
          const toGLen = Math.hypot(toGx, toGz);
          const dfx = toGLen > 1 ? toGx / toGLen : fx;
          const dfz = toGLen > 1 ? toGz / toGLen : fz;
          const drx = -dfz;
          const drz = dfx;
          const backDist = isPortrait ? 20 : 17.5;
          const latOff = isPortrait ? 0 : 7.0 * side * styleLatScale;
          const lookAhead = Math.min(toGLen, isPortrait ? 18 : 22);
          deps.camLookTarget.set(actorPos.x + dfx * lookAhead, actorPos.y + 3.0, actorPos.z + dfz * lookAhead);
          deps.camPosTarget.set(
            actorPos.x - dfx * backDist + drx * latOff,
            actorPos.y + (isPortrait ? 8.8 : 6.8) + camStyleLift,
            actorPos.z - dfz * backDist + drz * latOff,
          );
        } else if (state.machine.phase === 'ACTION' || state.machine.phase === 'COUNTDOWN') {
          const backDist = isPortrait ? 31 : 25;
          const latOff = isPortrait
            ? Math.sin(clockElapsed * 0.45) * 0.55
            : 11.0 * side * styleLatScale + Math.sin(clockElapsed * 0.55) * 1.2;
          const lookShift = isPortrait ? 5.6 : 3.8;
          deps.camLookTarget.set(activeRound.stopPos.x - fx * lookShift, stopGy + 3.2, activeRound.stopPos.z - fz * lookShift);
          deps.camPosTarget.set(
            activeRound.stopPos.x - fx * backDist + rx * latOff,
            stopGy + (isPortrait ? 9.6 : 7.0) + camStyleLift,
            activeRound.stopPos.z - fz * backDist + rz * latOff,
          );
        } else if (state.machine.phase === 'REVEAL') {
          const backDist = isPortrait ? 24 : 17.0;
          const latOff = isPortrait ? 0 : 6.4 * side * styleLatScale;
          deps.camLookTarget.set(activeRound.stopPos.x, stopGy + 2.8, activeRound.stopPos.z);
          deps.camPosTarget.set(
            activeRound.stopPos.x - fx * backDist + rx * latOff,
            stopGy + (isPortrait ? 7.6 : 5.4) + camStyleLift * 0.6,
            activeRound.stopPos.z - fz * backDist + rz * latOff,
          );
        } else {
          const backDist = isPortrait ? 25 : 16.5;
          const latOff = isPortrait ? 0 : 7.8 * side * styleLatScale;
          deps.camLookTarget.set(actorPos.x, actorPos.y + 2.5, actorPos.z);
          deps.camPosTarget.set(
            actorPos.x - fx * backDist + rx * latOff,
            actorPos.y + (isPortrait ? 8.8 : 6.2) + camStyleLift * 0.6,
            actorPos.z - fz * backDist + rz * latOff,
          );
        }

        if (snapCamera) {
          deps.camera.position.copy(deps.camPosTarget);
          deps.controls.target.copy(deps.camLookTarget);
        } else {
          deps.camera.position.lerp(deps.camPosTarget, 1 - Math.exp(-3.6 * dt));
          deps.controls.target.lerp(deps.camLookTarget, 1 - Math.exp(-4.2 * dt));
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
    state.machine = null;
    state.countdownVal = 0;
    deps.stage.root.visible = false;
    deps.stage.disposeActors();
    cur.audioEngine.stopGuessSoundAudio();
    cur.onGuessSoundHud?.(null);
    deps.syncAdBillboards(true);
  }
}
