import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  colorHeadingForward,
  computeColorStagePose,
  createColorMachine,
  getColorEpisodeProgress,
  getColorVehicleLabel,
  getPaintColorLabel,
  startColorMachine,
  stepColorMachine,
  type ColorEpisodePlan,
  type ColorMachineState,
} from '../../sim/colorMode/index.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import type { EngineAudioCandidate } from '../audio.ts';
import type { createColorTunnelStage } from '../colorTunnel3d.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface ColorModeStageState {
  machine: ColorMachineState | null;
  boundSeq: number;
  loopTriggeredSeq: number;
  lastHudPushAt: number;
  lastSprayAudioAt: number;
}

export interface ColorModeStageDeps {
  stage: ReturnType<typeof createColorTunnelStage>;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  camPosTarget: THREE.Vector3;
  camLookTarget: THREE.Vector3;
  syncAdBillboards: (force?: boolean) => void;
  triggerPartyEffects: (pos: THREE.Vector3, grand: boolean) => void;
}

export function stepColorModeStage(
  deps: ColorModeStageDeps,
  state: ColorModeStageState,
  cur: SimulatorViewportProps,
  plan: ColorEpisodePlan | null,
  dt: number,
  clockElapsed: number,
): EngineAudioCandidate | null {
  const seq = cur.colorModeRunSeq ?? 0;
  let hostCandidate: EngineAudioCandidate | null = null;

  if (plan && cur.mode === 'play') {
    const sampleGround = (x: number, z: number) => sampleTerrainHeight(cur.terrain, x, z);
    let snapCamera = false;

    if (seq !== state.boundSeq) {
      state.boundSeq = seq;
      state.lastSprayAudioAt = -10;
      snapCamera = true;
      deps.controls.enabled = false;
      deps.stage.root.visible = true;
      state.machine = startColorMachine(createColorMachine(plan.stations.length)).state;
      deps.stage.populateEpisode(plan, sampleGround, cur.adBillboardsConfig?.items);
      deps.syncAdBillboards(true);
      cur.onColorModeHud?.(null);
    }

    if (state.machine) {
      const stepped = stepColorMachine({ ...state.machine, paused: Boolean(cur.runSettings.paused) }, dt);
      state.machine = stepped.state;
      const station = plan.stations[Math.min(state.machine.stationIndex, plan.stations.length - 1)];

      for (const ev of stepped.events) {
        if (ev.type === 'spray_start') {
          cur.audioEngine.playPaintSpraySound(1.0);
          state.lastSprayAudioAt = clockElapsed;
        } else if (ev.type === 'showcase_enter' && station) {
          const vehLabel = getColorVehicleLabel(plan.vehicle, plan.lang);
          const colLabel = getPaintColorLabel(station.toColor, plan.lang);
          cur.audioEngine.playPaintColorVoice(
            {
              id: station.toColor.id,
              hex: station.toColor.hex,
              nameEn: station.toColor.labelEn,
              nameId: station.toColor.labelId,
            },
            {
              lang: plan.lang,
              phraseStyle: 'color_vehicle',
              assetId: plan.vehicle.assetId,
              fallbackPhrase: plan.lang === 'en' ? `${colLabel} ${vehLabel}!` : `${vehLabel} ${colLabel}!`,
            },
          );
          const gy = sampleGround(station.showcasePos.x, station.showcasePos.z);
          deps.triggerPartyEffects(new THREE.Vector3(station.showcasePos.x, gy + 3.0, station.showcasePos.z), true);
        } else if (ev.type === 'episode_done') {
          if (state.loopTriggeredSeq !== seq && cur.onColorModeLoopNext) {
            state.loopTriggeredSeq = seq;
            cur.onColorModeLoopNext();
          }
        }
      }

      const pose = computeColorStagePose(plan, state.machine);
      deps.stage.updatePose(plan, pose, clockElapsed, dt, sampleGround);
      const actorPos = deps.stage.getActorWorldPos();

      if (pose.spraying && !cur.runSettings.paused && clockElapsed - state.lastSprayAudioAt > 0.72) {
        state.lastSprayAudioAt = clockElapsed;
        cur.audioEngine.playPaintSpraySound(0.75);
      }

      if (pose.speedNorm > 0.06 && !cur.runSettings.paused) {
        hostCandidate = {
          assetId: plan.vehicle.assetId,
          soundClass: plan.vehicle.soundClass,
          speedAbs: pose.speedNorm * 15,
          maxSpeed: 18,
          isCharacter: false,
          distanceScale: 0.94,
          worldPos: { x: actorPos.x, y: actorPos.y, z: actorPos.z },
        };
        if (
          plan.vehicle.hasSiren &&
          (plan.vehicle.assetId === 'police_car' ||
            plan.vehicle.assetId === 'fire_truck' ||
            plan.vehicle.assetId === 'ambulance')
        ) {
          cur.audioEngine.tickMovingSiren(plan.vehicle.assetId, clockElapsed, false, 0.72);
        }
      }

      const isPortrait = cur.recordAspect === '9:16' || deps.camera.aspect < 0.85;
      const fwd = colorHeadingForward(pose.rotY);
      const rightX = -fwd.z;
      const rightZ = fwd.x;

      if (state.machine.phase === 'SHOWCASE') {
        // Hero 3/4 front showcase keeping freshly painted vehicle AND overhead Reklame billboard inside frame
        const sideOffset = isPortrait ? 6.4 : 9.2;
        const frontOffset = isPortrait ? 24.5 : 18.5;
        deps.camLookTarget.set(
          actorPos.x - fwd.x * 4.5,
          actorPos.y + (isPortrait ? 5.8 : 5.2),
          actorPos.z - fwd.z * 4.5,
        );
        deps.camPosTarget.set(
          actorPos.x + fwd.x * frontOffset + rightX * sideOffset,
          actorPos.y + (isPortrait ? 6.2 : 5.4),
          actorPos.z + fwd.z * frontOffset + rightZ * sideOffset,
        );
      } else {
        // Elevated heading-aligned chase kept below drifting clouds while framing vehicle, colorful tunnel & Reklame billboard
        const backDist = isPortrait ? 26.5 : 22.0;
        const lookAhead = isPortrait ? 12.5 : 14.0;
        deps.camLookTarget.set(
          actorPos.x + fwd.x * lookAhead,
          actorPos.y + (isPortrait ? 6.0 : 5.4),
          actorPos.z + fwd.z * lookAhead,
        );
        deps.camPosTarget.set(
          actorPos.x - fwd.x * backDist,
          actorPos.y + (isPortrait ? 7.0 : 6.0),
          actorPos.z - fwd.z * backDist,
        );
      }

      if (snapCamera) {
        deps.camera.position.copy(deps.camPosTarget);
        deps.controls.target.copy(deps.camLookTarget);
      } else {
        const rate = state.machine.phase === 'SHOWCASE' ? 2.4 : 2.1;
        deps.camera.position.lerp(deps.camPosTarget, 1 - Math.exp(-rate * dt));
        deps.controls.target.lerp(deps.camLookTarget, 1 - Math.exp(-2.8 * dt));
      }
      deps.camera.lookAt(deps.controls.target);

      if (clockElapsed - state.lastHudPushAt >= 0.1 || stepped.events.length > 0) {
        state.lastHudPushAt = clockElapsed;
        cur.onColorModeHud?.({
          active: true,
          phase: state.machine.phase,
          lang: plan.lang,
          stationIndex: state.machine.stationIndex,
          stationCount: plan.stations.length,
          colorId: pose.activeColor.id,
          colorLabel: getPaintColorLabel(pose.activeColor, plan.lang),
          colorHex: pose.activeColor.hex,
          colorGlowHex: pose.activeColor.glowHex,
          targetColorLabel: station ? getPaintColorLabel(station.toColor, plan.lang) : undefined,
          targetColorHex: station?.toColor.hex,
          targetColorGlowHex: station?.toColor.glowHex,
          vehicleLabel: getColorVehicleLabel(plan.vehicle, plan.lang),
          vehicleEmoji: plan.vehicle.emoji,
          paintBlend: pose.paintBlend,
          progress: getColorEpisodeProgress(state.machine),
          spraying: pose.spraying,
          showcase: pose.showcase,
        });
      }
    }
  } else if (state.boundSeq !== -1) {
    state.boundSeq = -1;
    state.loopTriggeredSeq = -1;
    state.machine = null;
    deps.stage.root.visible = false;
    deps.stage.dispose();
    cur.onColorModeHud?.(null);
    deps.syncAdBillboards(true);
  }

  return hostCandidate;
}
