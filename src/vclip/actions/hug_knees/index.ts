import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyHugKnees(rig: VClipCharacterRig, t: number): void {
  const sob = Math.sin(t * 2.6) * 0.025;
  const sway = Math.sin(t * 0.9) * 0.04;
  rig.hips.position.set(0, 0.34, 0);
  rig.spine.rotation.x = 0.56 + sob;
  rig.spine.rotation.z = sway;
  rig.head.rotation.x = 0.42 + sob;
  rig.head.rotation.z = -0.12 + sway;
  rig.leftHip.rotation.set(-2.05, 0.12, 0.08);
  rig.rightHip.rotation.set(-2.05, -0.12, -0.08);
  rig.leftKnee.rotation.x = 2.08;
  rig.rightKnee.rotation.x = 2.08;
  rig.leftShoulder.rotation.set(-1.12, 0.36, 0.18);
  rig.rightShoulder.rotation.set(-1.12, -0.36, -0.18);
  rig.leftElbow.rotation.x = -1.25;
  rig.rightElbow.rotation.x = -1.25;
}
