import * as THREE from 'three';
import { buildAutoTourWaypoints } from '../../sim/edu/quiz.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import {
  buildTourMomentsPlan,
  createTourMomentsRuntimeState,
  rerollTourMomentsForLoop,
  stepTourMoments,
  willTourLoopWrap,
  type TourMomentHudSnapshot,
  type TourMomentsPlan,
} from '../../sim/tourMoments/index.ts';
import type { MapPresetId, Waypoint } from '../../sim/types.ts';
import {
  buildAudioCuesFromTourEvents,
  type AudioCueEvent,
  type VideoGenConfig,
  type VideoGenPlan,
} from '../../sim/videoGen/index.ts';
import { updateRigColor } from '../models.ts';
import { drawStudioOverlaysOnCanvas, type RecordOverlayState } from '../recordOverlays.ts';
import { createTourMomentsStage } from '../tourMoments3d.ts';
import {
  buildClosedPathMetrics,
  lerpAngleRad,
  pickOfflineRunnerObject,
  resolveOfflineMapPreset,
  sampleClosedPath,
} from './pathMath.ts';
import { createOfflineWorld } from './worldScene.ts';

export interface OfflineFrameDriver {
  canvas: HTMLCanvasElement;
  audioCues: AudioCueEvent[];
  mapId: MapPresetId;
  renderFrame: (frameIndex: number) => void;
  dispose: () => void;
}

/**
 * Deterministic fixed-timestep (`dt = 1/fps`) offscreen tour renderer.
 * Advances runner vehicle, all 30 tour moment 3D stages, chase camera, and 2D record overlays
 * strictly at `plan.width x plan.height` regardless of device screen size.
 */
