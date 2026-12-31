import * as THREE from 'three';
import {
  buildSqueezeGateHudSnapshot,
  buildSqueezeGatePlan,
  createSqueezeGateState,
  stepSqueezeGateState,
} from '../../sim/squeezeGate/index.ts';
import {
  buildSimpleAudioCue,
  resolveCountAudioUrl,
  type AudioCueEvent,
  type VideoGenConfig,
  type VideoGenPlan,
} from '../../sim/videoGen/index.ts';
import { loadAdBillboardsConfig } from '../adMediaStore.ts';
import { resolveHeroEngineUrl } from '../crashRaceAudio.ts';
import { drawStudioOverlaysOnCanvas } from '../recordOverlays.ts';
import { createSqueezeGateStage, makeSqueezeGroundSampler } from '../squeezeGate3d.ts';
import { createOverlayCanvas } from './actorHelper.ts';
import { resolveNextRandomMapPreset, resolveOfflineMapPreset } from './pathMath.ts';
import type { OfflineModeDriver } from './tourDriver.ts';
import { createOfflineWorld } from './worldScene.ts';

export function createSqueezeGateOfflineDriver(config: VideoGenConfig, plan: VideoGenPlan): OfflineModeDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2026);
  let currentMapId = resolveOfflineMapPreset(config.mapId, seed);
  let world = createOfflineWorld(currentMapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';
  const { canvas: composite, ctx } = createOverlayCanvas(plan.width, plan.height);
  const adItems = loadAdBillboardsConfig().items ?? [];

  const stage = createSqueezeGateStage();
  world.scene.add(stage.root);

  let minWaterY = world.waterMesh.visible ? world.waterMesh.position.y : -999;
  let sgPlan = buildSqueezeGatePlan({
    seed,
    mapId: currentMapId,
    lang: config.lang,
    style: 'random',
    vehicleCount: 6,
  });
  let sampleY = makeSqueezeGroundSampler(world.terrain, minWaterY);
  stage.populate(sgPlan, sampleY, adItems);
  let sgState = createSqueezeGateState(sgPlan);
  let doneHold = 0;
  let round = 1;
  let cueSeq = 0;
  let lastEngineCueAt = -10;
  const audioCues: AudioCueEvent[] = [];

  const initStartY = sampleY(0, sgPlan.startZ);
  const smoothLook = new THREE.Vector3(0, sampleY(0, sgPlan.gateZ - 4) + 4.4, sgPlan.gateZ - 4);
  const desiredCam = new THREE.Vector3(isPortrait ? 2.6 : 3.8, initStartY + (isPortrait ? 3.8 : 3.4), sgPlan.startZ - (isPortrait ? 9.5 : 8.8));
  world.camera.position.copy(desiredCam);
  world.camera.lookAt(smoothLook);

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const stepped = stepSqueezeGateState(sgState, sgPlan, dt);
    sgState = stepped.state;
    const clockSec = frameIndex * dt;

    if ((sgState.phase === 'approach' || sgState.phase === 'pass') && clockSec - lastEngineCueAt >= 1.9) {
      lastEngineCueAt = clockSec;
      const c = sgPlan.contenders[sgState.activeIndex] ?? sgPlan.contenders[0];
      const eng = buildSimpleAudioCue(resolveHeroEngineUrl(c.assetId), clockSec, cueSeq++, 'sfx');
      eng.volume = 0.25;
      audioCues.push(eng);
    }

    for (const ev of stepped.events) {
      if (ev.type === 'countdown_tick') {
        audioCues.push(buildSimpleAudioCue(resolveCountAudioUrl(ev.value, config.lang), clockSec, cueSeq++, 'voice'));
      } else if (ev.type === 'gate_pass') {
        audioCues.push(buildSimpleAudioCue('/sfx/aksi/sorak/cheer_01.wav', clockSec, cueSeq++, 'sfx'));
      } else if (ev.type === 'gate_bonk') {
        audioCues.push(buildSimpleAudioCue('/weapons/tank_cannon/impact.mp3', clockSec, cueSeq++, 'sfx'));
      } else if (ev.type === 'finale_start') {
        audioCues.push(buildSimpleAudioCue('/sfx/aksi/sorak/cheer_01.wav', clockSec, cueSeq++, 'sfx'));
      }
    }

    if (sgState.phase === 'done') {
      doneHold += dt;
      if (doneHold > 1.0) {
        doneHold = 0;
        round += 1;
        const loopSeed = seed + round * 313;
        const nextMapId = resolveNextRandomMapPreset(currentMapId, loopSeed);
        world.scene.remove(stage.root);
        world.dispose();
        currentMapId = nextMapId;
        world = createOfflineWorld(currentMapId, plan.width, plan.height);
        world.scene.add(stage.root);
        minWaterY = world.waterMesh.visible ? world.waterMesh.position.y : -999;

        sgPlan = buildSqueezeGatePlan({
          seed: loopSeed,
          mapId: currentMapId,
          lang: config.lang,
          style: 'random',
          vehicleCount: 6,
        });
        sampleY = makeSqueezeGroundSampler(world.terrain, minWaterY);
        stage.populate(sgPlan, sampleY, adItems);
        sgState = createSqueezeGateState(sgPlan, round);
        const loopStartY = sampleY(0, sgPlan.startZ);
        smoothLook.set(0, sampleY(0, sgPlan.gateZ - 4) + 4.4, sgPlan.gateZ - 4);
        desiredCam.set(isPortrait ? 2.6 : 3.8, loopStartY + (isPortrait ? 3.8 : 3.4), sgPlan.startZ - (isPortrait ? 9.5 : 8.8));
        world.camera.position.copy(desiredCam);
      }
    }

    const focus = stage.applyState(sgState, stepped.events, dt);
    if (sgState.phase === 'intro_guess' || sgState.phase === 'countdown') {
      const carGroundY = sampleY(0, sgPlan.startZ);
      desiredCam.set(isPortrait ? 2.6 : 3.8, carGroundY + (isPortrait ? 3.8 : 3.4), sgPlan.startZ - (isPortrait ? 9.5 : 8.8));
    } else if (sgState.phase === 'finale' || sgState.phase === 'done') {
      desiredCam.set(Math.sin(clockSec * 0.55) * 16, focus.y + (isPortrait ? 7.8 : 6.6), sgPlan.gateZ - Math.cos(clockSec * 0.55) * 18);
    } else {
      const back = isPortrait ? 13.5 : 11.2;
      const side = sgState.phase === 'bonk_slowmo' ? (isPortrait ? 6.8 : 8.2) : (isPortrait ? 4.0 : 5.4);
      desiredCam.set(focus.x + side, focus.y + (isPortrait ? 4.4 : 3.6), Math.max(sgPlan.startZ - 11, sgState.vehicleZ - back));
    }
    world.camera.position.lerp(desiredCam, 1 - Math.exp(-4.0 * dt));
    const lookTargetY = sgState.phase === 'intro_guess' || sgState.phase === 'countdown' ? focus.y : focus.y + 0.5;
    smoothLook.lerp(new THREE.Vector3(focus.x, lookTargetY, focus.z), 1 - Math.exp(-5.0 * dt));
    world.camera.lookAt(smoothLook);

    world.renderer.render(world.scene, world.camera);
    ctx.drawImage(world.renderer.domElement, 0, 0, plan.width, plan.height);
    drawStudioOverlaysOnCanvas(ctx, plan.width, plan.height, {
      isPortrait,
      spellingActive: false,
      spellingHud: null,
      birthdayActive: false,
      birthdayBannerText: '',
      birthdayFinale: null,
      driverCtaMsg: null,
      rescueSubtitle: null,
      eduPopup: null,
      quizBanner: null,
      squeezeGateHud: buildSqueezeGateHudSnapshot(sgPlan, sgState),
    });
  };

  return {
    canvas: composite,
    audioCues,
    mapId: currentMapId,
    renderFrame,
    dispose: () => {
      stage.dispose();
      world.dispose();
    },
  };
}
