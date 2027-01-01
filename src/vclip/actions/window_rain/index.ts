import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyWindowRain(rig: VClipCharacterRig, t: number, _beat: number): void {
  const drift = Math.sin(t * 0.8);
  const breath = Math.sin(t * 1.9);
  rig.hips.position.set(0, 0.49, 0);
  rig.spine.rotation.x = 0.16 + breath * 0.015;
  rig.spine.rotation.y = -0.14;
  rig.head.rotation.x = 0.08 + Math.sin(t * 0.6) * 0.03;
  rig.head.rotation.y = -0.28 + drift * 0.08;
  rig.head.rotation.z = -0.14;
  rig.leftHip.rotation.set(-1.46, 0.12, 0);
  rig.rightHip.rotation.set(-1.46, -0.1, 0);
  rig.leftKnee.rotation.x = 1.48;
  rig.rightKnee.rotation.x = 1.48;
  rig.leftShoulder.rotation.set(-0.92, 0.15, 0.14);
  rig.leftElbow.rotation.x = -1.35;
  rig.rightShoulder.rotation.set(-0.46, -0.12, -0.1);
  rig.rightElbow.rotation.x = -0.42;
}
