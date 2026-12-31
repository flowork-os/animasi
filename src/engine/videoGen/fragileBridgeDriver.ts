import * as THREE from 'three';
import {
  buildFragileBridgeHudSnapshot,
  buildFragileBridgePlan,
  createFragileBridgeState,
  stepFragileBridgeState,
} from '../../sim/fragileBridge/index.ts';
import {
  buildSimpleAudioCue,
  resolveCountAudioUrl,
  type AudioCueEvent,
  type VideoGenConfig,
  type VideoGenPlan,
} from '../../sim/videoGen/index.ts';
import { loadAdBillboardsConfig } from '../adMediaStore.ts';
import { resolveHeroEngineUrl } from '../crashRaceAudio.ts';
import { createFragileBridgeStage, makeBridgeGroundSampler } from '../fragileBridge3d.ts';
import { drawStudioOverlaysOnCanvas } from '../recordOverlays.ts';
import { createOverlayCanvas } from './actorHelper.ts';
import { resolveNextRandomMapPreset, resolveOfflineMapPreset } from './pathMath.ts';
import type { OfflineModeDriver } from './tourDriver.ts';
import { createOfflineWorld } from './worldScene.ts';

export function createFragileBridgeOfflineDriver(config: VideoGenConfig, plan: VideoGenPlan): OfflineModeDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2026);
  let currentMapId = resolveOfflineMapPreset(config.mapId, seed);
  let world = createOfflineWorld(currentMapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';
  const { canvas: composite, ctx } = createOverlayCanvas(plan.width, plan.height);
  const adItems = loadAdBillboardsConfig().items ?? [];

  const stage = createFragileBridgeStage();
  world.scene.add(stage.root);

  let minWaterY = world.waterMesh.visible ? world.waterMesh.position.y : -999;
  let fbPlan = buildFragileBridgePlan({ seed, mapId: currentMapId, lang: config.lang, surfaceKind: 'random' });
  let sampleY = makeBridgeGroundSampler(world.terrain, minWaterY);
  stage.populate(fbPlan, sampleY, adItems);
  let fbState = createFragileBridgeState(fbPlan);
  let doneHold = 0;
  let round = 1;
  let cueSeq = 0;
  let lastEngineCueAt = -10;
  const audioCues: AudioCueEvent[] = [];

  const deckY0 = stage.getDeckY();
  const smoothLook = new THREE.Vector3(0, deckY0 + 2.9, fbPlan.bridgeStartZ + 4);
  const desiredCam = new THREE.Vector3(isPortrait ? 0 : 2.0, deckY0 + (isPortrait ? 5.8 : 4.8), fbPlan.startZ - (isPortrait ? 16.2 : 13.8));
  world.camera.position.copy(desiredCam);
  world.camera.lookAt(smoothLook);

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const stepped = stepFragileBridgeState(fbState, fbPlan, dt);
    fbState = stepped.state;
    const clockSec = frameIndex * dt;

    if ((fbState.phase === 'approach' || fbState.phase === 'crossing' || fbState.phase === 'wash_finish') && clockSec - lastEngineCueAt >= 1.9) {
      lastEngineCueAt = clockSec;
      const c = fbPlan.contenders[fbState.activeIndex] ?? fbPlan.contenders[0];
      const eng = buildSimpleAudioCue(resolveHeroEngineUrl(c.assetId), clockSec, cueSeq++, 'sfx');
      eng.volume = 0.25;
      audioCues.push(eng);
    }

    for (const ev of stepped.events) {
      if (ev.type === 'countdown_tick') audioCues.push(buildSimpleAudioCue(resolveCountAudioUrl(ev.value, config.lang), clockSec, cueSeq++, 'voice'));
      else if (ev.type === 'plank_break') audioCues.push(buildSimpleAudioCue('/weapons/tank_cannon/impact.mp3', clockSec, cueSeq++, 'sfx'));
      else if (ev.type === 'wash_enter' || ev.type === 'finale_start') audioCues.push(buildSimpleAudioCue('/sfx/aksi/sorak/cheer_01.wav', clockSec, cueSeq++, 'sfx'));
    }

    if (fbState.phase === 'done') {
      doneHold += dt;
      if (doneHold > 1.0) {
        doneHold = 0;
        round += 1;
        const loopSeed = seed + round * 313;
        currentMapId = resolveNextRandomMapPreset(currentMapId, loopSeed);
        world.scene.remove(stage.root);
        world.dispose();
        world = createOfflineWorld(currentMapId, plan.width, plan.height);
        world.scene.add(stage.root);
        minWaterY = world.waterMesh.visible ? world.waterMesh.position.y : -999;

        fbPlan = buildFragileBridgePlan({ seed: loopSeed, mapId: currentMapId, lang: config.lang, surfaceKind: 'random' });
        sampleY = makeBridgeGroundSampler(world.terrain, minWaterY);
        stage.populate(fbPlan, sampleY, adItems);
        fbState = createFragileBridgeState(fbPlan);
        const ly = stage.getDeckY();
        smoothLook.set(0, ly + 2.9, fbPlan.bridgeStartZ + 4);
        desiredCam.set(isPortrait ? 0 : 2.0, ly + (isPortrait ? 5.8 : 4.8), fbPlan.startZ - (isPortrait ? 16.2 : 13.8));
        world.camera.position.copy(desiredCam);
      }
    }

    const focus = stage.applyState(fbState, stepped.events, dt);
    const deckY = stage.getDeckY();
    if (fbState.phase === 'intro_guess' || fbState.phase === 'countdown') {
      desiredCam.set(isPortrait ? 0 : 2.0, deckY + (isPortrait ? 5.8 : 4.8), fbPlan.startZ - (isPortrait ? 16.2 : 13.8));
    } else if (fbState.phase === 'finale' || fbState.phase === 'done') {
      desiredCam.set(Math.sin(clockSec * 0.55) * 14, deckY + (isPortrait ? 7.0 : 6.0), fbPlan.washZ - Math.cos(clockSec * 0.55) * 16);
    } else {
      const back = isPortrait ? 13.5 : 11.5;
      const side = fbState.phase === 'splash_slowmo' ? (isPortrait ? 7.2 : 9.0) : (isPortrait ? 4.4 : 6.0);
      desiredCam.set(side, deckY + (isPortrait ? 5.2 : 4.2), Math.max(fbPlan.startZ - 11, fbState.vehicleZ - back));
    }
    world.camera.position.lerp(desiredCam, 1 - Math.exp(-4.0 * dt));
    smoothLook.lerp(focus, 1 - Math.exp(-5.0 * dt));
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
      fragileBridgeHud: buildFragileBridgeHudSnapshot(fbPlan, fbState),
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
