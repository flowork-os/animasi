import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDuoWalkAway(rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number): void {
  const isLeaving = phaseOffset > 0.5;
  if (isLeaving) {
    const cyc = t * 2.6;
    const s = Math.sin(cyc);
    rig.hips.position.y = 0.88 + Math.abs(Math.cos(cyc)) * 0.025;
    rig.spine.rotation.x = 0.1;
    rig.head.rotation.x = 0.18;
    rig.leftHip.rotation.x = s * 0.34;
    rig.rightHip.rotation.x = -s * 0.34;
    rig.leftKnee.rotation.x = Math.max(0, -Math.sin(cyc + 0.4) * 0.38);
    rig.rightKnee.rotation.x = Math.max(0, Math.sin(cyc + 0.4) * 0.38);
    rig.leftShoulder.rotation.x = -s * 0.24;
    rig.rightShoulder.rotation.x = s * 0.24;
  } else {
    const breath = Math.sin(t * 2.0);
    rig.hips.position.y = 0.875;
    rig.spine.rotation.x = 0.08 + breath * 0.02;
    rig.head.rotation.x = 0.06;
    rig.rightShoulder.rotation.set(-0.78, -0.05, -0.08);
    rig.rightElbow.rotation.x = -0.24;
    rig.leftShoulder.rotation.set(0.08, 0, 0.1);
  }
}
