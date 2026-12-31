import type { VClipCharacterRig } from '../../characters/index.ts';

export function applySwaySing(rig: VClipCharacterRig, t: number, beat: number, _phaseOffset = 0, vocalMid01 = beat): void {
  const vocal = Math.max(0, Math.min(1, vocalMid01));
  const sway = Math.sin(t * 2.15) * (0.78 + vocal * 0.45);
  rig.hips.position.y = 0.87 + beat * 0.032 + vocal * 0.015;
  rig.hips.rotation.z = sway * 0.055;
  rig.spine.rotation.z = sway * 0.09;
  rig.spine.rotation.x = -0.04 + beat * 0.05 + vocal * 0.045;
  rig.head.rotation.x = -0.12 - vocal * 0.14 - beat * 0.04;
  rig.head.rotation.y = Math.sin(t * 1.1) * (0.16 + vocal * 0.12);
  rig.leftShoulder.rotation.set(-0.32 + sway * 0.22 - vocal * 0.18, 0, 0.2 + vocal * 0.08);
  rig.leftElbow.rotation.x = -0.78 - vocal * 0.16;
  rig.rightShoulder.rotation.set(-0.76 - beat * 0.16 - vocal * 0.24, -0.15, -0.24 - vocal * 0.08);
  rig.rightElbow.rotation.x = -1.05 - vocal * 0.14;
  rig.leftHip.rotation.x = -0.08;
  rig.rightHip.rotation.x = 0.08;
  if (rig.hairTail) rig.hairTail.rotation.z = -sway * 0.2;
}
