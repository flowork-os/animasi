import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot desk slam: raises fist (0..0.45s), slams downward onto desk ONCE (0.45..0.68s),
 * then holds hand pressed on desk with head bowed in heavy breath.
 */
export function applyPoundTable(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const raise = Math.min(1, Math.max(0, lt / 0.45));
  const slam = Math.min(1, Math.max(0, (lt - 0.45) / 0.22));
  const breath = Math.sin(t * 3.6) * 0.01;
  rig.hips.position.y = 0.87 + breath;
  rig.spine.rotation.x = 0.08 + 0.28 * slam;
  rig.head.rotation.x = -0.06 * raise + 0.42 * slam;
  rig.rightShoulder.rotation.set(-1.75 * raise + 1.05 * slam, -0.08, -0.14);
  rig.rightElbow.rotation.x = -0.95 * raise + 0.55 * slam;
  rig.leftShoulder.rotation.set(-0.72 * slam, 0.16, 0.18);
  rig.leftElbow.rotation.x = -0.35;
}
