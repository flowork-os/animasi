import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDriveCruise(rig: VClipCharacterRig, t: number, _beat: number): void {
  // Seated flush on bucket seat cushion; thighs angled cleanly under dashboard into footwell
  rig.hips.position.set(0, 0.08, 0);
  rig.spine.rotation.set(-0.04, 0, 0);
  rig.head.rotation.y = Math.sin(t * 0.6) * 0.12;
  rig.head.rotation.x = Math.sin(t * 1.1) * 0.03;
  rig.leftHip.rotation.x = -1.32;
  rig.rightHip.rotation.x = -1.32;
  rig.leftKnee.rotation.x = 1.48;
  rig.rightKnee.rotation.x = 1.48;
  rig.leftShoulder.rotation.set(-0.92, 0.18, 0.08);
  rig.leftElbow.rotation.x = -0.52;
  rig.rightShoulder.rotation.set(-0.92, -0.18, -0.08);
  rig.rightElbow.rotation.x = -0.52;
}
