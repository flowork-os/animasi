import * as THREE from 'three';
import {
  buildEscapeRunHudSnapshot,
  buildEscapeRunPlan,
  createEscapeRunState,
  stepEscapeRun,
} from '../../sim/escapeRun/index.ts';
import {
  buildSimpleAudioCue,
  resolveCountAudioUrl,
  type AudioCueEvent,
  type VideoGenConfig,
  type VideoGenPlan,
} from '../../sim/videoGen/index.ts';
import { loadAdBillboardsConfig } from '../adMediaStore.ts';
import { resolveHeroEngineUrl } from '../crashRaceAudio.ts';
import { createEscapeRunStage } from '../escapeRun3d.ts';
import { computeSafeEscapeTrackBaseY } from '../escapeRunTrackBuilder.ts';
import { drawStudioOverlaysOnCanvas } from '../recordOverlays.ts';
import { createOverlayCanvas } from './actorHelper.ts';
import { resolveNextRandomMapPreset, resolveOfflineMapPreset } from './pathMath.ts';
import type { OfflineModeDriver } from './tourDriver.ts';
import { createOfflineWorld } from './worldScene.ts';

export function createEscapeRunOfflineDriver(config: VideoGenConfig, plan: VideoGenPlan): OfflineModeDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2026);
  let currentMapId = resolveOfflineMapPreset(config.mapId, seed);
  let world = createOfflineWorld(currentMapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';
  const { canvas: composite, ctx } = createOverlayCanvas(plan.width, plan.height);
  const adCfg = loadAdBillboardsConfig();
  const adItems = adCfg.items ?? [];

  const stage = createEscapeRunStage();
  world.scene.add(stage.root);

  let minWaterY = world.waterMesh.visible ? world.waterMesh.position.y : -999;
  let runPlan = buildEscapeRunPlan({
    seed,
    mapId: currentMapId,
    heroAssetId: config.actorId || 'random',
    chaserKind: 'random',
    lang: config.lang,
    durationSec: Math.min(90, plan.durationSec),
  });
  let baseY = computeSafeEscapeTrackBaseY(world.terrain, runPlan, minWaterY);
  stage.populate(runPlan, baseY, world.terrain, adItems);
  let runState = createEscapeRunState(runPlan);
  let finaleHold = 0;
  let round = 1;
  let cueSeq = 0;
  let lastEngineCueAt = -10;
  const audioCues: AudioCueEvent[] = [];

  const smoothFocus = new THREE.Vector3(0, baseY + 1.5, 0);
  const smoothLook = new THREE.Vector3(0, baseY + 2.5, -10);
  const desiredCam = new THREE.Vector3(isPortrait ? 7.8 : 13.5, baseY + 9, 18);
  world.camera.position.copy(desiredCam);
  world.camera.lookAt(smoothLook);

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const stepped = stepEscapeRun(runState, runPlan, dt);
    runState = stepped.state;
    const clockSec = frameIndex * dt;

    if ((runState.phase === 'running' || runState.phase === 'slowmo') && clockSec - lastEngineCueAt >= 2.2) {
      lastEngineCueAt = clockSec;
      const engCue = buildSimpleAudioCue(resolveHeroEngineUrl(runPlan.racers[0]?.assetId ?? 'supercar_svj'), clockSec, cueSeq++, 'sfx');
      engCue.volume = 0.28;
      audioCues.push(engCue);
    }

    for (const ev of stepped.events) {
      if (ev.type === 'countdown_tick') {
        audioCues.push(buildSimpleAudioCue(resolveCountAudioUrl(ev.value, config.lang), clockSec, cueSeq++, 'voice'));
      } else if (ev.type === 'escape_start') {
        audioCues.push(buildSimpleAudioCue('/weapons/tank_cannon/fire.mp3', clockSec, cueSeq++, 'sfx'));
        const startEng = buildSimpleAudioCue(resolveHeroEngineUrl(runPlan.racers[0]?.assetId ?? 'supercar_svj'), clockSec + 0.05, cueSeq++, 'sfx');
        startEng.volume = 0.34;
        audioCues.push(startEng);
        lastEngineCueAt = clockSec;
      } else if (ev.type === 'barrel_hit') {
        audioCues.push(buildSimpleAudioCue('/weapons/tank_cannon/impact.mp3', clockSec, cueSeq++, 'sfx'));
      } else if (ev.type === 'racer_crushed') {
        audioCues.push(buildSimpleAudioCue('/weapons/tank_cannon/explosion.mp3', clockSec, cueSeq++, 'sfx'));
      } else if (ev.type === 'escape_finish') {
        audioCues.push(buildSimpleAudioCue('/sfx/aksi/sorak/cheer_01.wav', clockSec, cueSeq++, 'sfx'));
      }
    }

    if (runState.phase === 'finale') {
      finaleHold += dt;
      if (finaleHold > 4.5) {
        finaleHold = 0;
        round += 1;
        const loopSeed = seed + round * 137;
        const nextMapId = resolveNextRandomMapPreset(currentMapId, loopSeed);
        world.scene.remove(stage.root);
        world.dispose();
        currentMapId = nextMapId;
        world = createOfflineWorld(currentMapId, plan.width, plan.height);
        world.scene.add(stage.root);
        minWaterY = world.waterMesh.visible ? world.waterMesh.position.y : -999;

        runPlan = buildEscapeRunPlan({
          seed: loopSeed,
          mapId: currentMapId,
          heroAssetId: config.actorId || 'random',
          chaserKind: 'random',
          lang: config.lang,
          durationSec: Math.min(90, plan.durationSec),
        });
        baseY = computeSafeEscapeTrackBaseY(world.terrain, runPlan, minWaterY);
        stage.populate(runPlan, baseY, world.terrain, adItems);
        runState = createEscapeRunState(runPlan, round);
        smoothFocus.set(0, baseY + 1.5, 0);
        desiredCam.set(isPortrait ? 7.8 : 13.5, baseY + 9, 18);
        world.camera.position.copy(desiredCam);
      }
    }

    const focus = stage.applyState(runState, stepped.events, dt);
    const fk = 1 - Math.exp(-6.5 * dt);
    smoothFocus.x += (focus.x - smoothFocus.x) * fk;
    smoothFocus.y += (focus.y - smoothFocus.y) * fk;
    smoothFocus.z += (focus.z - smoothFocus.z) * fk;

    const isSlowMo = runState.timeScale < 0.85;
    const shake = runState.cameraShake * 0.45;
    desiredCam.set(
      smoothFocus.x + (isSlowMo ? 11.4 : (isPortrait ? 7.4 : 12.6)) + Math.sin(clockSec * 48) * shake,
      smoothFocus.y + (isSlowMo ? 6.0 : (isPortrait ? 9.4 : 7.6)) + Math.cos(clockSec * 41) * shake,
      smoothFocus.z + (isSlowMo ? 14.0 : (isPortrait ? 19.5 : 18.8)),
    );
    world.camera.position.lerp(desiredCam, 1 - Math.exp(-6.5 * dt));
    smoothLook.set(smoothFocus.x * 0.72, smoothFocus.y + 1.4, smoothFocus.z * 0.8 + runState.chaser.z * 0.2 + 0.8);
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
      escapeRunHud: buildEscapeRunHudSnapshot(runPlan, runState),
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
