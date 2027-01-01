import type { VClipCharacterRig } from '../../characters/index.ts';

export function applySmashGuitar(rig: VClipCharacterRig, t: number, _beat: number): void {
  const cyc = (t * 0.65) % 1;
  // Wind-up overhead (0..0.45), rapid slam (0.45..0.62), stunned recoil (0.62..1)
  const raise = cyc < 0.45 ? Math.sin((cyc / 0.45) * Math.PI * 0.5) : cyc < 0.62 ? 1 - (cyc - 0.45) / 0.17 : 0;
  const slam = cyc >= 0.45 && cyc < 0.62 ? (cyc - 0.45) / 0.17 : cyc >= 0.62 ? 1 : 0;
  const tremble = cyc >= 0.62 && cyc < 0.78 ? Math.sin(t * 48) * 0.06 : 0;
  rig.hips.position.y = 0.88 - slam * 0.12 + raise * 0.04;
  rig.spine.rotation.x = -0.28 * raise + 0.52 * slam + tremble;
  rig.head.rotation.x = -0.18 * raise + 0.24 * slam;
  rig.leftHip.rotation.x = -0.28 * slam;
  rig.rightHip.rotation.x = 0.24 * slam;
  rig.leftKnee.rotation.x = 0.45 * slam;
  rig.rightKnee.rotation.x = 0.22 * slam;
  const armPitch = -0.6 - raise * 2.15 + slam * 1.35;
  rig.leftShoulder.rotation.set(armPitch, 0.2, 0.18);
  rig.rightShoulder.rotation.set(armPitch, -0.2, -0.18);
  rig.leftElbow.rotation.x = -0.45;
  rig.rightElbow.rotation.x = -0.45;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.25 + slam * 0.55;
}
