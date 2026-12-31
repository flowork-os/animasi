import * as THREE from 'three';
import {
  buildCrashRaceHudSnapshot,
  buildCrashRacePlan,
  createCrashRaceState,
  resolveEduCtaAudioUrl,
  resolveEduPraiseAudioUrl,
  stepCrashRace,
} from '../../sim/crashRace/index.ts';
import {
  buildSimpleAudioCue,
  resolveCountAudioUrl,
  type AudioCueEvent,
  type VideoGenConfig,
  type VideoGenPlan,
} from '../../sim/videoGen/index.ts';
import { loadAdBillboardsConfig } from '../adMediaStore.ts';
import { resolveHeroEngineUrl } from '../crashRaceAudio.ts';
import { createCrashRaceStage } from '../crashRace3d.ts';
import { computeSafeCrashTrackBaseY } from '../crashRaceTrackBuilder.ts';
import { drawStudioOverlaysOnCanvas } from '../recordOverlays.ts';
import { createOverlayCanvas } from './actorHelper.ts';
import { resolveOfflineMapPreset } from './pathMath.ts';
import type { OfflineModeDriver } from './tourDriver.ts';
import { createOfflineWorld } from './worldScene.ts';

export function createCrashRaceOfflineDriver(config: VideoGenConfig, plan: VideoGenPlan): OfflineModeDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2026);
  const mapId = resolveOfflineMapPreset(config.mapId, seed);
  const world = createOfflineWorld(mapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';
  const { canvas: composite, ctx } = createOverlayCanvas(plan.width, plan.height);
  const adCfg = loadAdBillboardsConfig();
  const adItems = adCfg.enabled ? adCfg.items : [];

  const stage = createCrashRaceStage();
  world.scene.add(stage.root);

  const isEdu = config.mode === 'crash_edu_race';
  const minWaterY = world.waterMesh.visible ? world.waterMesh.position.y : -999;
  let racePlan = buildCrashRacePlan({
    seed,
    mapId,
    heroAssetId: config.actorId || 'random',
    lang: config.lang,
    durationSec: Math.min(90, plan.durationSec),
    variant: isEdu ? 'edu' : 'stunt',
    eduCategory: 'mixed',
  });
  let baseY = computeSafeCrashTrackBaseY(world.terrain, racePlan, minWaterY);
  stage.populate(racePlan, baseY, world.terrain, adItems);
  let raceState = createCrashRaceState(racePlan);
  let finaleHold = 0;
  let lap = 1;
  let cueSeq = 0;
  let lastEngineCueAt = -10;
  const audioCues: AudioCueEvent[] = [];

  const smoothFocus = new THREE.Vector3(0, baseY + 1, 0);
  const smoothLook = new THREE.Vector3(0, baseY + 2, 10);
  const desiredCam = new THREE.Vector3(0, baseY + 10, -18);
  let smSide = isPortrait ? 5.2 : 8.2;
  let smBack = isPortrait ? 19.0 : 17.5;
  let smHeight = isPortrait ? 10.2 : 7.8;
  let smLookAhead = 11.5;
  world.camera.position.copy(desiredCam);
  world.camera.lookAt(smoothLook);

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const stepped = stepCrashRace(raceState, racePlan, dt);
    raceState = stepped.state;
    const clockSec = frameIndex * dt;

    if ((raceState.phase === 'racing' || raceState.phase === 'crash_slowmo') && clockSec - lastEngineCueAt >= 2.2) {
      lastEngineCueAt = clockSec;
      const engCue = buildSimpleAudioCue(resolveHeroEngineUrl(racePlan.racers[0]?.assetId ?? 'supercar_svj'), clockSec, cueSeq++, 'sfx');
      engCue.volume = 0.28;
      audioCues.push(engCue);
    }

    for (const ev of stepped.events) {
      if (ev.type === 'countdown_tick') {
        audioCues.push(buildSimpleAudioCue(resolveCountAudioUrl(ev.value, config.lang), clockSec, cueSeq++, 'voice'));
      } else if (ev.type === 'race_start') {
        audioCues.push(buildSimpleAudioCue('/weapons/tank_cannon/fire.mp3', clockSec, cueSeq++, 'sfx'));
        const startEng = buildSimpleAudioCue(resolveHeroEngineUrl(racePlan.racers[0]?.assetId ?? 'supercar_svj'), clockSec + 0.05, cueSeq++, 'sfx');
        startEng.volume = 0.34;
        audioCues.push(startEng);
        lastEngineCueAt = clockSec;
      } else if (ev.type === 'crash_flip' || ev.type === 'hazard_hit') {
        audioCues.push(buildSimpleAudioCue('/weapons/tank_cannon/impact.mp3', clockSec, cueSeq++, 'sfx'));
      } else if (ev.type === 'vehicle_exploded') {
        audioCues.push(buildSimpleAudioCue('/weapons/tank_cannon/explosion.mp3', clockSec, cueSeq++, 'sfx'));
      } else if (ev.type === 'rescue_enter') {
        audioCues.push(buildSimpleAudioCue('/entities/fire_truck/siren.mp3', clockSec, cueSeq++, 'sfx'));
      } else if (ev.type === 'edu_question') {
        audioCues.push(buildSimpleAudioCue(ev.audioUrl, clockSec, cueSeq++, 'voice'));
      } else if (ev.type === 'edu_correct') {
        audioCues.push(buildSimpleAudioCue(ev.audioUrl, clockSec, cueSeq++, 'voice'));
      } else if (ev.type === 'race_finish') {
        audioCues.push(buildSimpleAudioCue('/sfx/aksi/sorak/cheer_01.wav', clockSec, cueSeq++, 'sfx'));
        if (isEdu) {
          audioCues.push(buildSimpleAudioCue(resolveEduPraiseAudioUrl(config.lang), clockSec + 0.35, cueSeq++, 'voice'));
          audioCues.push(buildSimpleAudioCue(resolveEduCtaAudioUrl(config.lang), clockSec + 2.4, cueSeq++, 'voice'));
        }
      }
    }

    if (raceState.phase === 'finale') {
      finaleHold += dt;
      if (finaleHold > 6.5) {
        finaleHold = 0;
        lap += 1;
        racePlan = buildCrashRacePlan({
          seed: seed + lap * 131,
          mapId,
          heroAssetId: config.actorId || 'random',
          lang: config.lang,
          durationSec: Math.min(90, plan.durationSec),
          variant: isEdu ? 'edu' : 'stunt',
          eduCategory: 'mixed',
        });
        baseY = computeSafeCrashTrackBaseY(world.terrain, racePlan, minWaterY);
        stage.populate(racePlan, baseY, world.terrain, adItems);
        raceState = createCrashRaceState(racePlan, lap);
        smoothFocus.set(0, baseY + 1, 0);
      }
    }

    const focus = stage.applyState(raceState, stepped.events, dt);
    const isSlowMo = raceState.timeScale < 0.85;
    const k = 1 - Math.exp(-5.0 * dt);
    const fk = 1 - Math.exp(-6.5 * dt);
    smSide += ((isSlowMo ? 10.5 : (isPortrait ? 5.2 : 8.2)) - smSide) * k;
    smBack += ((isSlowMo ? 12.0 : (isPortrait ? 19.0 : 17.5)) - smBack) * k;
    smHeight += ((isSlowMo ? 5.0 : (isPortrait ? 10.2 : 7.8)) - smHeight) * k;
    smLookAhead += ((isSlowMo ? 1.5 : 11.5) - smLookAhead) * k;

    smoothFocus.x += (focus.x - smoothFocus.x) * fk;
    smoothFocus.y += (focus.y - smoothFocus.y) * fk;
    smoothFocus.z += (focus.z - smoothFocus.z) * fk;

    const shake = raceState.cameraShake * 0.45;
    desiredCam.set(
      smoothFocus.x + Math.sin(clockSec * 0.22) * smSide + Math.sin(clockSec * 48) * shake,
      smoothFocus.y + smHeight + Math.cos(clockSec * 41) * shake,
      smoothFocus.z - smBack,
    );
    world.camera.position.lerp(desiredCam, 1 - Math.exp(-7.5 * dt));
    smoothLook.set(smoothFocus.x, smoothFocus.y + 1.8, smoothFocus.z + smLookAhead);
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
      crashRaceHud: buildCrashRaceHudSnapshot(racePlan, raceState),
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
