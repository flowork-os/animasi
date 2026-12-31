import * as THREE from 'three';
import { normalizeNumberValue } from '../../sim/edu.ts';
import { getShapeLabel, normalizeAlphabetLetter } from '../../sim/pluggable.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import type { GlobalLangCode } from '../../sim/studioPro.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface SmashFlyState {
  vx: number;
  vy: number;
  vz: number;
  yOff: number;
  spinX: number;
  spinZ: number;
  bounces: number;
  settleAt: number;
  homeX: number;
  homeY: number;
  homeZ: number;
  homeRotY: number;
  homeScale: number;
  isHeavy: boolean;
}

export interface SmashLaunchDeps {
  rigMap: Map<string, SceneRigEntry>;
  smashFlyMap: Map<string, SmashFlyState>;
  brokenSet: Set<string>;
  getClockElapsed: () => number;
  getProps: () => SimulatorViewportProps;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  spawnBurst: (pos: THREE.Vector3, color: string, count: number) => void;
  triggerPartyEffects: (pos: THREE.Vector3, grand: boolean) => void;
  realisticVfx: RealisticVfxSystem;
  camera?: THREE.PerspectiveCamera;
}

export function triggerSmashLaunchImpl(
  deps: SmashLaunchDeps,
  objs: SceneObject[],
  oid: string,
  nx: number,
  nz: number,
  impactSpd: number,
  isHeavy: boolean,
  triggerEdu = false,
): void {
  if (deps.smashFlyMap.has(oid) || deps.brokenSet.has(oid)) return;
  const entry = deps.rigMap.get(oid);
  if (!entry) return;
  const cur = deps.getProps();
  const len = Math.hypot(nx, nz) || 1;
  const ux = nx / len;
  const uz = nz / len;
  const launchSpd = isHeavy
    ? Math.max(7.5, Math.min(18, impactSpd * 0.9))
    : Math.max(10, Math.min(26, impactSpd * 1.45));
  const homeY = deps.sampleWorldGround(cur.terrain, objs, entry.meta.position.x, entry.meta.position.z);
  deps.smashFlyMap.set(oid, {
    vx: ux * launchSpd + (Math.random() - 0.5) * 3.5,
    vy: isHeavy ? 8.5 + Math.min(5, impactSpd * 0.25) : 10.5 + Math.min(6, impactSpd * 0.35),
    vz: uz * launchSpd + (Math.random() - 0.5) * 3.5,
    yOff: 0.1,
    spinX: (Math.random() > 0.5 ? 1 : -1) * (isHeavy ? 3.8 : 8.5),
    spinZ: (Math.random() - 0.5) * (isHeavy ? 3.2 : 7.5),
    bounces: 0,
    settleAt: deps.getClockElapsed() + (isHeavy ? 2.4 : 2.1),
    homeX: entry.meta.position.x,
    homeY: Math.max(entry.meta.position.y, homeY),
    homeZ: entry.meta.position.z,
    homeRotY: entry.meta.rotationY,
    homeScale: entry.meta.scale,
    isHeavy,
  });
  deps.spawnBurst(
    new THREE.Vector3(entry.rig.root.position.x, entry.rig.root.position.y + 1.2, entry.rig.root.position.z),
    entry.meta.color,
    isHeavy ? 20 : 14,
  );
  const isQuizTargetHit = Boolean(triggerEdu && cur.quizTargetId && oid === cur.quizTargetId);
  if (isQuizTargetHit) {
    cur.audioEngine.playQuizSuccessFanfare({ skipPraise: true });
    deps.triggerPartyEffects(entry.rig.root.position, true);
    cur.onQuizHit?.(oid);
  } else if (triggerEdu && cur.quizTargetId) {
    cur.audioEngine.playPop();
  } else if (triggerEdu && entry.meta.assetId === 'letter_block') {
    const isCustomOrderedTour = Boolean(cur.tourMomentsPlan?.letterCheckpoints && cur.tourMomentsPlan.letterCheckpoints.length > 0);
    if (isCustomOrderedTour) {
      cur.audioEngine.playPop();
    } else {
      const letter = normalizeAlphabetLetter(entry.meta.decalText ?? entry.meta.name);
      const activeVoiceLang: 'en' | 'id' = cur.spelling?.voiceLang === 'id' ? 'id' : 'en';
      if (cur.phonicsMode) {
        cur.audioEngine.playPhonicsVoice(letter, cur.globalLang ?? activeVoiceLang);
      } else {
        cur.audioEngine.playLetterVoice(letter, activeVoiceLang);
      }
      cur.onLetterHit?.(letter, entry.meta.color);
      if (letter === 'Z' && cur.runSettings.active && !cur.spelling?.active) {
        deps.triggerPartyEffects(entry.rig.root.position, true);
        window.setTimeout(() => {
          deps.getProps().audioEngine.playQuizSuccessFanfare();
        }, 1000);
      }
    }
  } else if (triggerEdu && entry.meta.assetId === 'number_block') {
    const num = normalizeNumberValue(entry.meta.decalText ?? entry.meta.name);
    const activeLang: GlobalLangCode = cur.globalLang ?? (cur.spelling?.voiceLang === 'id' ? 'id' : 'en');
    cur.audioEngine.playCountPopChime(num);
    cur.audioEngine.playNumberVoice(num, activeLang, { skipChime: true });
    cur.onNumberHit?.(num, entry.meta.color);
  } else if (triggerEdu && entry.meta.assetId === 'shape_block') {
    const shapeLabel = getShapeLabel(entry.meta.decalText ?? entry.meta.name);
    const shapeLang = cur.globalLang === 'id' || cur.spelling?.voiceLang === 'id' ? 'id' : 'en';
    cur.audioEngine.playShapeVoice(shapeLabel, shapeLang);
    cur.onShapeHit?.(shapeLabel, entry.meta.color);
  } else if (triggerEdu && entry.meta.assetId === 'crate') {
    const shapeLang = cur.globalLang === 'id' || cur.spelling?.voiceLang === 'id' ? 'id' : 'en';
    cur.audioEngine.playShapeVoice('cube', shapeLang);
    cur.onShapeHit?.('Cube', entry.meta.color);
  } else if (isHeavy) {
    deps.realisticVfx.emitSparks(entry.rig.root.position, 14, 1.15);
    deps.realisticVfx.emitSmoke(entry.rig.root.position, '#52525b', 4, 1.35, 0.55);
    const crashGain = deps.camera ? computeSpatialGain(deps.camera.position, entry.rig.root.position, 'crash') : 1;
    if (crashGain > 0.02) cur.audioEngine.playCrash(Math.min(1, Math.max(0.5, impactSpd / 16)), crashGain);
    if (impactSpd >= 12) {
      const vGain = deps.camera ? computeSpatialGain(deps.camera.position, entry.rig.root.position, 'vocal') : 1;
      if (vGain > 0.02) cur.audioEngine.playVocalReaction(Math.random() < 0.55 ? 'yelp' : 'groan', { distanceScale: 0.72 * vGain });
    }
  } else if (triggerEdu) {
    cur.audioEngine.playPop();
  }
}
