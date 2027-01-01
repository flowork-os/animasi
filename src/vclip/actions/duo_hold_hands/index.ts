import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDuoHoldHands(rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number): void {
  const cyc = t * 2.8;
  const s = Math.sin(cyc);
  const isRightSide = phaseOffset > 0.5;
  rig.hips.position.y = 0.88 + Math.abs(Math.cos(cyc)) * 0.02;
  rig.spine.rotation.x = 0.03;
  rig.head.rotation.y = (isRightSide ? -0.22 : 0.22) + Math.sin(t * 1.1) * 0.08;
  rig.head.rotation.x = -0.02;
  rig.leftHip.rotation.x = s * 0.28;
  rig.rightHip.rotation.x = -s * 0.28;
  rig.leftKnee.rotation.x = Math.max(0, -Math.sin(cyc + 0.3) * 0.32);
  rig.rightKnee.rotation.x = Math.max(0, Math.sin(cyc + 0.3) * 0.32);
  if (isRightSide) {
    rig.leftShoulder.rotation.set(-0.32 + s * 0.08, 0.2, 0.38);
    rig.leftElbow.rotation.x = -0.22;
  } else {
    rig.rightShoulder.rotation.set(-0.32 + s * 0.08, -0.2, -0.38);
    rig.rightElbow.rotation.x = -0.22;
  }
}
