import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { colorHeadingForward } from '../../sim/colorMode/index.ts';
import {
  buildConvoyOrderHudSnapshot,
  computeConvoyOrderPose,
  createConvoyOrderMachine,
  startConvoyOrderMachine,
  stepConvoyOrderMachine,
  type ConvoyOrderEpisodePlan,
  type ConvoyOrderMachineState,
} from '../../sim/convoyOrder/index.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import type { EngineAudioCandidate } from '../audio.ts';
import type { createConvoyOrderStage } from '../convoyOrder3d.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface ConvoyOrderStageState {
  machine: ConvoyOrderMachineState | null;
  boundSeq: number;
  loopTriggeredSeq: number;
  lastHudPushAt: number;
  pendingPraise: boolean;
  praiseWaitSec: number;
  waitingLoopAfterDone: boolean;
  quietGapSec: number;
  quietWaitTotalSec: number;
}

export interface ConvoyOrderStageDeps {
  stage: ReturnType<typeof createConvoyOrderStage>;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  camPosTarget: THREE.Vector3;
  camLookTarget: THREE.Vector3;
  syncAdBillboards: (force?: boolean) => void;
  triggerPartyEffects: (pos: THREE.Vector3, grand: boolean) => void;
}

export function stepConvoyOrderStage(
  deps: ConvoyOrderStageDeps,
  state: ConvoyOrderStageState,
  cur: SimulatorViewportProps,
  plan: ConvoyOrderEpisodePlan | null,
  dt: number,
  clockElapsed: number,
): EngineAudioCandidate | null {
  const seq = cur.convoyOrderRunSeq ?? 0;
  let hostCandidate: EngineAudioCandidate | null = null;

  if (plan && cur.mode === 'play') {
    const sampleGround = (x: number, z: number) => sampleTerrainHeight(cur.terrain, x, z);
    let snapCamera = false;

    if (seq !== state.boundSeq) {
      state.boundSeq = seq;
      state.lastHudPushAt = clockElapsed;
      state.pendingPraise = false;
      state.praiseWaitSec = 0;
      state.waitingLoopAfterDone = false;
      state.quietGapSec = 0;
      state.quietWaitTotalSec = 0;
      snapCamera = true;
      deps.controls.enabled = false;
      deps.stage.root.visible = true;
      state.machine = startConvoyOrderMachine(plan).state ?? createConvoyOrderMachine(plan);
      deps.stage.populate(plan, sampleGround, cur.adBillboardsConfig?.items);
      deps.syncAdBillboards(true);
      cur.audioEngine.stopEduVoice();
      cur.audioEngine.playPhraseVoice(
        plan.lang === 'en' ? plan.introPromptEn : plan.introPromptId,
        plan.lang,
        'tts-only',
        { rate: 0.94, pitch: 1.05, minDuckMs: 2400, allowEvenIfNoTts: true },
      );
      cur.onConvoyOrderHud?.(buildConvoyOrderHudSnapshot(plan, state.machine));
    }

    if (state.machine) {
      const stepped = stepConvoyOrderMachine(
        { ...state.machine, paused: Boolean(cur.runSettings.paused) },
        plan,
        dt,
      );
      state.machine = stepped.state;

      for (const ev of stepped.events) {
        if (ev.type === 'item_pickup') {
          cur.audioEngine.playPop();
          if (ev.kind === 'number' && ev.numericValue !== undefined) {
            cur.audioEngine.playNumberVoice(ev.numericValue, plan.lang);
          } else {
            cur.audioEngine.playLetterVoice(ev.token, plan.lang);
          }
          const item = plan.items[ev.index];
          if (item) {
            const iy = sampleGround(item.x, item.z);
            deps.triggerPartyEffects(new THREE.Vector3(item.x, iy + 2.4, item.z), false);
          }
        } else if (ev.type === 'celebrate') {
          cur.audioEngine.playGarageSuccessChime();
          state.pendingPraise = true;
          state.praiseWaitSec = 0;
          const gy = sampleGround(plan.finishGate.x, plan.finishGate.z);
          deps.triggerPartyEffects(new THREE.Vector3(plan.finishGate.x, gy + 4.0, plan.finishGate.z), true);
        } else if (ev.type === 'episode_done') {
          if (state.loopTriggeredSeq !== seq && !state.waitingLoopAfterDone) {
            state.waitingLoopAfterDone = true;
            state.quietGapSec = 0;
            state.quietWaitTotalSec = 0;
          }
        }
      }

      // Queue praise narration cleanly so it never cuts off the last letter/number voice
      if (state.pendingPraise && !cur.runSettings.paused) {
        state.praiseWaitSec += dt;
        if (!cur.audioEngine.isEduVoiceBusy() || state.praiseWaitSec >= 1.4) {
          state.pendingPraise = false;
          cur.audioEngine.playPhraseVoice(
            plan.lang === 'en' ? plan.praiseEn : plan.praiseId,
            plan.lang,
            'tts-only',
            { rate: 0.94, pitch: 1.08, minDuckMs: 2800, allowEvenIfNoTts: true },
          );
        }
      }

      // Wait until praise audio finishes completely + quiet breath before switching to next word/session
      if (state.waitingLoopAfterDone && !cur.runSettings.paused && state.loopTriggeredSeq !== seq) {
        state.quietWaitTotalSec += dt;
        if (cur.audioEngine.isEduVoiceBusy()) {
          state.quietGapSec = 0;
        } else {
          state.quietGapSec += dt;
        }
        if ((state.quietGapSec >= 1.0 && !state.pendingPraise) || state.quietWaitTotalSec >= 4.5) {
          state.waitingLoopAfterDone = false;
          state.loopTriggeredSeq = seq;
          cur.onConvoyOrderLoopNext?.();
        }
      }

      const pose = computeConvoyOrderPose(state.machine);
      deps.stage.updatePose(plan, pose, sampleGround, clockElapsed, dt);
      const leaderPos = deps.stage.getLeaderWorldPos();

      if (pose.speedNorm > 0.08 && !cur.runSettings.paused) {
        hostCandidate = {
          assetId: plan.leader.assetId,
          soundClass: plan.leader.soundClass,
          speedAbs: pose.speedNorm * 13,
          maxSpeed: 18,
          isCharacter: false,
          distanceScale: 0.94,
          worldPos: { x: leaderPos.x, y: leaderPos.y, z: leaderPos.z },
        };
        if (
          plan.leader.hasSiren &&
          (plan.leader.assetId === 'police_car' || plan.leader.assetId === 'fire_truck')
        ) {
          cur.audioEngine.tickMovingSiren(plan.leader.assetId, clockElapsed, false, 0.72);
        }
      }

      const isPortrait = cur.recordAspect === '9:16' || deps.camera.aspect < 0.85;
      const fwd = colorHeadingForward(pose.leader.rotY);
      const rightX = -fwd.z;
      const rightZ = fwd.x;

      if (state.machine.phase === 'CELEBRATE' || state.machine.phase === 'COOLDOWN' || state.machine.phase === 'DONE') {
        const orbit = Math.sin(clockElapsed * 1.1) * (isPortrait ? 9.5 : 13.0);
        const dist = isPortrait ? 31.0 : 25.0;
        deps.camLookTarget.set(leaderPos.x - fwd.x * 5.0, leaderPos.y + 4.2, leaderPos.z - fwd.z * 5.0);
        deps.camPosTarget.set(
          leaderPos.x + fwd.x * dist + rightX * orbit,
          leaderPos.y + (isPortrait ? 12.0 : 9.6),
          leaderPos.z + fwd.z * dist + rightZ * orbit,
        );
      } else {
        const nextItem = plan.items[state.machine.attachedCount];
        const aimX = nextItem ? nextItem.x : plan.finishGate.x;
        const aimZ = nextItem ? nextItem.z : plan.finishGate.z;
        const dxAim = aimX - leaderPos.x;
        const dzAim = aimZ - leaderPos.z;
        const aimDist = Math.hypot(dxAim, dzAim);
        const lookBias = nextItem ? Math.min(0.46, Math.min(aimDist, 28) / 48) : 0.35;
        const lookX = aimDist > 0.5 ? leaderPos.x + (dxAim / aimDist) * Math.min(aimDist, 26) * lookBias : leaderPos.x + fwd.x * 8.0;
        const lookZ = aimDist > 0.5 ? leaderPos.z + (dzAim / aimDist) * Math.min(aimDist, 26) * lookBias : leaderPos.z + fwd.z * 8.0;

        // Angle slightly wider & higher as the wagon train grows so every carriage stays readable
        const trainExtra = Math.min(9.5, state.machine.attachedCount * 1.25);
        const backDist = (isPortrait ? 22.0 : 18.0) + trainExtra;
        const sideOff = (isPortrait ? 7.5 : 8.5) + trainExtra * 0.4;
        const camH = (isPortrait ? 11.4 : 8.8) + trainExtra * 0.32;
        deps.camLookTarget.set(lookX, leaderPos.y + 2.3, lookZ);
        deps.camPosTarget.set(
          leaderPos.x - fwd.x * backDist + rightX * sideOff,
          leaderPos.y + camH,
          leaderPos.z - fwd.z * backDist + rightZ * sideOff,
        );
      }

      if (snapCamera) {
        deps.camera.position.copy(deps.camPosTarget);
        deps.controls.target.copy(deps.camLookTarget);
      } else {
        deps.camera.position.lerp(deps.camPosTarget, 1 - Math.exp(-2.3 * dt));
        deps.controls.target.lerp(deps.camLookTarget, 1 - Math.exp(-3.0 * dt));
      }
      deps.camera.lookAt(deps.controls.target);

      if (clockElapsed - state.lastHudPushAt >= 0.1 || stepped.events.length > 0) {
        state.lastHudPushAt = clockElapsed;
        cur.onConvoyOrderHud?.(buildConvoyOrderHudSnapshot(plan, state.machine));
      }
    }
  } else if (state.boundSeq !== -1) {
    state.boundSeq = -1;
    state.loopTriggeredSeq = -1;
    state.pendingPraise = false;
    state.praiseWaitSec = 0;
    state.waitingLoopAfterDone = false;
    state.quietGapSec = 0;
    state.quietWaitTotalSec = 0;
    state.machine = null;
    deps.stage.root.visible = false;
    deps.stage.dispose();
    cur.onConvoyOrderHud?.(null);
    deps.syncAdBillboards(true);
  }

  return hostCandidate;
}
