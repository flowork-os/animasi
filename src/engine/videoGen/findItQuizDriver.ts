import * as THREE from 'three';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import {
  buildSimpleAudioCue,
  resolveCountAudioUrl,
  type AudioCueEvent,
  type VideoGenConfig,
  type VideoGenPlan,
} from '../../sim/videoGen/index.ts';
import { drawStudioOverlaysOnCanvas } from '../recordOverlays.ts';
import { animateRigLocomotion, createOverlayCanvas, resolveOrSpawnOfflineActor } from './actorHelper.ts';
import { lerpAngleRad, resolveOfflineMapPreset } from './pathMath.ts';
import type { OfflineModeDriver } from './tourDriver.ts';
import { createOfflineWorld } from './worldScene.ts';

export function createFindItQuizOfflineDriver(config: VideoGenConfig, plan: VideoGenPlan): OfflineModeDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2026);
  const mapId = resolveOfflineMapPreset(config.mapId, seed);
  const world = createOfflineWorld(mapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';
  const { canvas: composite, ctx } = createOverlayCanvas(plan.width, plan.height);
  const { obj: runner, rig } = resolveOrSpawnOfflineActor(world, config.actorId);

  const candidates = world.objects.filter(
    (o) =>
      o.visible &&
      o.id !== runner.id &&
      (o.category === 'edukasi' || o.category === 'hewan' || o.category === 'animal' || o.interaction === 'vehicle'),
  );
  const targets =
    candidates.length >= 2
      ? candidates.slice(0, 12)
      : world.objects.filter((o) => o.visible && o.id !== runner.id).slice(0, 8);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.2, 0.25, 12, 32),
    new THREE.MeshBasicMaterial({ color: '#facc15' }),
  );
  ring.rotation.x = Math.PI / 2;
  world.scene.add(ring);

  let idx = 0;
  let score = 0;
  let holdT = 0;
  let actorPos = { x: runner.position.x, z: runner.position.z };
  let actorYaw = 0;
  let cueSeq = 0;
  const audioCues: AudioCueEvent[] = [];

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const clockSec = frameIndex * dt;
    const target = targets[idx % Math.max(1, targets.length)];
    const tx = target?.position.x ?? Math.cos(clockSec) * 20;
    const tz = target?.position.z ?? Math.sin(clockSec) * 20;
    const ty = sampleTerrainHeight(world.terrain, tx, tz);
    ring.position.set(tx, ty + 0.6 + Math.sin(clockSec * 5) * 0.2, tz);
    ring.rotation.z = clockSec * 2;
    ring.scale.setScalar(1 + Math.sin(clockSec * 6) * 0.08);

    let speed = 13.5;
    if (holdT > 0) {
      holdT -= dt;
      speed = 0;
      if (holdT <= 0) idx += 1;
    } else {
      const dx = tx - actorPos.x;
      const dz = tz - actorPos.z;
      const dist = Math.hypot(dx, dz);
      actorYaw = lerpAngleRad(actorYaw, Math.atan2(dx, dz), Math.min(1, dt * 6));
      if (dist > 4.2) {
        actorPos.x += (dx / dist) * speed * dt;
        actorPos.z += (dz / dist) * speed * dt;
      } else {
        score += 1;
        audioCues.push(buildSimpleAudioCue(resolveCountAudioUrl(((score - 1) % 10) + 1, config.lang), clockSec, cueSeq++, 'voice'));
        audioCues.push(buildSimpleAudioCue('/sfx/aksi/sorak/cheer_01.wav', clockSec + 0.15, cueSeq++, 'sfx'));
        holdT = 1.25;
      }
    }

    const gy = sampleTerrainHeight(world.terrain, actorPos.x, actorPos.z);
    rig.root.position.set(actorPos.x, gy, actorPos.z);
    rig.root.rotation.set(0, actorYaw, 0);
    animateRigLocomotion(rig, speed, clockSec, dt);

    const back = isPortrait ? 14 : 16;
    world.camera.position.lerp(
      new THREE.Vector3(actorPos.x - Math.sin(actorYaw) * back, gy + 7.2, actorPos.z - Math.cos(actorYaw) * back),
      Math.min(1, dt * 4.5),
    );
    world.camera.lookAt(actorPos.x + Math.sin(actorYaw) * 5, gy + 1.8, actorPos.z + Math.cos(actorYaw) * 5);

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
      quizBanner: {
        prompt: config.lang === 'id' ? 'CARI:' : 'FIND IT:',
        targetLabel: target?.name ?? 'STAR',
        targetColor: target?.color ?? '#f59e0b',
        score,
      },
    });
  };

  return { canvas: composite, audioCues, mapId, renderFrame, dispose: () => { world.dispose(); } };
}
