import * as THREE from 'three';
import {
  computeRescueStoryFrame,
  createCountingDropState,
  getGlobalNumberWord,
  GLOBAL_LANGUAGES,
  stepCountingDrop,
  type CountingDropState,
  type GlobalLangCode,
} from '../../sim/studioPro.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { WorldPropSmashState } from '../../sim/worldColliders.ts';
import type { ModelRig } from '../models.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface CountingBallItem {
  mesh: THREE.Mesh;
  y: number;
  vy: number;
  tx: number;
  tz: number;
  targetY: number;
  active: boolean;
}

export interface EduStagesState {
  countingState: CountingDropState;
  rescueElapsed: number;
  lastRescueAct: -1 | 0 | 1 | 2;
}

export interface EduStagesDeps {
  countingTowerGroup: THREE.Group;
  countingBalls: CountingBallItem[];
  studioPropSmash: Map<'counting_tower' | 'birthday_cake', WorldPropSmashState>;
  rescueGroup: THREE.Group;
  strandedRig: ModelRig;
  rescuerRig: ModelRig;
  rescueBeacon: THREE.Mesh;
  winchLine: THREE.Line;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  triggerPartyEffects: (pos: THREE.Vector3, grand: boolean) => void;
}

export function stepEduStages(
  deps: EduStagesDeps,
  state: EduStagesState,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  wantCount: boolean,
  wantRescue: boolean,
  dt: number,
  clockElapsed: number,
): void {
  if (wantCount !== state.countingState.active) {
    state.countingState = createCountingDropState(wantCount);
    deps.countingBalls.forEach((b) => {
      b.active = false;
      b.mesh.visible = false;
    });
  }
  deps.countingTowerGroup.visible = wantCount && !deps.studioPropSmash.get('counting_tower')?.hidden;
  if (wantCount && !deps.studioPropSmash.has('counting_tower')) {
    const gyT = deps.sampleWorldGround(cur.terrain, objs, 10, 6);
    deps.countingTowerGroup.position.set(10, gyT, 6);
    deps.countingTowerGroup.rotation.set(0, 0, 0);
    const stepRes = stepCountingDrop(state.countingState, dt);
    state.countingState = stepRes.next;
    if (stepRes.spawnedNumber) {
      const b = deps.countingBalls[stepRes.spawnedNumber - 1];
      if (b) {
        b.active = true;
        b.y = 13.8;
        b.vy = -1.5;
        b.mesh.position.set(b.tx, b.y, b.tz);
        b.mesh.visible = true;
      }
      const activeLang: GlobalLangCode = cur.globalLang ?? 'en';
      const word = getGlobalNumberWord(stepRes.spawnedNumber, activeLang);
      cur.audioEngine.playCountPopChime(stepRes.spawnedNumber);
      cur.audioEngine.playNumberVoice(stepRes.spawnedNumber, activeLang, { skipChime: true });
      cur.onCountingTick?.(stepRes.spawnedNumber, word);
    }
    if (stepRes.burstNow) {
      deps.triggerPartyEffects(new THREE.Vector3(10, gyT + 4, 6), true);
      cur.audioEngine.playQuizSuccessFanfare();
    }
    if (stepRes.resetNow) {
      deps.countingBalls.forEach((b) => {
        b.active = false;
        b.mesh.visible = false;
      });
    }
    for (const b of deps.countingBalls) {
      if (!b.active) continue;
      if (b.y > b.targetY || Math.abs(b.vy) > 0.2) {
        b.vy -= 22 * dt;
        b.y += b.vy * dt;
        if (b.y < b.targetY) {
          b.y = b.targetY;
          b.vy = -b.vy * 0.42;
          if (Math.abs(b.vy) < 0.8) b.vy = 0;
        }
        b.mesh.position.set(b.tx, b.y, b.tz);
      }
      b.mesh.rotation.y += 0.9 * dt;
    }
  }

  deps.rescueGroup.visible = wantRescue;
  if (wantRescue) {
    state.rescueElapsed += dt;
    const rf = computeRescueStoryFrame(state.rescueElapsed, { x: 0, z: -2 });
    const sGy = deps.sampleWorldGround(cur.terrain, objs, rf.strandedPos.x, rf.strandedPos.z);
    const rGy = deps.sampleWorldGround(cur.terrain, objs, rf.rescuerPos.x, rf.rescuerPos.z);
    deps.strandedRig.root.position.set(rf.strandedPos.x, sGy, rf.strandedPos.z);
    deps.strandedRig.root.rotation.y = Math.PI / 2;
    deps.rescuerRig.root.position.set(rf.rescuerPos.x, rGy, rf.rescuerPos.z);
    deps.rescuerRig.root.rotation.y = rf.rescuerYaw;
    deps.rescuerRig.wheels.forEach((w) => {
      w.rotation.x += (rf.actIndex > 0 ? 4.2 : 0) * dt;
    });
    (deps.rescueBeacon.material as THREE.MeshBasicMaterial).color.set(
      Math.floor(clockElapsed * 6) % 2 === 0 ? '#ef4444' : '#38bdf8',
    );
    if (rf.cableActive) {
      deps.winchLine.visible = true;
      const posAttr = deps.winchLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      posAttr.setXYZ(0, rf.strandedPos.x, sGy + 1.1, rf.strandedPos.z);
      posAttr.setXYZ(1, rf.rescuerPos.x, rGy + 1.1, rf.rescuerPos.z);
      posAttr.needsUpdate = true;
    } else {
      deps.winchLine.visible = false;
    }
    if (rf.actIndex !== state.lastRescueAct) {
      state.lastRescueAct = rf.actIndex;
      const activeLang: GlobalLangCode = cur.globalLang ?? 'en';
      const line = GLOBAL_LANGUAGES[activeLang].rescueActs[rf.actIndex];
      cur.audioEngine.playRescueActVoice(rf.actIndex, line, activeLang);
      cur.onRescueActChange?.(rf.actIndex, line);
      if (rf.actIndex === 2) {
        deps.triggerPartyEffects(new THREE.Vector3(rf.strandedPos.x, sGy + 2, rf.strandedPos.z), true);
      }
    }
  } else if (state.lastRescueAct !== -1) {
    state.lastRescueAct = -1;
    state.rescueElapsed = 0;
  }
}
