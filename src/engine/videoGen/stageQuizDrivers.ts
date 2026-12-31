import * as THREE from 'three';
import { createAutoEduMachine, startAutoEduMachine, stepAutoEduMachine } from '../../sim/eduPhaseMachine.ts';
import {
  buildGuessSoundEpisodePlan,
  computeGuessSoundDrivePose,
  getSoundQuizLabel,
  type GuessSoundHudSnapshot,
} from '../../sim/eduModes/guessSound.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import {
  buildShadowQuizEpisodePlan,
  buildShadowQuizHudSnapshot,
  computeShadowQuizDrivePose,
  computeShadowQuizTurntablePose,
  createShadowQuizMachine,
  startShadowQuizMachine,
  stepShadowQuizMachine,
} from '../../sim/shadowQuiz/index.ts';
import {
  buildSimpleAudioCue,
  resolveCountAudioUrl,
  type AudioCueEvent,
  type VideoGenConfig,
  type VideoGenPlan,
} from '../../sim/videoGen/index.ts';
import { createGuessSoundStage } from '../guessSound3d.ts';
import { drawStudioOverlaysOnCanvas, type RecordOverlayState } from '../recordOverlays.ts';
import { createShadowQuizStage } from '../shadowQuiz3d.ts';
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

export function createShadowQuizOfflineDriver(config: VideoGenConfig, plan: VideoGenPlan): OfflineModeDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2026);
  const mapId = resolveOfflineMapPreset(config.mapId, seed);
  const world = createOfflineWorld(mapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';
  const { canvas: composite, ctx } = createOverlayCanvas(plan.width, plan.height);
  const sampleG = (x: number, z: number) => sampleTerrainHeight(world.terrain, x, z);

  const stage = createShadowQuizStage();
  world.scene.add(stage.root);
  const episode = buildShadowQuizEpisodePlan({
    theme: 'mixed',
    lang: config.lang,
    roundCount: Math.max(3, Math.ceil(plan.durationSec / 14)),
    seed,
    mapSize: world.terrain.size,
    mapId,
    hostActorId: config.actorId && config.actorId !== 'random' ? config.actorId : undefined,
  });
  stage.populateEpisode(episode, sampleG);
  let machine = startShadowQuizMachine(createShadowQuizMachine(), episode).state;
  let builtRound = -1;
  let cueSeq = 0;
  const audioCues: AudioCueEvent[] = [];
  const lookAt = new THREE.Vector3();

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const clockSec = frameIndex * dt;
    const stepped = stepShadowQuizMachine(machine, dt);
    machine = stepped.state;
    if (machine.phase === 'DONE') {
      machine = startShadowQuizMachine(createShadowQuizMachine(), episode).state;
      builtRound = -1;
    }
    const rIdx = Math.min(machine.roundIndex, episode.rounds.length - 1);
    const round = episode.rounds[rIdx];
    if (rIdx !== builtRound) {
      builtRound = rIdx;
      stage.setActiveRound(round, sampleG(round.stopPos.x, round.stopPos.z));
    }
    for (const ev of stepped.events) {
      if (ev.type === 'countdown_tick' && ev.value) {
        audioCues.push(buildSimpleAudioCue(resolveCountAudioUrl(ev.value, config.lang), clockSec, cueSeq++, 'voice'));
      } else if (ev.type === 'reveal') {
        audioCues.push(buildSimpleAudioCue('/sfx/aksi/sorak/cheer_01.wav', clockSec, cueSeq++, 'sfx'));
      }
    }
    const dPose = computeShadowQuizDrivePose(machine.phase, machine.phaseElapsed);
    const tPose = computeShadowQuizTurntablePose(machine);
    stage.updateStageAndHost(round, dPose, tPose, sampleG, clockSec, dt);
    const subj = stage.getSubjectWorldPos();
    const ang = clockSec * 0.25 + round.headingRotY + Math.PI;
    world.camera.position.set(
      subj.x + Math.sin(ang) * (isPortrait ? 13 : 11.5),
      subj.y + (isPortrait ? 4.8 : 4.2),
      subj.z + Math.cos(ang) * (isPortrait ? 13 : 11.5),
    );
    lookAt.set(subj.x, subj.y + 0.6, subj.z);
    world.camera.lookAt(lookAt);

    world.renderer.render(world.scene, world.camera);
    ctx.drawImage(world.renderer.domElement, 0, 0, plan.width, plan.height);
    drawStudioOverlaysOnCanvas(ctx, plan.width, plan.height, {
      ...baseOverlay(isPortrait),
      shadowQuizHud: buildShadowQuizHudSnapshot(machine),
    });
  };

  return { canvas: composite, audioCues, mapId, renderFrame, dispose: () => { stage.dispose(); world.dispose(); } };
}

