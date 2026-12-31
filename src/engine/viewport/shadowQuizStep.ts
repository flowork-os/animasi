import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import {
  buildShadowQuizHudSnapshot,
  computeShadowQuizDrivePose,
  computeShadowQuizTurntablePose,
  createShadowQuizMachine,
  startShadowQuizMachine,
  stepShadowQuizMachine,
  type ShadowQuizEpisodePlan,
  type ShadowQuizMachineState,
} from '../../sim/shadowQuiz/index.ts';
import type { EngineAudioCandidate } from '../audio.ts';
import type { createShadowQuizStage } from '../shadowQuiz3d.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface ShadowQuizStageState {
  machine: ShadowQuizMachineState | null;
  boundSeq: number;
  loopTriggeredSeq: number;
  lastHudPushAt: number;
}

export interface ShadowQuizStageDeps {
  stage: ReturnType<typeof createShadowQuizStage>;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  camPosTarget: THREE.Vector3;
  camLookTarget: THREE.Vector3;
  syncAdBillboards: (force?: boolean) => void;
  triggerPartyEffects: (pos: THREE.Vector3, grand: boolean) => void;
  onOverlayHud?: (hud: import('../../sim/shadowQuiz/index.ts').ShadowQuizHudSnapshot | null) => void;
}

function playRevealAuthenticSound(
  cur: SimulatorViewportProps,
  winner: ShadowQuizEpisodePlan['rounds'][number]['winner'],
  lang: ShadowQuizEpisodePlan['lang'],
): void {
  const voiceLang: 'id' | 'en' = lang === 'en' ? 'en' : 'id';
  const label = voiceLang === 'en' ? winner.labelEn : winner.labelId;
  const kind: 'animal' | 'vehicle' = winner.category === 'animal' ? 'animal' : 'vehicle';

  if (winner.soundKind === 'custom' && winner.customItemId) {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    if (winner.hasCustomAudio) {
      void cur.audioEngine.playCustomQuizAudio(winner.customItemId, { gain: 1.05, skipStop: true });
    }
    cur.audioEngine.playPhraseVoice(
      voiceLang === 'en' ? `Awesome! It's ${label}!` : `Hebat! Ini ${label}!`,
      voiceLang,
      voiceLang,
      { allowEvenIfNoTts: true },
    );
    return;
  }

  if (winner.soundKind === 'siren' && winner.sirenKind) {
    cur.audioEngine.playSirenPulse(winner.sirenKind, 1.0, 'siren');
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    cur.audioEngine.playPhraseVoice(
      voiceLang === 'en' ? `Awesome! It's a ${label}!` : `Hebat! Ini ${label}!`,
      voiceLang, voiceLang, { allowEvenIfNoTts: true },
    );
  } else if (winner.soundKind === 'creature') {
    cur.audioEngine.playCreatureVoice(winner.assetId);
    cur.audioEngine.playGuessSoundReveal(winner.assetId, voiceLang, { label, kind: 'animal' });
  } else if (winner.soundKind === 'engine') {
    cur.audioEngine.playGuessSoundClue(winner.assetId, voiceLang);
    cur.audioEngine.playGuessSoundReveal(winner.assetId, voiceLang, { label, kind: 'vehicle' });
  } else {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    cur.audioEngine.playPhraseVoice(
      voiceLang === 'en' ? `Awesome! It's ${label}!` : `Hebat! Ini ${label}!`,
      voiceLang, voiceLang, { allowEvenIfNoTts: true },
    );
  }
}

