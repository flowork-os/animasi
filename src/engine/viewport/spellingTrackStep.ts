import * as THREE from 'three';
import { resolveTourMainActor } from '../../sim/actorModes.ts';
import { canBeBattleHero } from '../../sim/battle.ts';
import { computeSpellingTimeline, type SpellingLayout } from '../../sim/spelling.ts';
import { GLOBAL_LANGUAGES, type GlobalLangCode } from '../../sim/studioPro.ts';
import type { SceneObject, SpellingSettings, TerrainState } from '../../sim/types.ts';
import type { EngineAudioCandidate } from '../audio.ts';
import type { ModelRig } from '../models.ts';
import type { SceneRigEntry } from './objectSync.ts';
import { stepSpellingRunnerPose, type SpellingRunnerPoseDeps } from './spellingRunnerPose.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface SpellingLetterRigItem {
  rig: ModelRig;
  x: number;
  y: number;
  z: number;
  color: string;
  letter: string;
  fly: { vx: number; vy: number; vz: number; yOff: number; spinX: number; spinZ: number; active: boolean; hideAt: number } | null;
}

export interface SpellingTrackState {
  spellingElapsed: number;
  spellingSmoothYaw: number;
  spellingYawInit: boolean;
  spellingLastTrailDust: number;
  spellingLastHitCount: number;
  spellingCelebrated: boolean;
  spellingLastHudEmit: number;
  riderCelebrateTimer: number;
  cameraShake: number;
  spellingActiveNow: boolean;
  spellingZoomFactor: number;
  spellingFocusEntry: { rig: ModelRig; meta: SceneObject } | null;
  spellingEngineCandidate: EngineAudioCandidate | null;
  spellingPendingWordIndex: number | null;
  spellingDidReset: boolean;
}

export interface SpellingTrackDeps extends SpellingRunnerPoseDeps {
  rigMap: Map<string, SceneRigEntry>;
  spellingGuideArrows: { mesh: THREE.Object3D; baseY: number; phase: number }[];
  spellingLetterRigs: SpellingLetterRigItem[];
  spellingBlastedSet: Set<number>;
  birthdayGroup: THREE.Group;
  getSpellingTargetRing: () => THREE.Mesh | null;
  getSpellingLayout: () => SpellingLayout | null;
  getSpellingBuildKey: () => string;
  getSpellingWordIdx: () => number;
  getSpellingWordsCount: () => number;
  getLatestProps: () => SimulatorViewportProps;
  rebuildSpellingLane: (cfg: SpellingSettings, terrainState: TerrainState, objs: SceneObject[]) => void;
  clearSpellingScene: () => void;
  triggerPartyEffects: (pos: THREE.Vector3, rainbow?: boolean) => void;
  triggerGrandFireworks: (center: THREE.Vector3) => void;
}

