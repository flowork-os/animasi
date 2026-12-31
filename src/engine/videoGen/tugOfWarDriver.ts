import * as THREE from 'three';
import {
  buildTugHudSnapshot,
  buildTugPlan,
  createTugState,
  stepTugState,
} from '../../sim/tugOfWar/index.ts';
import {
  buildSimpleAudioCue,
  resolveCountAudioUrl,
  type AudioCueEvent,
  type VideoGenConfig,
  type VideoGenPlan,
} from '../../sim/videoGen/index.ts';
import { loadAdBillboardsConfig } from '../adMediaStore.ts';
import { resolveHeroEngineUrl } from '../crashRaceAudio.ts';
import { createTugOfWarStage } from '../tugOfWar3d.ts';
import { computeSafeTugArenaBaseY } from '../tugArenaBuilder.ts';
import { drawStudioOverlaysOnCanvas } from '../recordOverlays.ts';
import { createOverlayCanvas } from './actorHelper.ts';
import { resolveOfflineMapPreset } from './pathMath.ts';
import type { OfflineModeDriver } from './tourDriver.ts';
import { createOfflineWorld } from './worldScene.ts';

export function createTugOfWarOfflineDriver(config: VideoGenConfig, plan: VideoGenPlan): OfflineModeDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2026);
  const mapId = resolveOfflineMapPreset(config.mapId, seed);
  const world = createOfflineWorld(mapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';
  const { canvas: composite, ctx } = createOverlayCanvas(plan.width, plan.height);
  const adCfg = loadAdBillboardsConfig();
  const adItems = adCfg.enabled ? adCfg.items : [];

  const stage = createTugOfWarStage();
  world.scene.add(stage.root);

  const minWaterY = world.waterMesh.visible ? world.waterMesh.position.y : -999;
  let tugPlan = buildTugPlan({
    seed,
    mapId,
    lang: config.lang,
    format: plan.durationSec >= 35 ? 'tournament' : 'duel',
    clashStyle: seed % 2 === 0 ? 'tug' : 'push',
    heroAssetId: config.actorId || 'random',
  });
  let baseY = computeSafeTugArenaBaseY(world.terrain, tugPlan, minWaterY);
  stage.populate(tugPlan, baseY, adItems);
  let tugState = createTugState(tugPlan);
  let champHold = 0;
  let round = 1;
  let cueSeq = 0;
  let lastEngineCueAt = -10;
  const audioCues: AudioCueEvent[] = [];

  const smoothLook = new THREE.Vector3(0, baseY + 2.0, 0);
  const desiredCam = new THREE.Vector3(isPortrait ? -24.5 : -22.0, baseY + 9.0, 2);
  world.camera.position.copy(desiredCam);
  world.camera.lookAt(smoothLook);

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const stepped = stepTugState(tugState, tugPlan, dt);
    tugState = stepped.state;
    const clockSec = frameIndex * dt;

    if ((tugState.phase === 'clashing' || tugState.phase === 'ko_slowmo') && clockSec - lastEngineCueAt >= 2.2) {
      lastEngineCueAt = clockSec;
      const engCue = buildSimpleAudioCue(
        resolveHeroEngineUrl(tugPlan.contenders[tugState.left.contenderIdx]?.assetId ?? 'monster_truck'),
        clockSec,
        cueSeq++,
        'sfx',
      );
      engCue.volume = 0.28;
      audioCues.push(engCue);
    }

    for (const ev of stepped.events) {
      if (ev.type === 'countdown_tick') {
        audioCues.push(buildSimpleAudioCue(resolveCountAudioUrl(ev.value, config.lang), clockSec, cueSeq++, 'voice'));
      } else if (ev.type === 'match_start') {
        audioCues.push(buildSimpleAudioCue('/weapons/tank_cannon/fire.mp3', clockSec, cueSeq++, 'sfx'));
      } else if (ev.type === 'match_ko') {
        audioCues.push(buildSimpleAudioCue('/weapons/tank_cannon/explosion.mp3', clockSec, cueSeq++, 'sfx'));
      } else if (ev.type === 'champion_crowned') {
        audioCues.push(buildSimpleAudioCue('/sfx/aksi/sorak/cheer_01.wav', clockSec, cueSeq++, 'sfx'));
      }
    }

    if (tugState.phase === 'champion') {
      champHold += dt;
      if (champHold > 4.0) {
        champHold = 0;
        round += 1;
        const loopSeed = seed + round * 193;
        tugPlan = buildTugPlan({
          seed: loopSeed,
          mapId: resolveOfflineMapPreset('random', loopSeed),
          lang: config.lang,
          format: plan.durationSec >= 35 ? 'tournament' : 'duel',
          clashStyle: loopSeed % 2 === 0 ? 'tug' : 'push',
          heroAssetId: config.actorId || 'random',
        });
        baseY = computeSafeTugArenaBaseY(world.terrain, tugPlan, minWaterY);
        stage.populate(tugPlan, baseY, adItems);
        tugState = createTugState(tugPlan, round);
      }
    }

    const focus = stage.applyState(tugState, stepped.events, dt);
    const isSlowMo = tugState.timeScale < 0.85;
    const shake = tugState.cameraShake * 0.4;
    desiredCam.set(
      -(isSlowMo ? 18.0 : (isPortrait ? 24.5 : 22.0)) + Math.sin(clockSec * 44) * shake,
      focus.y + (isSlowMo ? 6.0 : (isPortrait ? 9.8 : 7.4)) + Math.cos(clockSec * 39) * shake,
      focus.z + Math.sin(clockSec * 0.35) * 3.8,
    );
    world.camera.position.lerp(desiredCam, 1 - Math.exp(-5.8 * dt));
    smoothLook.lerp(new THREE.Vector3(0, focus.y + 0.6, focus.z), 1 - Math.exp(-6.5 * dt));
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
      tugOfWarHud: buildTugHudSnapshot(tugPlan, tugState),
    });
  };

  return {
    canvas: composite,
    audioCues,
    mapId,
    renderFrame,
    dispose: () => {
      stage.dispose();
      world.dispose();
    },
  };
}