export function stepShadowQuizStage(
  deps: ShadowQuizStageDeps,
  state: ShadowQuizStageState,
  cur: SimulatorViewportProps,
  plan: ShadowQuizEpisodePlan | null,
  dt: number,
  clockElapsed: number,
): EngineAudioCandidate | null {
  const seq = cur.shadowQuizRunSeq ?? 0;
  let hostCandidate: EngineAudioCandidate | null = null;

  if (plan && cur.mode === 'play') {
    const sampleGround = (x: number, z: number) => sampleTerrainHeight(cur.terrain, x, z);
    let snapCamera = false;

    if (seq !== state.boundSeq) {
      state.boundSeq = seq;
      state.loopTriggeredSeq = -1;
      snapCamera = true;
      deps.controls.enabled = false;
      deps.stage.root.visible = true;
      const started = startShadowQuizMachine(createShadowQuizMachine(), plan);
      state.machine = started.state;
      deps.stage.populateEpisode(plan, sampleGround);
      deps.syncAdBillboards(true);
      const initHud = buildShadowQuizHudSnapshot(started.state);
      deps.onOverlayHud?.(initHud);
      cur.onShadowQuizHud?.(initHud);
      state.lastHudPushAt = clockElapsed;
    }

    if (state.machine) {
      const stepped = cur.runSettings.paused
        ? { state: state.machine, events: [] }
        : stepShadowQuizMachine(state.machine, dt);
      state.machine = stepped.state;
      const activeRound = plan.rounds[Math.min(state.machine.roundIndex, plan.rounds.length - 1)];

      for (const ev of stepped.events) {
        if (ev.type === 'round_enter' && plan.rounds[ev.roundIndex]) {
          const r = plan.rounds[ev.roundIndex];
          deps.stage.setActiveRound(r, sampleGround(r.stopPos.x, r.stopPos.z));
          cur.audioEngine.playBlackboxMysterySound(0.6);
        } else if (ev.type === 'countdown_tick') {
          cur.audioEngine.playCountdownTick(ev.value);
          if (ev.value === 1) cur.audioEngine.playBlackboxMysterySound(0.9);
        } else if (ev.type === 'reveal') {
          playRevealAuthenticSound(cur, ev.winner, plan.lang);
          const burstPos = deps.stage.getSubjectWorldPos().clone();
          burstPos.y += 1.2;
          deps.triggerPartyEffects(burstPos, true);
        } else if (ev.type === 'episode_done') {
          if (state.loopTriggeredSeq !== seq && cur.onShadowQuizLoopNext) {
            state.loopTriggeredSeq = seq;
            cur.onShadowQuizLoopNext();
          }
        }
      }

      if (activeRound) {
        const drivePose = computeShadowQuizDrivePose(state.machine.phase, state.machine.phaseElapsed);
        const turnPose = computeShadowQuizTurntablePose(state.machine);
        deps.stage.updateStageAndHost(activeRound, drivePose, turnPose, sampleGround, clockElapsed, cur.runSettings.paused ? 0 : dt);

        const hostPos = deps.stage.getHostWorldPos();
        const hostMeta = deps.stage.getHostMeta();
        if (!drivePose.stoppedAtStage && drivePose.speedNorm > 0.08 && !cur.runSettings.paused) {
          const soundClass = hostMeta.isCharacter ? 'foot' : /tank/i.test(hostMeta.assetId) ? 'tank' : /truck|bus|fire/i.test(hostMeta.assetId) ? 'truck' : 'sedan';
          hostCandidate = {
            assetId: hostMeta.assetId, soundClass, speedAbs: drivePose.speedNorm * 16, maxSpeed: 18,
            isCharacter: hostMeta.isCharacter, distanceScale: 0.9,
            worldPos: { x: hostPos.x, y: hostPos.y, z: hostPos.z },
          };
          if (hostMeta.isCharacter) {
            cur.audioEngine.tickMovementStep(hostMeta.assetId, drivePose.speedNorm * 16, 18, clockElapsed);
          } else if (hostMeta.assetId === 'police_car' || hostMeta.assetId === 'fire_truck' || hostMeta.assetId === 'ambulance') {
            cur.audioEngine.tickMovingSiren(hostMeta.assetId, clockElapsed, false, 0.7);
          }
        }

        const isPortrait = cur.recordAspect === '9:16' || deps.camera.aspect < 0.85;
        const fx = -Math.sin(activeRound.headingRotY);
        const fz = -Math.cos(activeRound.headingRotY);
        const rx = -fz;
        const rz = fx;
        const stopGy = sampleGround(activeRound.stopPos.x, activeRound.stopPos.z);

        if (state.machine.phase === 'INTRO') {
          const toX = activeRound.stopPos.x - hostPos.x;
          const toZ = activeRound.stopPos.z - hostPos.z;
          const len = Math.hypot(toX, toZ);
          const dfx = len > 1 ? toX / len : fx;
          const dfz = len > 1 ? toZ / len : fz;
          const back = isPortrait ? 22.0 : 19.5;
          const cx = hostPos.x - dfx * back;
          const cz = hostPos.z - dfz * back;
          const camGy = sampleGround(cx, cz);
          deps.camLookTarget.set(hostPos.x + dfx * Math.min(len, 22), hostPos.y + 2.8, hostPos.z + dfz * Math.min(len, 22));
          deps.camPosTarget.set(cx, Math.max(hostPos.y, camGy) + (isPortrait ? 7.8 : 6.6), cz);
        } else if (state.machine.phase === 'DRIVE_OUT') {
          const back = isPortrait ? 23.0 : 20.5;
          const cx = hostPos.x - fx * back;
          const cz = hostPos.z - fz * back;
          const camGy = sampleGround(cx, cz);
          deps.camLookTarget.set(hostPos.x, hostPos.y + 2.5, hostPos.z);
          deps.camPosTarget.set(cx, Math.max(hostPos.y, camGy) + (isPortrait ? 7.5 : 6.4), cz);
        } else {
          // Stopped at spotlight stage — unobstructed front framing of silhouette/reveal + halo + side host + reklame!
          const back = isPortrait ? (turnPose.isSilhouette ? 23.5 : 21.0) : (turnPose.isSilhouette ? 17.5 : 15.8);
          const sideShift = isPortrait ? 0 : -1.2 * activeRound.cameraSide;
          const cx = activeRound.stopPos.x - fx * back + rx * sideShift;
          const cz = activeRound.stopPos.z - fz * back + rz * sideShift;
          const camGy = sampleGround(cx, cz);
          deps.camLookTarget.set(activeRound.stopPos.x, stopGy + (isPortrait ? 2.6 : 3.0), activeRound.stopPos.z);
          deps.camPosTarget.set(cx, Math.max(stopGy, camGy) + (isPortrait ? 5.6 : 4.8), cz);
        }

        if (snapCamera) {
          deps.camera.position.copy(deps.camPosTarget);
          deps.controls.target.copy(deps.camLookTarget);
        } else {
          const rate = drivePose.stoppedAtStage ? 3.4 : 2.4;
          deps.camera.position.lerp(deps.camPosTarget, 1 - Math.exp(-rate * dt));
          deps.controls.target.lerp(deps.camLookTarget, 1 - Math.exp(-rate * dt));
        }
        deps.camera.lookAt(deps.controls.target);

        const liveHud = buildShadowQuizHudSnapshot(state.machine);
        deps.onOverlayHud?.(liveHud);
        if (clockElapsed - state.lastHudPushAt >= 0.08 || stepped.events.length > 0) {
          state.lastHudPushAt = clockElapsed;
          cur.onShadowQuizHud?.(liveHud);
        }
      }
    }
  } else if (state.boundSeq !== -1) {
    state.boundSeq = -1;
    state.loopTriggeredSeq = -1;
    state.machine = null;
    deps.stage.root.visible = false;
    deps.stage.clearActor();
    deps.onOverlayHud?.(null);
    cur.onShadowQuizHud?.(null);
    deps.syncAdBillboards(true);
  }
  return hostCandidate;
}