export function createGuessSoundOfflineDriver(config: VideoGenConfig, plan: VideoGenPlan): OfflineModeDriver {
  const seed = config.seed ?? ((Date.now() & 0xfffffff) || 2026);
  const mapId = resolveOfflineMapPreset(config.mapId, seed);
  const world = createOfflineWorld(mapId, plan.width, plan.height);
  const isPortrait = config.aspect === '9:16';
  const { canvas: composite, ctx } = createOverlayCanvas(plan.width, plan.height);
  const sampleG = (x: number, z: number) => sampleTerrainHeight(world.terrain, x, z);

  const stage = createGuessSoundStage();
  world.scene.add(stage.root);
  const episode = buildGuessSoundEpisodePlan({
    seed,
    lang: config.lang,
    format: isPortrait ? 'short_9_16' : 'long_16_9',
    theme: 'mixed',
    roundCount: Math.max(4, Math.ceil(plan.durationSec / 11)),
    mapSize: world.terrain.size,
    mapId,
    hostActorId: config.actorId && config.actorId !== 'random' ? config.actorId : undefined,
  });
  stage.populateEpisode(episode, sampleG);
  let machine = startAutoEduMachine(createAutoEduMachine({
    format: isPortrait ? 'short_9_16' : 'long_16_9',
    roundCount: episode.rounds.length,
    activeModes: ['guess_sound'],
  })).state;
  let builtRound = -1;
  let countdownVal = 0;
  let cueSeq = 0;
  const audioCues: AudioCueEvent[] = [];

  const renderFrame = (frameIndex: number) => {
    const dt = plan.dt;
    const clockSec = frameIndex * dt;
    const stepped = stepAutoEduMachine(machine, dt);
    machine = stepped.state;
    if (machine.phase === 'DONE') {
      machine = startAutoEduMachine(createAutoEduMachine({
        format: isPortrait ? 'short_9_16' : 'long_16_9',
        roundCount: episode.rounds.length,
        activeModes: ['guess_sound'],
      })).state;
      builtRound = -1;
    }
    const rIdx = Math.min(machine.roundIndex, episode.rounds.length - 1);
    const round = episode.rounds[rIdx];
    if (rIdx !== builtRound) {
      builtRound = rIdx;
      countdownVal = 0;
      stage.setActiveRound(round, sampleG, episode.lang);
    }
    for (const ev of stepped.events) {
      if (ev.type === 'countdown_tick' && ev.countdownValue) {
        countdownVal = ev.countdownValue;
        audioCues.push(buildSimpleAudioCue(resolveCountAudioUrl(ev.countdownValue, config.lang), clockSec, cueSeq++, 'voice'));
      } else if (ev.type === 'phase_enter' && ev.phase === 'REVEAL') {
        audioCues.push(buildSimpleAudioCue('/sfx/aksi/sorak/cheer_01.wav', clockSec, cueSeq++, 'sfx'));
      }
    }
    const pose = computeGuessSoundDrivePose(machine.phase, Math.min(1, machine.phaseElapsedSec / Math.max(0.5, machine.phaseDurationSec || 3)));
    stage.updatePose(round, pose, clockSec, dt, sampleG, episode.lang);
    const actorPos = stage.getActorWorldPos();
    const ang = clockSec * 0.22;
    world.camera.position.set(actorPos.x + Math.sin(ang) * 12, actorPos.y + 6.5, actorPos.z + Math.cos(ang) * 12);
    world.camera.lookAt(actorPos.x, actorPos.y + 2, actorPos.z);

    const hud: GuessSoundHudSnapshot = {
      active: true,
      phase: machine.phase,
      lang: episode.lang,
      badge: episode.badge,
      title: episode.title,
      mapId: episode.mapId,
      lanePreset: episode.lanePreset,
      seedCode: episode.seedCode,
      roundIndex: rIdx,
      roundCount: episode.rounds.length,
      countdownValue: countdownVal,
      stoppedAtGarage: pose.stoppedAtGarage,
      winnerSlot: round.winnerSlot,
      winnerEmoji: round.winner.emoji,
      winnerLabel: getSoundQuizLabel(round.winner, episode.lang),
      winnerSoundHint: episode.lang === 'id' ? round.winner.soundHintId : round.winner.soundHintEn,
      gates: round.gates.map((g) => ({
        slotIndex: g.slotIndex,
        hex: g.hex,
        label: g.label,
        emoji: g.emoji,
        isWinner: g.isWinner,
      })),
      progress: (rIdx + 0.5) / Math.max(1, episode.rounds.length),
    };

    world.renderer.render(world.scene, world.camera);
    ctx.drawImage(world.renderer.domElement, 0, 0, plan.width, plan.height);
    drawStudioOverlaysOnCanvas(ctx, plan.width, plan.height, { ...baseOverlay(isPortrait), guessSoundHud: hud });
  };

  return { canvas: composite, audioCues, mapId, renderFrame, dispose: () => { stage.disposeActors(); world.dispose(); } };
}
