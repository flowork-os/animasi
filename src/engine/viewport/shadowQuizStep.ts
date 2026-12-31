import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import {
  buildShadowQuizHudSnapshot,
  computeShadowQuizTurntablePose,
  createShadowQuizMachine,
  startShadowQuizMachine,
  stepShadowQuizMachine,
  type ShadowQuizEpisodePlan,
  type ShadowQuizMachineState,
} from '../../sim/shadowQuiz/index.ts';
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
}

function playRevealAuthenticSound(
  cur: SimulatorViewportProps,
  winner: NonNullable<ShadowQuizEpisodePlan['rounds'][number]>['winner'],
  lang: ShadowQuizEpisodePlan['lang'],
): void {
  const voiceLang: 'id' | 'en' = lang === 'en' ? 'en' : 'id';
  const label = voiceLang === 'en' ? winner.labelEn : winner.labelId;
  const kind: 'animal' | 'vehicle' = winner.category === 'animal' ? 'animal' : 'vehicle';

  if (winner.soundKind === 'siren' && winner.sirenKind) {
    cur.audioEngine.playSirenPulse(winner.sirenKind, 1.0, 'siren');
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    cur.audioEngine.playPhraseVoice(
      voiceLang === 'en' ? `Awesome! It's a ${label}!` : `Hebat! Ini ${label}!`,
      voiceLang,
      voiceLang,
      { allowEvenIfNoTts: true },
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
      voiceLang,
      voiceLang,
      { allowEvenIfNoTts: true },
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
): void {
  const seq = cur.shadowQuizRunSeq ?? 0;

  if (plan && cur.mode === 'play') {
    const groundY = sampleTerrainHeight(cur.terrain, 0, 0);
    let snapCamera = false;

    if (seq !== state.boundSeq) {
      state.boundSeq = seq;
      state.loopTriggeredSeq = -1;
      snapCamera = true;
      deps.controls.enabled = false;
      deps.stage.root.visible = true;
      const started = startShadowQuizMachine(createShadowQuizMachine(), plan);
      state.machine = started.state;
      const first = plan.rounds[0];
      if (first) {
        deps.stage.populateRound(first.winner, groundY);
        cur.audioEngine.playBlackboxMysterySound(0.65);
      }
      deps.syncAdBillboards(true);
      cur.onShadowQuizHud?.(buildShadowQuizHudSnapshot(started.state));
      state.lastHudPushAt = clockElapsed;
    }

    if (state.machine) {
      const stepped = cur.runSettings.paused
        ? { state: state.machine, events: [] }
        : stepShadowQuizMachine(state.machine, dt);
      state.machine = stepped.state;

      for (const ev of stepped.events) {
        if (ev.type === 'round_enter') {
          deps.stage.populateRound(ev.winner, groundY);
          cur.audioEngine.playBlackboxMysterySound(0.65);
        } else if (ev.type === 'countdown_tick') {
          cur.audioEngine.playCountdownTick(ev.value);
          if (ev.value === 1) {
            cur.audioEngine.playBlackboxMysterySound(0.9);
          }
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

      const pose = computeShadowQuizTurntablePose(state.machine);
      deps.stage.updatePose(pose, cur.runSettings.paused ? 0 : dt);

      const isPortrait = cur.recordAspect === '9:16' || deps.camera.aspect < 0.85;
      const subjectPos = deps.stage.getSubjectWorldPos();
      const targetDist = isPortrait ? (pose.isSilhouette ? 14.4 : 12.8) : (pose.isSilhouette ? 11.8 : 10.2);
      const camLift = isPortrait ? 2.5 : 2.3;

      deps.camLookTarget.set(subjectPos.x, subjectPos.y - (isPortrait ? 0.55 : 0.35), subjectPos.z);
      deps.camPosTarget.set(subjectPos.x, subjectPos.y + camLift, subjectPos.z + targetDist);

      if (snapCamera) {
        deps.camera.position.copy(deps.camPosTarget);
        deps.controls.target.copy(deps.camLookTarget);
      } else {
        const rate = pose.isSilhouette ? 3.2 : 4.2;
        deps.camera.position.lerp(deps.camPosTarget, 1 - Math.exp(-rate * dt));
        deps.controls.target.lerp(deps.camLookTarget, 1 - Math.exp(-rate * dt));
      }
      deps.camera.lookAt(deps.controls.target);

      if (clockElapsed - state.lastHudPushAt >= 0.08 || stepped.events.length > 0) {
        state.lastHudPushAt = clockElapsed;
        cur.onShadowQuizHud?.(buildShadowQuizHudSnapshot(state.machine));
      }
    }
  } else if (state.boundSeq !== -1) {
    state.boundSeq = -1;
    state.loopTriggeredSeq = -1;
    state.machine = null;
    deps.stage.root.visible = false;
    deps.stage.clearActor();
    cur.onShadowQuizHud?.(null);
    deps.syncAdBillboards(true);
  }
}