export function stepSpellingTrack(
  deps: SpellingTrackDeps,
  state: SpellingTrackState,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  activeModeProfileId: string,
  activeControlId: string | null,
  activeBiomeWaterBaseY: number,
  dt: number,
  clockElapsed: number,
): void {
  const spellCfg = cur.spelling;
  state.spellingZoomFactor = 0;
  state.spellingActiveNow = false;
  state.spellingFocusEntry = null;
  state.spellingEngineCandidate = null;

  if (spellCfg?.active && activeModeProfileId === 'edu_spell') {
    if (state.spellingPendingWordIndex !== null && spellCfg.wordIndex === state.spellingPendingWordIndex) {
      state.spellingPendingWordIndex = null;
    }
    const effectiveWordIndex = state.spellingPendingWordIndex ?? spellCfg.wordIndex;
    const wantKey = `${spellCfg.rawInput}|${spellCfg.secondsPerLetter}|${spellCfg.celebrateSec}|${effectiveWordIndex}|${spellCfg.rerollSeed ?? 0}|${cur.terrain.size}`;
    if (wantKey !== deps.getSpellingBuildKey()) {
      deps.rebuildSpellingLane({ ...spellCfg, wordIndex: effectiveWordIndex }, cur.terrain, objs);
      state.spellingElapsed = 0;
      state.spellingLastHitCount = 0;
      state.spellingCelebrated = false;
      state.spellingYawInit = false;
      state.spellingLastHudEmit = -10;
      state.spellingDidReset = true;
    }
    const spellingLayout = deps.getSpellingLayout();
    if (!spellingLayout) return;

    state.spellingActiveNow = true;
    if (!cur.runSettings.paused) state.spellingElapsed += dt;
    const tl = computeSpellingTimeline(spellingLayout, state.spellingElapsed);
    state.spellingZoomFactor = tl.zoomFactor;

    for (const g of deps.spellingGuideArrows) {
      g.mesh.position.y = g.baseY + Math.sin(clockElapsed * 3.4 + g.phase) * 0.24;
    }

    const chosenSpellMeta = resolveTourMainActor(
      Array.from(deps.rigMap.values()).map((v) => v.meta),
      spellCfg.tourActorId,
    );
    const runner =
      (chosenSpellMeta ? deps.rigMap.get(chosenSpellMeta.id) : null)
      ?? (activeControlId ? deps.rigMap.get(activeControlId) : null)
      ?? Array.from(deps.rigMap.values()).find((v) => canBeBattleHero(v.meta))
      ?? null;
    if (runner) {
      state.spellingFocusEntry = runner;
      state.spellingEngineCandidate = stepSpellingRunnerPose(
        deps, state, runner, cur, objs, spellingLayout, tl, activeBiomeWaterBaseY, dt, clockElapsed,
      );
    }

    const targetRing = deps.getSpellingTargetRing();
    if (targetRing) {
      const tgt = spellingLayout.letters[tl.nextLetterIndex];
      if (tgt) {
        targetRing.visible = true;
        const pulse = 1 + Math.sin(clockElapsed * 6) * 0.14;
        targetRing.scale.set(pulse, pulse, 1);
        targetRing.position.set(tgt.x, deps.spellingLetterRigs[tl.nextLetterIndex]?.y + 0.22, tgt.z);
      } else {
        targetRing.visible = false;
      }
    }

    if (runner && tl.phase !== 'celebrating' && !cur.runSettings.paused) {
      const nextIdx = tl.nextLetterIndex;
      const lrNext = deps.spellingLetterRigs[nextIdx];
      if (lrNext && !lrNext.fly && !deps.spellingBlastedSet.has(nextIdx) && tl.secToNextLetter <= 0.38) {
        deps.spellingBlastedSet.add(nextIdx);
        const blastPt = new THREE.Vector3(lrNext.x, lrNext.y + 1.85, lrNext.z);
        const awayDir = blastPt.clone().sub(runner.rig.root.position).setY(0).normalize();
        const sideSign = nextIdx % 2 === 0 ? 1 : -1;
        lrNext.fly = {
          vx: (awayDir.x * 11.5) + (-awayDir.z * 5.2 * sideSign) + (Math.random() - 0.5) * 2.4,
          vy: 15.5,
          vz: (awayDir.z * 11.5) + (awayDir.x * 5.2 * sideSign) + (Math.random() - 0.5) * 2.4,
          yOff: 0.14,
          spinX: 8.5,
          spinZ: 7.2,
          active: true,
          hideAt: clockElapsed + 2.4,
        };
        deps.spawnBurst(blastPt, lrNext.color, 30);
        cur.audioEngine.playLetterVoice(lrNext.letter, spellCfg.voiceLang === 'id' ? 'id' : 'en');
        state.cameraShake = Math.max(state.cameraShake, 0.14);
      }
    }

    while (state.spellingLastHitCount < tl.hitCount) {
      const idx = state.spellingLastHitCount;
      state.spellingLastHitCount += 1;
      if (deps.spellingBlastedSet.has(idx)) continue;
      const lr = deps.spellingLetterRigs[idx];
      if (lr && !lr.fly) {
        lr.fly = {
          vx: 11 + (Math.random() - 0.5) * 3,
          vy: 13.5,
          vz: (Math.random() > 0.5 ? 1 : -1) * (5 + Math.random() * 4),
          yOff: 0.1,
          spinX: 7.5,
          spinZ: 6.2,
          active: true,
          hideAt: clockElapsed + 2.4,
        };
        deps.spawnBurst(new THREE.Vector3(lr.x, lr.y + 2.0, lr.z), lr.color, 26);
        cur.audioEngine.playLetterVoice(lr.letter, spellCfg.voiceLang === 'id' ? 'id' : 'en');
      }
    }

    deps.spellingLetterRigs.forEach((lr) => {
      if (!lr.fly || !lr.fly.active) return;
      lr.fly.vy -= 21 * dt;
      lr.fly.yOff += lr.fly.vy * dt;
      lr.rig.root.position.x += lr.fly.vx * dt;
      lr.rig.root.position.z += lr.fly.vz * dt;
      lr.rig.root.position.y = lr.y + Math.max(0, lr.fly.yOff);
      lr.rig.bodyGroup.rotation.x += lr.fly.spinX * dt;
      lr.rig.bodyGroup.rotation.z += lr.fly.spinZ * dt;
      if (clockElapsed >= lr.fly.hideAt) {
        lr.rig.root.visible = false;
        lr.fly.active = false;
      }
    });

    if (tl.phase === 'celebrating' && !state.spellingCelebrated) {
      state.spellingCelebrated = true;
      state.riderCelebrateTimer = 4.6;
      const activeLang: GlobalLangCode = cur.globalLang ?? (spellCfg.voiceLang === 'id' ? 'id' : 'en');
      const isBday = Boolean(cur.birthdaySettings?.active);
      if (state.spellingFocusEntry) {
        deps.triggerPartyEffects(state.spellingFocusEntry.rig.root.position, true);
      }
      const celebrateBuildKey = deps.getSpellingBuildKey();
      if (isBday) {
        const fwCenter = deps.birthdayGroup.visible
          ? deps.birthdayGroup.position.clone()
          : state.spellingFocusEntry?.rig.root.position.clone() ?? new THREE.Vector3();
        deps.triggerGrandFireworks(fwCenter);
        cur.audioEngine.playBirthdaySongChime();
        cur.onBirthdayFinale?.(spellingLayout.word);
        const ctaLine = GLOBAL_LANGUAGES[activeLang].ctaNameRequest;
        window.setTimeout(() => {
          if (deps.getSpellingBuildKey() !== celebrateBuildKey) return;
          deps.getLatestProps().onDriverCta?.(ctaLine);
          deps.getLatestProps().audioEngine.playCtaVoice(ctaLine, activeLang);
        }, 1600);
      } else {
        cur.audioEngine.playWordVoice(spellingLayout.word, spellCfg.voiceLang === 'id' ? 'id' : 'en');
        const ctaLine = GLOBAL_LANGUAGES[activeLang].ctaNameRequest;
        window.setTimeout(() => {
          if (deps.getSpellingBuildKey() !== celebrateBuildKey) return;
          deps.getLatestProps().onDriverCta?.(ctaLine);
        }, 900);
      }
    }

    if (clockElapsed - state.spellingLastHudEmit > 0.09) {
      state.spellingLastHudEmit = clockElapsed;
      cur.onSpellingHud?.({
        word: spellingLayout.word,
        wordIndex: deps.getSpellingWordIdx(),
        totalWords: deps.getSpellingWordsCount(),
        hitCount: tl.hitCount,
        nextLetterIndex: tl.nextLetterIndex,
        secToNextLetter: tl.secToNextLetter,
        phase: tl.phase,
        colors: spellingLayout.letters.map((l) => l.color),
        archetypeLabel: spellingLayout.archetypeLabel,
      });
    }

    if (tl.finishedWord) {
      const nextIdx = (deps.getSpellingWordIdx() + 1) % Math.max(1, deps.getSpellingWordsCount());
      state.spellingPendingWordIndex = nextIdx;
      cur.onSpellingWordIndex?.(nextIdx);
      deps.rebuildSpellingLane({ ...spellCfg, wordIndex: nextIdx }, cur.terrain, objs);
      state.spellingElapsed = 0;
      state.spellingLastHitCount = 0;
      state.spellingCelebrated = false;
      state.spellingYawInit = false;
      state.spellingLastHudEmit = -10;
      state.spellingDidReset = true;
    }
  } else if (deps.getSpellingBuildKey() !== '') {
    deps.clearSpellingScene();
    state.spellingElapsed = 0;
    state.spellingLastHitCount = 0;
    state.spellingCelebrated = false;
    state.spellingYawInit = false;
    state.spellingPendingWordIndex = null;
    state.spellingDidReset = true;
    cur.onSpellingHud?.(null);
  }
}
