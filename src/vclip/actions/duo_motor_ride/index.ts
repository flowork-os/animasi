import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDuoMotorRide(rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number): void {
  const isPassenger = phaseOffset < 0.5;
  const vib = Math.sin(t * 22 + phaseOffset) * 0.008;
  const sway = Math.sin(t * 2.2) * 0.035;
  rig.hips.position.set(0, 0.58 + vib, 0);
  rig.spine.rotation.x = isPassenger ? 0.24 : 0.16;
  rig.spine.rotation.z = sway;
  rig.head.rotation.x = isPassenger ? -0.1 : -0.14;
  rig.head.rotation.y = isPassenger ? Math.sin(t * 1.1) * 0.18 : 0;
  rig.leftHip.rotation.set(-1.18, 0.28, 0.22);
  rig.rightHip.rotation.set(-1.18, -0.28, -0.22);
  rig.leftKnee.rotation.x = 1.28;
  rig.rightKnee.rotation.x = 1.28;
  if (isPassenger) {
    rig.leftShoulder.rotation.set(-0.92, 0.28, 0.18);
    rig.rightShoulder.rotation.set(-0.92, -0.28, -0.18);
    rig.leftElbow.rotation.x = -0.68;
    rig.rightElbow.rotation.x = -0.68;
  } else {
    rig.leftShoulder.rotation.set(-0.88, 0.16, 0.22);
    rig.rightShoulder.rotation.set(-0.88, -0.16, -0.22);
    rig.leftElbow.rotation.x = -0.45;
    rig.rightElbow.rotation.x = -0.45;
  }
  if (rig.hairTail) rig.hairTail.rotation.x = 0.62 + Math.abs(Math.sin(t * 9.5)) * 0.16;
}
