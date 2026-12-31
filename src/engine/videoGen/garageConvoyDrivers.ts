import * as THREE from 'three';
import {
  buildConvoyOrderEpisodePlan,
  buildConvoyOrderHudSnapshot,
  computeConvoyOrderPose,
  createConvoyOrderMachine,
  startConvoyOrderMachine,
  stepConvoyOrderMachine,
} from '../../sim/convoyOrder/index.ts';
import {
  buildGarageMatchEpisodePlan,
  buildGarageMatchHudSnapshot,
  computeGarageMatchPose,
  createGarageMatchMachine,
  startGarageMatchMachine,
  stepGarageMatchMachine,
} from '../../sim/garageMatch/index.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import {
  buildSimpleAudioCue,
  resolveCountAudioUrl,
  type AudioCueEvent,
  type VideoGenConfig,
  type VideoGenPlan,
} from '../../sim/videoGen/index.ts';
import { createConvoyOrderStage } from '../convoyOrder3d.ts';
import { createGarageMatchStage } from '../garageMatch3d.ts';
import { drawStudioOverlaysOnCanvas, type RecordOverlayState } from '../recordOverlays.ts';
import { createOverlayCanvas } from './actorHelper.ts';
import { resolveOfflineMapPreset } from './pathMath.ts';
import type { OfflineModeDriver } from './tourDriver.ts';
import { createOfflineWorld } from './worldScene.ts';

function baseOverlay(isPortrait: boolean): RecordOverlayState {
  return {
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
  };
}

export function createGarageMatchOfflineDriver(config: VideoGenConfig, plan: VideoGenPlan): OfflineModeDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2026);
  const mapId = resolveOfflineMapPreset(config.mapId, seed);
  const world = createOfflineWorld(mapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';
  const { canvas: composite, ctx } = createOverlayCanvas(plan.width, plan.height);
  const sampleG = (x: number, z: number) => sampleTerrainHeight(world.terrain, x, z);

  const stage = createGarageMatchStage();
  world.scene.add(stage.root);
  const episode = buildGarageMatchEpisodePlan({
    seed,
    theme: 'mixed',
    lang: config.lang,
    format: isPortrait ? 'short_9_16' : 'long_16_9',
    roundCount: Math.max(2, Math.min(6, Math.ceil(plan.durationSec / 26))),
    terrainSize: world.terrain.size,
  });
  let machine = startGarageMatchMachine(createGarageMatchMachine(episode.rounds.length)).state;
  let builtRound = -1;
  let cueSeq = 0;
  const audioCues: AudioCueEvent[] = [];

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const clockSec = frameIndex * dt;
    const curRound = episode.rounds[Math.min(machine.roundIndex, episode.rounds.length - 1)];
    if (machine.roundIndex !== builtRound) {
      builtRound = machine.roundIndex;
      stage.populateRound(curRound, episode.lang, sampleG);
    }
    const stepped = stepGarageMatchMachine(machine, curRound, dt);
    machine = stepped.state;
    if (machine.phase === 'DONE') {
      machine = startGarageMatchMachine(createGarageMatchMachine(episode.rounds.length)).state;
      builtRound = -1;
    }
    for (const ev of stepped.events) {
      if (ev.type === 'countdown_tick') {
        audioCues.push(buildSimpleAudioCue(resolveCountAudioUrl(ev.value, config.lang), clockSec, cueSeq++, 'voice'));
      } else if (ev.type === 'park_success') {
        audioCues.push(buildSimpleAudioCue('/sfx/aksi/sorak/cheer_01.wav', clockSec, cueSeq++, 'sfx'));
      }
    }
    const renderRound = episode.rounds[Math.min(machine.roundIndex, episode.rounds.length - 1)];
    const pose = computeGarageMatchPose(renderRound, machine);
    stage.updatePose(renderRound, pose, sampleG, clockSec, dt);

    const pos = stage.getActorWorldPos();
    const ang = pose.rotY + Math.PI;
    world.camera.position.set(pos.x + Math.sin(ang) * (isPortrait ? 13 : 15), pos.y + (isPortrait ? 7.5 : 6.8), pos.z + Math.cos(ang) * (isPortrait ? 13 : 15));
    world.camera.lookAt(pos.x, pos.y + 1.8, pos.z);

    world.renderer.render(world.scene, world.camera);
    ctx.drawImage(world.renderer.domElement, 0, 0, plan.width, plan.height);
    drawStudioOverlaysOnCanvas(ctx, plan.width, plan.height, {
      ...baseOverlay(isPortrait),
      garageMatchHud: buildGarageMatchHudSnapshot(episode, machine, renderRound, pose),
    });
  };

  return { canvas: composite, audioCues, mapId, renderFrame, dispose: () => { stage.dispose(); world.dispose(); } };
}

