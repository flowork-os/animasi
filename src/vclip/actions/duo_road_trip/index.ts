import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Seated convertible road trip loop: driver steers steadily while passenger enjoys the wind.
 */
export function applyDuoRoadTrip(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number,
): void {
  const driver = phaseOffset > 0.5;
  const vib = Math.sin(t * 18) * 0.008;
  rig.hips.position.y = 0.44 + vib;
  rig.leftHip.rotation.x = -1.42; rig.rightHip.rotation.x = -1.42;
  rig.leftKnee.rotation.x = 1.38; rig.rightKnee.rotation.x = 1.38;
  if (driver) {
    const steer = Math.sin(t * 1.4) * 0.14;
    rig.spine.rotation.x = 0.08;
    rig.head.rotation.y = steer * 0.35;
    rig.leftShoulder.rotation.set(-0.98, 0.16 + steer, 0.16);
    rig.rightShoulder.rotation.set(-0.98, -0.16 + steer, -0.16);
    rig.leftElbow.rotation.x = -0.58; rig.rightElbow.rotation.x = -0.58;
  } else {
    rig.spine.rotation.set(0.02, -0.1, 0);
    rig.head.rotation.set(-0.1 + Math.sin(t * 1.1) * 0.04, 0.25 + Math.sin(t * 0.7) * 0.18, 0);
    rig.rightShoulder.rotation.set(-0.78, -0.25, -0.35);
    rig.rightElbow.rotation.x = -0.55 + Math.sin(t * 2.2) * 0.1;
    rig.leftShoulder.rotation.set(-0.32, 0.18, 0.18);
    rig.leftElbow.rotation.x = -0.55;
  }
  if (rig.hairTail) rig.hairTail.rotation.x = 0.45 + Math.sin(t * 5.2) * 0.12;
}
