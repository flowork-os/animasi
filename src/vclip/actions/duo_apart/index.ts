import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDuoApart(rig: VClipCharacterRig, _t: number, _beat: number, phaseOffset: number): void {
  rig.hips.position.y = 0.88;
  rig.spine.rotation.x = 0.1;
  rig.head.rotation.set(0.14, phaseOffset > 0 ? 0.34 : -0.34, 0);
  rig.leftShoulder.rotation.set(0.06, 0, 0.08);
  rig.rightShoulder.rotation.set(0.06, 0, -0.08);
  rig.leftElbow.rotation.x = -0.24;
  rig.rightElbow.rotation.x = -0.24;
}
