import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDuoUmbrella(rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number): void {
  const cyc = t * 2.5;
  const s = Math.sin(cyc);
  const holder = phaseOffset > 0.5;
  rig.hips.position.y = 0.88 + Math.abs(Math.cos(cyc)) * 0.018;
  rig.spine.rotation.x = 0.04;
  rig.spine.rotation.z = holder ? -0.06 : 0.06;
  rig.head.rotation.y = holder ? -0.14 : 0.14;
  rig.head.rotation.x = -0.02;
  rig.leftHip.rotation.x = s * 0.24;
  rig.rightHip.rotation.x = -s * 0.24;
  rig.leftKnee.rotation.x = Math.max(0, -Math.sin(cyc + 0.3) * 0.28);
  rig.rightKnee.rotation.x = Math.max(0, Math.sin(cyc + 0.3) * 0.28);
  if (holder) {
    rig.leftShoulder.rotation.set(-1.12, 0.18, 0.08);
    rig.leftElbow.rotation.x = -1.25;
  } else {
    rig.rightShoulder.rotation.set(-0.28, -0.08, -0.18);
    rig.rightElbow.rotation.x = -0.4;
  }
}
