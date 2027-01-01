import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot guitar smash: winds up once (0..0.65s), slams down (0.65..0.92s),
 * recoils briefly (0.92..1.35s), then settles into calm heavy-breathing aftermath sway.
 */
export function applySmashGuitar(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const raise = lt < 0.65 ? Math.sin((lt / 0.65) * Math.PI * 0.5) : lt < 0.92 ? 1 - (lt - 0.65) / 0.27 : 0;
  const slam = lt < 0.65 ? 0 : lt < 0.92 ? (lt - 0.65) / 0.27 : lt < 1.35 ? 1 : Math.max(0, 1 - (lt - 1.35) / 0.95);
  const after = lt < 1.35 ? 0 : Math.min(1, (lt - 1.35) / 0.95);
  const tremble = lt >= 0.92 && lt < 1.25 ? Math.sin(lt * 48) * 0.055 : 0;
  const breathe = Math.sin(t * 2.4) * after;
  const sway = Math.sin(t * 0.95) * after;

  rig.hips.position.y = 0.88 - slam * 0.13 + raise * 0.04 + breathe * 0.01;
  rig.spine.rotation.x = -0.28 * raise + 0.52 * slam + 0.12 * after + tremble + breathe * 0.03;
  rig.spine.rotation.y = sway * 0.08;
  rig.head.rotation.x = -0.18 * raise + 0.24 * slam + 0.22 * after + Math.sin(t * 0.7) * 0.04 * after;
  rig.head.rotation.y = sway * 0.12;
  rig.leftHip.rotation.x = -0.26 * slam;
  rig.rightHip.rotation.x = 0.22 * slam;
  rig.leftKnee.rotation.x = 0.44 * slam;
  rig.rightKnee.rotation.x = 0.2 * slam;

  const armPitch = lt < 1.35 ? -0.6 - raise * 2.15 + slam * 1.35 : -0.6 + 1.35 * (1 - after) + 0.66 * after;
  const armDrop = Math.min(1, after);
  rig.leftShoulder.rotation.set(armPitch * (1 - armDrop) + 0.08 * armDrop + sway * 0.05, 0.2 * (1 - armDrop), 0.18 + 0.04 * armDrop);
  rig.rightShoulder.rotation.set(armPitch * (1 - armDrop) + 0.08 * armDrop - sway * 0.05, -0.2 * (1 - armDrop), -0.18 - 0.04 * armDrop);
  rig.leftElbow.rotation.x = -0.45 * (1 - armDrop) - 0.2 * armDrop;
  rig.rightElbow.rotation.x = -0.45 * (1 - armDrop) - 0.2 * armDrop;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.22 + slam * 0.48 + after * 0.12;
}
