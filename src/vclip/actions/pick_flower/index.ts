import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyPickFlower(rig: VClipCharacterRig, t: number, _beat: number): void {
  const cyc = (t * 0.32) % 1;
  const bend = Math.sin(cyc * Math.PI);
  const admire = Math.max(0, Math.sin((cyc - 0.35) * Math.PI * 1.4));
  rig.hips.position.y = 0.88 - bend * 0.22;
  rig.spine.rotation.x = 0.48 * bend - 0.08 * admire;
  rig.head.rotation.x = 0.28 * bend - 0.1 * admire;
  rig.head.rotation.z = 0.08 * admire;
  rig.leftHip.rotation.x = -0.46 * bend;
  rig.rightHip.rotation.x = -0.34 * bend;
  rig.leftKnee.rotation.x = 0.72 * bend;
  rig.rightKnee.rotation.x = 0.56 * bend;
  rig.leftShoulder.rotation.set(-0.22 - bend * 0.25, 0.1, 0.16);
  rig.leftElbow.rotation.x = -0.36;
  rig.rightShoulder.rotation.set(-0.86 - admire * 0.45, -0.14, -0.12);
  rig.rightElbow.rotation.x = -0.35 - admire * 0.92;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.28 + bend * 0.2;
}
