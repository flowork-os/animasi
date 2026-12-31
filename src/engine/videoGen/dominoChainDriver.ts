import * as THREE from 'three';
import {
  buildDominoHudSnapshot,
  buildDominoPlan,
  createDominoState,
  stepDominoState,
} from '../../sim/dominoChain/index.ts';
import {
  buildSimpleAudioCue,
  resolveCountAudioUrl,
  type AudioCueEvent,
  type VideoGenConfig,
  type VideoGenPlan,
} from '../../sim/videoGen/index.ts';
import { resolveHeroEngineUrl } from '../crashRaceAudio.ts';
import { computeSafeDominoBaseY, createDominoChainStage } from '../dominoChain3d.ts';
import { drawStudioOverlaysOnCanvas } from '../recordOverlays.ts';
import { createOverlayCanvas } from './actorHelper.ts';
import { resolveOfflineMapPreset } from './pathMath.ts';
import type { OfflineModeDriver } from './tourDriver.ts';
import { createOfflineWorld } from './worldScene.ts';

export function createDominoChainOfflineDriver(config: VideoGenConfig, plan: VideoGenPlan): OfflineModeDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2026);
  const mapId = resolveOfflineMapPreset(config.mapId, seed);
  const world = createOfflineWorld(mapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';
  const { canvas: composite, ctx } = createOverlayCanvas(plan.width, plan.height);

  const stage = createDominoChainStage();
  world.scene.add(stage.root);

  const minWaterY = world.waterMesh.visible ? world.waterMesh.position.y : -999;
  let domPlan = buildDominoPlan({
    seed,
    mapId,
    lang: config.lang,
    pattern: 'random',
    heroAssetId: config.actorId || 'random',
    dominoCount: 64,
  });
  let baseY = computeSafeDominoBaseY(world.terrain, domPlan, [], minWaterY);
  stage.populate(domPlan, baseY);
  let domState = createDominoState(domPlan);
  let doneHold = 0;
  let round = 1;
  let cueSeq = 0;
  let lastEngineCueAt = -10;
  const audioCues: AudioCueEvent[] = [];

  const smoothLook = new THREE.Vector3(domState.heroX, baseY + 1.8, domState.heroZ);
  const desiredCam = new THREE.Vector3(domState.heroX - 14, baseY + 10, domState.heroZ + 12);
  world.camera.position.copy(desiredCam);
  world.camera.lookAt(smoothLook);

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const stepped = stepDominoState(domState, domPlan, dt);
    domState = stepped.state;
    const clockSec = frameIndex * dt;

    if (domState.phase === 'launch' && clockSec - lastEngineCueAt >= 2.0) {
      lastEngineCueAt = clockSec;
      const eng = buildSimpleAudioCue(resolveHeroEngineUrl(domPlan.heroAssetId), clockSec, cueSeq++, 'sfx');
      eng.volume = 0.28;
      audioCues.push(eng);
    }

    for (const ev of stepped.events) {
      if (ev.type === 'countdown_tick') {
        audioCues.push(buildSimpleAudioCue(resolveCountAudioUrl(ev.value, config.lang), clockSec, cueSeq++, 'voice'));
      } else if (ev.type === 'hero_launch') {
        audioCues.push(buildSimpleAudioCue('/weapons/tank_cannon/fire.mp3', clockSec, cueSeq++, 'sfx'));
      } else if (ev.type === 'finale_boom') {
        audioCues.push(buildSimpleAudioCue('/weapons/tank_cannon/explosion.mp3', clockSec, cueSeq++, 'sfx'));
        audioCues.push(buildSimpleAudioCue('/sfx/aksi/sorak/cheer_01.wav', clockSec, cueSeq++, 'sfx'));
      }
    }

    if (domState.phase === 'done') {
      doneHold += dt;
      if (doneHold > 3.2) {
        doneHold = 0;
        round += 1;
        const loopSeed = seed + round * 211;
        domPlan = buildDominoPlan({
          seed: loopSeed,
          mapId: resolveOfflineMapPreset('random', loopSeed),
          lang: config.lang,
          pattern: 'random',
          heroAssetId: config.actorId || 'random',
          dominoCount: 64,
        });
        baseY = computeSafeDominoBaseY(world.terrain, domPlan, [], minWaterY);
        stage.populate(domPlan, baseY);
        domState = createDominoState(domPlan, round);
      }
    }

    const focus = stage.applyState(domState, stepped.events, dt);
    if (domState.phase === 'countdown' || domState.phase === 'launch') {
      const dx = Math.sin(domPlan.startYawRad);
      const dz = Math.cos(domPlan.startYawRad);
      desiredCam.set(focus.x - dx * 15 + dz * 9.5, focus.y + (isPortrait ? 11.5 : 8.8), focus.z - dz * 15 - dx * 9.5);
    } else if (domState.phase === 'finale_slowmo' || domState.phase === 'done') {
      desiredCam.set(
        focus.x + Math.sin(clockSec * 0.65) * 14,
        focus.y + (isPortrait ? 17 : 13.5),
        focus.z + Math.cos(clockSec * 0.65) * 14,
      );
    } else {
      const waveBlk = domPlan.blocks[Math.min(domPlan.blocks.length - 1, domState.activeWaveIdx)];
      const sideX = Math.cos(waveBlk.yawRad);
      const sideZ = -Math.sin(waveBlk.yawRad);
      const fwdX = Math.sin(waveBlk.yawRad);
      const fwdZ = Math.cos(waveBlk.yawRad);
      const distSide = isPortrait ? 20 : 16.5;
      desiredCam.set(
        focus.x + sideX * distSide - fwdX * 10,
        focus.y + (isPortrait ? 15.5 : 12.2),
        focus.z + sideZ * distSide - fwdZ * 10,
      );
    }
    world.camera.position.lerp(desiredCam, 1 - Math.exp(-3.8 * dt));
    smoothLook.lerp(new THREE.Vector3(focus.x, focus.y + 0.6, focus.z), 1 - Math.exp(-5.0 * dt));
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
      dominoChainHud: buildDominoHudSnapshot(domPlan, domState),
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
