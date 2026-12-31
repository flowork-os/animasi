import * as THREE from 'three';
import {
  createTourMomentsRuntimeState,
  stepTourMoments,
  type TourMomentHudSnapshot,
  type TourMomentRuntimeState,
  type TourMomentsPlan,
} from '../../sim/tourMoments/index.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { TourMomentsStageHandle } from '../tourMoments3d.ts';
import type { SceneRigEntry } from './objectSync.ts';
import { handleBatch1TourEvent } from './tourMomentsBatch1Audio.ts';
import { handleBatch2TourEvent } from './tourMomentsBatch2Audio.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface TourMomentsStepState {
  runtime: TourMomentRuntimeState | null;
  boundSeq: number;
  lastHudSig: string;
  lastWashFxAt: number;
  lastWashSoundAt: number;
  speedMult: number;
  washWiggle: number;
  jumpY: number;
}

export interface TourMomentsStepDeps {
  stage: TourMomentsStageHandle;
  rigMap: Map<string, SceneRigEntry>;
  runDistMap: Map<string, number>;
  realisticVfx: RealisticVfxSystem;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  triggerPartyEffects: (pos: THREE.Vector3, rainbow?: boolean) => void;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
  onOverlayHud?: (hud: TourMomentHudSnapshot | null) => void;
}

