import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot suitcase packing: crouches putting items in (0..1.75s), closes lid once (1.75..2.35s),
 * then stands calmly breathing beside the closed suitcase without re-opening.
 */
export function applyPackSuitcase(
  rig: VClipCharacterRig, t: number, _beat: number, _phase = 0, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const packing = lt < 1.75 ? 1 : Math.max(0, 1 - (lt - 1.75) / 0.95);
  const stand = 1 - packing;
  const tidy = Math.sin(lt * 3.8) * packing;
  const breath = Math.sin(t * 2.0) * stand;

  rig.hips.position.y = 0.88 - packing * 0.24 + breath * 0.008;
  rig.spine.rotation.x = 0.48 * packing + 0.12 * stand + breath * 0.02;
  rig.head.rotation.x = 0.36 * packing + 0.22 * stand;
  rig.head.rotation.y = tidy * 0.14 + Math.sin(t * 0.7) * 0.08 * stand;
  rig.leftHip.rotation.x = -0.5 * packing;
  rig.rightHip.rotation.x = -0.42 * packing;
  rig.leftKnee.rotation.x = 0.78 * packing;
  rig.rightKnee.rotation.x = 0.68 * packing;
  rig.leftShoulder.rotation.set((-0.82 - tidy * 0.2) * packing + 0.06 * stand, 0.18 * packing, 0.14);
  rig.rightShoulder.rotation.set((-0.82 + tidy * 0.2) * packing + 0.06 * stand, -0.18 * packing, -0.14);
  rig.leftElbow.rotation.x = -0.58 * packing - 0.18 * stand;
  rig.rightElbow.rotation.x = -0.58 * packing - 0.18 * stand;
}
