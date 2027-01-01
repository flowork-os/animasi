import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDuoSlowDance(rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number): void {
  const sway = Math.sin(t * 1.45) * 0.1;
  const step = Math.sin(t * 1.45);
  const second = phaseOffset > 0.5;
  rig.hips.position.y = 0.875 + Math.abs(Math.cos(t * 1.45)) * 0.015;
  rig.hips.rotation.z = second ? -sway * 0.5 : sway * 0.5;
  rig.spine.rotation.x = 0.06;
  rig.spine.rotation.z = second ? -sway * 0.6 : sway * 0.6;
  rig.head.rotation.z = second ? -0.1 : 0.1;
  rig.leftHip.rotation.x = step * 0.12;
  rig.rightHip.rotation.x = -step * 0.12;
  rig.leftShoulder.rotation.set(-0.98, 0.35, 0.25);
  rig.rightShoulder.rotation.set(-0.98, -0.35, -0.25);
  rig.leftElbow.rotation.x = -0.92;
  rig.rightElbow.rotation.x = -0.92;
}
