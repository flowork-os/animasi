import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyPlayGuitarSolo(rig: VClipCharacterRig, t: number, beat: number): void {
  const strum = Math.sin(t * 7.2) * 0.24;
  const sway = Math.sin(t * 1.65) * 0.065;
  rig.hips.position.y = 0.875 + beat * 0.018;
  rig.hips.rotation.z = sway * 0.6;
  rig.spine.rotation.x = 0.08 + beat * 0.03;
  rig.spine.rotation.z = sway;
  rig.head.rotation.x = 0.16 + Math.sin(t * 1.3) * 0.05;
  rig.head.rotation.y = sway * 1.8;
  rig.leftShoulder.rotation.set(-0.68, 0.36, 0.22);
  rig.leftElbow.rotation.x = -0.92;
  rig.rightShoulder.rotation.set(-0.62 + strum * 0.3, -0.22, -0.22);
  rig.rightElbow.rotation.x = -0.98 + strum;
}