export function createConvoyOrderOfflineDriver(config: VideoGenConfig, plan: VideoGenPlan): OfflineModeDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2026);
  const mapId = resolveOfflineMapPreset(config.mapId, seed);
  const world = createOfflineWorld(mapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';
  const { canvas: composite, ctx } = createOverlayCanvas(plan.width, plan.height);
  const sampleG = (x: number, z: number) => sampleTerrainHeight(world.terrain, x, z);

  const rawWord = (config.customWordInput ?? '').trim();
  const stage = createConvoyOrderStage();
  world.scene.add(stage.root);
  let episode = buildConvoyOrderEpisodePlan({
    seed,
    sequenceMode: rawWord ? 'custom' : 'numbers_10',
    customText: rawWord || undefined,
    lang: config.lang,
    format: isPortrait ? 'short_9_16' : 'long_16_9',
    terrainSize: world.terrain.size,
  });
  stage.populate(episode, sampleG);
  let machine = startConvoyOrderMachine(episode).state ?? createConvoyOrderMachine(episode);
  let cueSeq = 0;
  let lap = 1;
  const audioCues: AudioCueEvent[] = [];

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const clockSec = frameIndex * dt;
    const stepped = stepConvoyOrderMachine(machine, episode, dt);
    machine = stepped.state;
    if (machine.phase === 'DONE') {
      lap += 1;
      episode = buildConvoyOrderEpisodePlan({
        seed: seed + lap * 97,
        sequenceMode: rawWord ? 'custom' : (lap % 2 === 0 ? 'letters_az' : 'numbers_10'),
        customText: rawWord || undefined,
        lang: config.lang,
        format: isPortrait ? 'short_9_16' : 'long_16_9',
        terrainSize: world.terrain.size,
      });
      stage.populate(episode, sampleG);
      machine = startConvoyOrderMachine(episode).state ?? createConvoyOrderMachine(episode);
    }
    for (const ev of stepped.events) {
      if (ev.type === 'item_pickup') {
        audioCues.push(buildSimpleAudioCue(resolveCountAudioUrl(ev.numericValue ?? ev.index + 1, config.lang), clockSec, cueSeq++, 'voice'));
      } else if (ev.type === 'celebrate') {
        audioCues.push(buildSimpleAudioCue('/sfx/aksi/sorak/cheer_01.wav', clockSec, cueSeq++, 'sfx'));
      }
    }
    const pose = computeConvoyOrderPose(machine);
    stage.updatePose(episode, pose, sampleG, clockSec, dt);
    const leaderPos = stage.getLeaderWorldPos();
    const back = isPortrait ? 14 : 16;
    world.camera.position.set(leaderPos.x + Math.sin(pose.leader.rotY) * back, leaderPos.y + (isPortrait ? 8.5 : 7.5), leaderPos.z + Math.cos(pose.leader.rotY) * back);
    world.camera.lookAt(new THREE.Vector3(leaderPos.x, leaderPos.y + 1.6, leaderPos.z));

    world.renderer.render(world.scene, world.camera);
    ctx.drawImage(world.renderer.domElement, 0, 0, plan.width, plan.height);
    drawStudioOverlaysOnCanvas(ctx, plan.width, plan.height, {
      ...baseOverlay(isPortrait),
      convoyOrderHud: buildConvoyOrderHudSnapshot(episode, machine),
    });
  };

  return { canvas: composite, audioCues, mapId, renderFrame, dispose: () => { stage.dispose(); world.dispose(); } };
}
