import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipCharacterRig } from '../characters/index.ts';
import { applyCarWindowView } from './car_window_view/index.ts';
import { applyDriveCruise } from './drive_cruise/index.ts';
import { applyDuoApart } from './duo_apart/index.ts';
import { applyDuoWalk } from './duo_walk/index.ts';
import { applyLookSky } from './look_sky/index.ts';
import { applyRunDramatic } from './run_dramatic/index.ts';
import { applySitBench } from './sit_bench/index.ts';
import { applySitThink } from './sit_think/index.ts';
import { applySwaySing } from './sway_sing/index.ts';
import { applyWalkNormal } from './walk_normal/index.ts';
import { applyWalkSad } from './walk_sad/index.ts';

type ActionFn = (rig: VClipCharacterRig, t: number, beatPulse01: number, phaseOffset: number, vocalMid01?: number) => void;

const ACTION_PLUGINS: Record<VClipAction, ActionFn> = {
  walk_normal: applyWalkNormal,
  walk_sad: applyWalkSad,
  run_dramatic: applyRunDramatic,
  sit_bench: applySitBench,
  sit_think: applySitThink,
  look_sky: applyLookSky,
  sway_sing: applySwaySing,
  drive_cruise: applyDriveCruise,
  car_window_view: applyCarWindowView,
  duo_walk: applyDuoWalk,
  duo_apart: applyDuoApart,
};

function resetRig(rig: VClipCharacterRig) {
  rig.hips.position.set(0, 0.88, 0);
  rig.hips.rotation.set(0, 0, 0);
  rig.spine.rotation.set(0, 0, 0);
  rig.head.rotation.set(0, 0, 0);
  rig.leftShoulder.rotation.set(0, 0, 0.08);
  rig.leftElbow.rotation.set(-0.12, 0, 0);
  rig.rightShoulder.rotation.set(0, 0, -0.08);
  rig.rightElbow.rotation.set(-0.12, 0, 0);
  rig.leftHip.rotation.set(0, 0, 0);
  rig.leftKnee.rotation.set(0, 0, 0);
  rig.rightHip.rotation.set(0, 0, 0);
  rig.rightKnee.rotation.set(0, 0, 0);
  if (rig.hairTail) rig.hairTail.rotation.set(0.14, 0, 0);
  if (rig.coatTail) rig.coatTail.rotation.set(0, 0, 0);
}

export function applyVClipCharacterPose(
  rig: VClipCharacterRig,
  action: VClipAction,
  timeSec: number,
  beatPulse01: number,
  phaseOffset = 0,
  vocalMid01 = beatPulse01,
): void {
  resetRig(rig);
  const fn = ACTION_PLUGINS[action] ?? applyWalkNormal;
  fn(rig, timeSec + phaseOffset, beatPulse01, phaseOffset, vocalMid01);
}
