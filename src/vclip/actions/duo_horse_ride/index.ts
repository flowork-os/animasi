import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDuoHorseRide(rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number): void {
  const gallop = Math.sin(t * 5.2 + (phaseOffset > 0.5 ? 0.35 : 0));
  rig.hips.position.set(0, 0.62 + gallop * 0.045, 0);
  rig.spine.rotation.x = 0.14 - gallop * 0.06;
  rig.head.rotation.x = -0.12 + gallop * 0.04;
  rig.leftHip.rotation.set(-1.12, 0.32, 0.25);
  rig.rightHip.rotation.set(-1.12, -0.32, -0.25);
  rig.leftKnee.rotation.x = 1.25;
  rig.rightKnee.rotation.x = 1.25;
  rig.leftShoulder.rotation.set(-0.75, 0.18, 0.12);
  rig.rightShoulder.rotation.set(-0.75, -0.18, -0.12);
  rig.leftElbow.rotation.x = -0.58;
  rig.rightElbow.rotation.x = -0.58;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.48 + Math.abs(gallop) * 0.22;
}