export function createOfflineFrameDriver(
  config: VideoGenConfig,
  plan: VideoGenPlan,
): OfflineFrameDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2026);
  const mapId = resolveOfflineMapPreset(config.mapId, seed);
  const world = createOfflineWorld(mapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';

  const composite = document.createElement('canvas');
  composite.width = plan.width;
  composite.height = plan.height;
  const ctx = composite.getContext('2d');
  if (!ctx) {
    world.dispose();
    throw new Error('Tidak dapat membuat kanvas komposit 2D untuk render video.');
  }

  const runner = pickOfflineRunnerObject(world.objects);
  const runnerRig = world.rigMap.get(runner.id);
  const safeHalfM = Math.max(52, Math.min(132, world.terrain.size * 0.36));
  const tourKind = config.mode === 'shapes' ? 'shapes' : 'az';
  const customAz = config.mode === 'custom_az' ? (config.customAzInput ?? '').trim() : undefined;

  let tour = buildAutoTourWaypoints(
    world.objects,
    tourKind,
    { x: runner.position.x, z: runner.position.z },
    customAz || undefined,
    safeHalfM,
  );
  if (tour.waypoints.length < 2) {
    // Safe scenic ring fallback if a map has sparse blocks for the chosen mode
    const r = Math.min(48, safeHalfM * 0.55);
    const ring: Waypoint[] = Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      return { x, y: sampleTerrainHeight(world.terrain, x, z), z };
    });
    tour = { waypoints: ring, visitedLabels: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] };
  }

  let momentPlan: TourMomentsPlan = buildTourMomentsPlan({
    kind: tourKind,
    lang: config.lang,
    runnerId: runner.id,
    waypoints: tour.waypoints,
    customAzInput: customAz || undefined,
    customWords: tour.customWords,
    wordRoutes: tour.wordRoutes,
    letterWaypoints: tour.letterWaypoints,
    loopClosed: true,
    seed,
    seq: 1,
    moodId: config.moodId,
    initialColorHex: runner.color,
    sampleHeight: (x, z) => sampleTerrainHeight(world.terrain, x, z),
  });
  let runtime = createTourMomentsRuntimeState(momentPlan);

  const stage = createTourMomentsStage();
  world.scene.add(stage.root);
  stage.build(momentPlan, world.terrain, world.objects, (_t, _objs, x, z) => world.sampleGround(x, z));

  const { segLens, total } = buildClosedPathMetrics(tour.waypoints);
  const baseSpeed = 14.5;
  let tourDist = 0;
  let builtLoopCount = 0;
  let smoothYaw = sampleClosedPath(tour.waypoints, segLens, total, 0).yaw;
  let wheelAngle = 0;
  let cueSeq = 0;
  let latestHud: TourMomentHudSnapshot | null = null;
  let activePopup: RecordOverlayState['eduPopup'] = null;
  let popupTimer = 0;
  const audioCues: AudioCueEvent[] = [];

  const camTarget = new THREE.Vector3();
  const desiredCam = new THREE.Vector3();
  const initPos = sampleClosedPath(tour.waypoints, segLens, total, 0);
  const initY = world.sampleGround(initPos.x, initPos.z);
  world.camera.position.set(initPos.x - Math.sin(initPos.yaw) * 14, initY + 8, initPos.z - Math.cos(initPos.yaw) * 14);

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const clockSec = frameIndex * dt;
    const pose = sampleClosedPath(tour.waypoints, segLens, total, tourDist);
    const groundY = world.sampleGround(pose.x, pose.z);

    // Loop wrap refreshes colors, quiz items & 3D stages so 3–10m videos never stall
    const wrap = willTourLoopWrap(momentPlan.totalTourDist, runtime.loopCount, runtime.lastLoopDist, tourDist);
    if (wrap.wrapped && wrap.nextLoopCount !== builtLoopCount) {
      momentPlan = rerollTourMomentsForLoop(momentPlan, wrap.nextLoopCount, { currentColorHex: runner.color });
      builtLoopCount = wrap.nextLoopCount;
      stage.build(momentPlan, world.terrain, world.objects, (_t, _objs, x, z) => world.sampleGround(x, z));
    }

    const stepRes = stepTourMoments(momentPlan, runtime, { x: pose.x, z: pose.z }, tourDist, dt);
    runtime = stepRes.state;
    latestHud = stepRes.hud;

    if (stepRes.events.length > 0) {
      const cues = buildAudioCuesFromTourEvents(stepRes.events, clockSec, config.lang, cueSeq);
      cueSeq += stepRes.events.length;
      audioCues.push(...cues);
      for (const ev of stepRes.events) {
        if (ev.type === 'letter_checkpoint') {
          activePopup = {
            tag: config.lang === 'id' ? 'HURUF' : 'LETTER',
            big: ev.checkpoint.letter,
            label: ev.checkpoint.wordLabel ? `${ev.checkpoint.wordLabel}` : `Auto A→Z`,
            color: ev.checkpoint.colorHex ?? '#f59e0b',
          };
          popupTimer = 1.65;
        } else if (ev.type === 'color_splash_enter' && runnerRig) {
          updateRigColor(runnerRig, ev.colorHex);
          activePopup = {
            tag: config.lang === 'id' ? 'WARNA' : 'COLOR',
            big: (config.lang === 'id' ? ev.moment.colorNameId : ev.moment.colorNameEn) ?? '!',
            label: ev.moment.titleId,
            color: ev.colorHex,
          };
          popupTimer = 1.6;
        }
      }
    }
    if (popupTimer > 0) {
      popupTimer -= dt;
      if (popupTimer <= 0) activePopup = null;
    }

    const speed = baseSpeed * Math.max(0.05, stepRes.speedMult);
    tourDist += speed * dt;
    smoothYaw = lerpAngleRad(smoothYaw, pose.yaw, Math.min(1, dt * 6));
    wheelAngle += speed * dt * 1.4;

    if (runnerRig) {
      const y = groundY + (stepRes.jumpY || 0);
      runnerRig.root.position.set(pose.x, y, pose.z);
      runnerRig.root.rotation.set(0, smoothYaw, Math.sin(clockSec * 14) * (stepRes.washWiggle || 0) * 0.08);
      for (const w of runnerRig.wheels) w.rotation.x = wheelAngle;
    }

    stage.update(runtime, clockSec, dt);
    world.cloudDeckGroup.rotation.y = clockSec * 0.012;
    if (world.auroraGroup.visible) world.auroraGroup.rotation.y = Math.sin(clockSec * 0.15) * 0.08;

    // Cinematic chase camera adapted to aspect ratio
    const camBack = isPortrait ? 13.5 : 15.5;
    const camHeight = isPortrait ? 8.2 : 6.8;
    const sideDrift = Math.sin(clockSec * 0.25) * (isPortrait ? 1.4 : 2.6);
    desiredCam.set(
      pose.x - Math.sin(smoothYaw) * camBack + Math.cos(smoothYaw) * sideDrift,
      groundY + camHeight + (stepRes.jumpY || 0) * 0.35,
      pose.z - Math.cos(smoothYaw) * camBack - Math.sin(smoothYaw) * sideDrift,
    );
    world.camera.position.lerp(desiredCam, Math.min(1, dt * 5));
    camTarget.set(pose.x + Math.sin(smoothYaw) * 5.5, groundY + 2.1, pose.z + Math.cos(smoothYaw) * 5.5);
    world.camera.lookAt(camTarget);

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
      eduPopup: activePopup,
      quizBanner: null,
      tourMomentHud: latestHud,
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
