import {
  buildColorEpisodePlan,
  computeColorStagePose,
  createColorMachine,
  getPaintColorLabel,
  startColorMachine,
  stepColorMachine,
} from '../../sim/colorMode/index.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import {
  buildSimpleAudioCue,
  resolveColorAudioUrl,
  type AudioCueEvent,
  type VideoGenConfig,
  type VideoGenPlan,
} from '../../sim/videoGen/index.ts';
import { createColorTunnelStage } from '../colorTunnel3d.ts';
import { drawStudioOverlaysOnCanvas } from '../recordOverlays.ts';
import { createOverlayCanvas } from './actorHelper.ts';
import { resolveOfflineMapPreset } from './pathMath.ts';
import type { OfflineModeDriver } from './tourDriver.ts';
import { createOfflineWorld } from './worldScene.ts';

export function createColorModeOfflineDriver(config: VideoGenConfig, plan: VideoGenPlan): OfflineModeDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2026);
  const mapId = resolveOfflineMapPreset(config.mapId, seed);
  const world = createOfflineWorld(mapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';
  const { canvas: composite, ctx } = createOverlayCanvas(plan.width, plan.height);
  const sampleG = (x: number, z: number) => sampleTerrainHeight(world.terrain, x, z);

  const stage = createColorTunnelStage();
  world.scene.add(stage.root);
  const episode = buildColorEpisodePlan({
    seed,
    lang: config.lang,
    format: isPortrait ? 'short_9_16' : 'long_16_9',
    stationCount: Math.max(4, Math.min(12, Math.ceil(plan.durationSec / 12))),
    actorAssetId: config.actorId || 'random',
    terrainSize: world.terrain.size,
  });
  stage.populateEpisode(episode, sampleG);
  let machine = startColorMachine(createColorMachine(episode.stations.length)).state;
  let cueSeq = 0;
  const audioCues: AudioCueEvent[] = [];

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const clockSec = frameIndex * dt;
    const stepped = stepColorMachine(machine, dt);
    machine = stepped.state;
    if (machine.phase === 'DONE') {
      machine = startColorMachine(createColorMachine(episode.stations.length)).state;
    }
    const pose = computeColorStagePose(episode, machine);
    stage.updatePose(episode, pose, clockSec, dt, sampleG);
    for (const ev of stepped.events) {
      if (ev.type === 'spray_start') {
        const u = resolveColorAudioUrl(pose.activeColor.id, config.lang);
        if (u) audioCues.push(buildSimpleAudioCue(u, clockSec, cueSeq++, 'voice'));
      }
    }
    const pos = stage.getActorWorldPos();
    const back = isPortrait ? 13 : 14.5;
    world.camera.position.set(
      pos.x + Math.sin(pose.rotY) * back,
      pos.y + (isPortrait ? 6.5 : 5.8),
      pos.z + Math.cos(pose.rotY) * back,
    );
    world.camera.lookAt(pos.x, pos.y + 1.8, pos.z);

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
      quizBanner: null,
      eduPopup: {
        tag: config.lang === 'id' ? 'WARNA' : 'COLOR',
        big: getPaintColorLabel(pose.activeColor, config.lang).toUpperCase(),
        label: `${pose.activeStationIndex + 1} / ${episode.stations.length}`,
        color: pose.activeColor.hex,
      },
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
