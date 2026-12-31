import * as THREE from 'three';
import {
  buildRescueTeamHudSnapshot,
  buildRescueTeamPlan,
  createRescueTeamState,
  stepRescueTeamState,
} from '../../sim/rescueTeam/index.ts';
import {
  buildSimpleAudioCue,
  resolveCountAudioUrl,
  type AudioCueEvent,
  type VideoGenConfig,
  type VideoGenPlan,
} from '../../sim/videoGen/index.ts';
import { loadAdBillboardsConfig } from '../adMediaStore.ts';
import { drawStudioOverlaysOnCanvas } from '../recordOverlays.ts';
import { createRescueTeamStage, makeRescueGroundSampler } from '../rescueTeam3d.ts';
import { createOverlayCanvas } from './actorHelper.ts';
import { resolveNextRandomMapPreset, resolveOfflineMapPreset } from './pathMath.ts';
import type { OfflineModeDriver } from './tourDriver.ts';
import { createOfflineWorld } from './worldScene.ts';

export function createRescueTeamOfflineDriver(config: VideoGenConfig, plan: VideoGenPlan): OfflineModeDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2028);
  let currentMapId = resolveOfflineMapPreset(config.mapId, seed);
  let world = createOfflineWorld(currentMapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';
  const { canvas: composite, ctx } = createOverlayCanvas(plan.width, plan.height);
  const adItems = loadAdBillboardsConfig().items ?? [];

  const stage = createRescueTeamStage();
  world.scene.add(stage.root);

  let minWaterY = world.waterMesh.visible ? world.waterMesh.position.y : -999;
  let rtPlan = buildRescueTeamPlan({ seed, mapId: currentMapId, lang: config.lang });
  let sampleY = makeRescueGroundSampler(world.terrain, minWaterY);
  stage.populate(rtPlan, sampleY, adItems);
  let rtState = createRescueTeamState(rtPlan);
  let doneHold = 0;
  let round = 1;
  let cueSeq = 0;
  const audioCues: AudioCueEvent[] = [];

  const roadY0 = stage.getRoadY();
  const smoothLook = new THREE.Vector3(0, roadY0 + 2.8, rtPlan.accidentZ - 4);
  const desiredCam = new THREE.Vector3(isPortrait ? 0 : 1.5, roadY0 + (isPortrait ? 6.4 : 5.4), rtPlan.startZ - (isPortrait ? 19.5 : 16.0));
  world.camera.position.copy(desiredCam);
  world.camera.lookAt(smoothLook);

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const stepped = stepRescueTeamState(rtState, rtPlan, dt);
    rtState = stepped.state;
    const clockSec = frameIndex * dt;

    for (const ev of stepped.events) {
      if (ev.type === 'countdown_tick') audioCues.push(buildSimpleAudioCue(resolveCountAudioUrl(ev.value, config.lang), clockSec, cueSeq++, 'voice'));
      else if (ev.type === 'alarm_dispatch') audioCues.push(buildSimpleAudioCue('/entities/fire_truck/siren.mp3', clockSec, cueSeq++, 'sfx'));
      else if (ev.type === 'fire_extinguished' || ev.type === 'wash_complete' || ev.type === 'finale_start') {
        audioCues.push(buildSimpleAudioCue('/sfx/aksi/sorak/cheer_01.wav', clockSec, cueSeq++, 'sfx'));
      }
    }

    if (rtState.phase === 'done') {
      doneHold += dt;
      if (doneHold > 1.0) {
        doneHold = 0;
        round += 1;
        const loopSeed = seed + round * 317;
        currentMapId = resolveNextRandomMapPreset(currentMapId, loopSeed);
        world.scene.remove(stage.root);
        world.dispose();
        world = createOfflineWorld(currentMapId, plan.width, plan.height);
        world.scene.add(stage.root);
        minWaterY = world.waterMesh.visible ? world.waterMesh.position.y : -999;

        rtPlan = buildRescueTeamPlan({ seed: loopSeed, mapId: currentMapId, lang: config.lang });
        sampleY = makeRescueGroundSampler(world.terrain, minWaterY);
        stage.populate(rtPlan, sampleY, adItems);
        rtState = createRescueTeamState(rtPlan);
        const ly = stage.getRoadY();
        smoothLook.set(0, ly + 2.8, rtPlan.accidentZ - 4);
        desiredCam.set(isPortrait ? 0 : 1.5, ly + (isPortrait ? 6.4 : 5.4), rtPlan.startZ - (isPortrait ? 19.5 : 16.0));
        world.camera.position.copy(desiredCam);
      }
    }

    const focus = stage.applyState(rtState, stepped.events, dt);
    const roadY = stage.getRoadY();
    if (rtState.phase === 'intro_guess' || rtState.phase === 'countdown') {
      desiredCam.set(isPortrait ? 0 : 1.5, roadY + (isPortrait ? 6.4 : 5.4), rtPlan.startZ - (isPortrait ? 19.5 : 16.0));
    } else if (rtState.phase === 'act2_rescue') {
      desiredCam.set(Math.sin(clockSec * 0.35) * (isPortrait ? 7.5 : 11.0), roadY + (isPortrait ? 6.8 : 5.6), rtPlan.accidentZ - (isPortrait ? 17.5 : 14.5));
    } else if (rtState.phase === 'finale' || rtState.phase === 'done') {
      desiredCam.set(Math.sin(clockSec * 0.55) * 14, roadY + (isPortrait ? 7.0 : 6.0), rtPlan.washZ - Math.cos(clockSec * 0.55) * 16);
    } else {
      const leadZ = rtState.phase === 'act3_wash'
        ? rtState.victimZ - (isPortrait ? 16.5 : 14.0)
        : (rtState.unitStates[rtPlan.fastestIndex]?.z ?? rtPlan.startZ) - (isPortrait ? 15.5 : 13.0);
      desiredCam.set(isPortrait ? 3.5 : 5.5, roadY + (isPortrait ? 5.6 : 4.8), Math.max(rtPlan.startZ - 14, leadZ));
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
      rescueTeamHud: buildRescueTeamHudSnapshot(rtPlan, rtState),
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