export function stepTourMomentsStage(
  deps: TourMomentsStepDeps,
  state: TourMomentsStepState,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  activePlan: TourMomentsPlan | null,
  dt: number,
  clockElapsed: number,
): void {
  state.speedMult = 1;
  state.washWiggle = 0;
  state.jumpY = 0;

  if (!activePlan || cur.mode !== 'play' || !cur.runSettings.active) {
    if (state.boundSeq !== -1) {
      state.boundSeq = -1;
      state.runtime = null;
      state.lastHudSig = '';
      deps.stage.dispose();
      deps.onOverlayHud?.(null);
      cur.onTourMomentHud?.(null);
    }
    return;
  }

  if (state.boundSeq !== activePlan.seq || !state.runtime) {
    state.boundSeq = activePlan.seq;
    state.runtime = createTourMomentsRuntimeState(activePlan);
    state.lastHudSig = '';
    deps.stage.build(activePlan, cur.terrain, objs, deps.sampleWorldGround);
  }

  const runner = deps.rigMap.get(activePlan.runnerId);
  if (!runner) {
    deps.stage.update(state.runtime, clockElapsed, dt);
    return;
  }

  const pos = runner.rig.root.position;
  const tourDist = deps.runDistMap.get(activePlan.runnerId) ?? 0;
  const stepDt = cur.runSettings.paused ? 0 : dt;
  const res = stepTourMoments(activePlan, state.runtime, { x: pos.x, z: pos.z }, tourDist, stepDt);
  state.runtime = res.state;
  state.speedMult = res.speedMult;
  state.washWiggle = res.washWiggle;
  state.jumpY = res.jumpY;

  deps.stage.update(state.runtime, clockElapsed, stepDt);

  const isId = activePlan.lang === 'id';

  for (const ev of res.events) {
    if (ev.type === 'letter_checkpoint') {
      const cp = ev.checkpoint;
      if (cur.phonicsMode) cur.audioEngine.playPhonicsVoice(cp.letter, cur.globalLang ?? activePlan.lang);
      else cur.audioEngine.playLetterVoice(cp.letter, activePlan.lang);
      cur.onLetterHit?.(cp.letter, cp.colorHex ?? '#facc15');
    } else if (ev.type === 'word_complete') {
      cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
      deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.4, pos.z), true);
      cur.audioEngine.playPhraseVoice(
        isId ? `${ev.word}! Hebat!` : `${ev.word}! Awesome!`,
        activePlan.lang,
        'tts-only',
        { rate: 0.9, pitch: 1.08, minDuckMs: 2200, allowEvenIfNoTts: true },
      );
    } else if (ev.type === 'wash_enter') {
      cur.audioEngine.playFoamWashBubbles();
      cur.audioEngine.playPhraseVoice(
        isId ? ev.moment.promptId : ev.moment.promptEn,
        activePlan.lang,
        'tts-only',
        { rate: 0.94, pitch: 1.05, minDuckMs: 1800, allowEvenIfNoTts: true },
      );
      deps.realisticVfx.emitMist(new THREE.Vector3(pos.x, pos.y + 1.5, pos.z), '#e0f2fe', 6, 1.3);
    } else if (ev.type === 'wash_exit') {
      cur.audioEngine.playTunnelWashChime();
      deps.realisticVfx.emitMist(new THREE.Vector3(pos.x, pos.y + 1.6, pos.z), '#bae6fd', 8, 1.35);
      deps.spawnBurst(new THREE.Vector3(pos.x, pos.y + 1.8, pos.z), '#38bdf8', 18);
      cur.audioEngine.playPhraseVoice(
        isId ? ev.moment.doneId : ev.moment.doneEn,
        activePlan.lang,
        'tts-only',
        { rate: 0.94, pitch: 1.08, minDuckMs: 1500, allowEvenIfNoTts: true },
      );
    } else if (ev.type === 'bridge_start') {
      cur.audioEngine.playPhraseVoice(
        isId ? ev.moment.promptId : ev.moment.promptEn,
        activePlan.lang,
        'tts-only',
        { rate: 0.94, pitch: 1.05, minDuckMs: 1600, allowEvenIfNoTts: true },
      );
    } else if (ev.type === 'bridge_plank_drop') {
      cur.audioEngine.playCountPopChime(ev.count);
      cur.audioEngine.playNumberVoice(ev.count, activePlan.lang, { skipChime: true });
      const gy = deps.sampleWorldGround(cur.terrain, objs, ev.moment.x, ev.moment.z);
      deps.spawnBurst(new THREE.Vector3(ev.moment.x, gy + 0.9, ev.moment.z), '#fde047', 12);
    } else if (ev.type === 'bridge_ready') {
      cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
      const gy = deps.sampleWorldGround(cur.terrain, objs, ev.moment.x, ev.moment.z);
      deps.triggerPartyEffects(new THREE.Vector3(ev.moment.x, gy + 2.4, ev.moment.z), false);
      cur.audioEngine.playPhraseVoice(
        isId ? ev.moment.doneId : ev.moment.doneEn,
        activePlan.lang,
        'tts-only',
        { rate: 0.94, pitch: 1.08, minDuckMs: 1600, allowEvenIfNoTts: true },
      );
    } else if (ev.type === 'pattern_prompt') {
      cur.audioEngine.playPhraseVoice(
        isId ? ev.moment.promptId : ev.moment.promptEn,
        activePlan.lang,
        'tts-only',
        { rate: 0.92, pitch: 1.04, minDuckMs: 2200, allowEvenIfNoTts: true },
      );
    } else if (ev.type === 'pattern_correct') {
      cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
      deps.triggerPartyEffects(new THREE.Vector3(pos.x, pos.y + 2.2, pos.z), true);
      cur.audioEngine.playPhraseVoice(
        isId ? ev.moment.doneId : ev.moment.doneEn,
        activePlan.lang,
        'tts-only',
        { rate: 0.94, pitch: 1.08, minDuckMs: 1900, allowEvenIfNoTts: true },
      );
    } else {
      if (!handleBatch1TourEvent(ev, cur, pos, activePlan.lang, activePlan.runnerId, deps)) {
        handleBatch2TourEvent(ev, cur, pos, activePlan.lang, deps);
      }
    }
  }

  // Continuous water mist (car_wash) or brown mud splash (mud_pit)
  if (state.washWiggle > 0.05 && !cur.runSettings.paused) {
    const isMud = res.hud?.kind === 'mud_pit';
    if (clockElapsed - state.lastWashFxAt > 0.11) {
      state.lastWashFxAt = clockElapsed;
      deps.realisticVfx.emitSmoke(new THREE.Vector3(pos.x, pos.y + (isMud ? 0.9 : 1.9), pos.z), isMud ? '#78350f' : '#f8fafc', 2, 1.1, isMud ? 0.78 : 0.72);
      deps.realisticVfx.emitMist(new THREE.Vector3(pos.x, pos.y + (isMud ? 0.7 : 1.1), pos.z), isMud ? '#92400e' : '#bae6fd', 3, 1.15);
    }
    if (clockElapsed - state.lastWashSoundAt > 0.34) {
      state.lastWashSoundAt = clockElapsed;
      cur.audioEngine.playWaterSpray();
    }
  }

  const nextHud: TourMomentHudSnapshot | null = res.hud;
  deps.onOverlayHud?.(nextHud);
  const sig = nextHud
    ? `${nextHud.momentId}|${nextHud.phase}|${nextHud.planksPlaced ?? -1}|${nextHud.patternRevealed ? 1 : 0}|${nextHud.countdown ?? -1}|${nextHud.subtitle}`
    : '';
  if (sig !== state.lastHudSig) {
    state.lastHudSig = sig;
    cur.onTourMomentHud?.(nextHud);
  }
}
