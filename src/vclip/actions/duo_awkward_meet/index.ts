import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * One-shot awkward reunion: pauses hesitant, glances shyly aside then slowly faces back without looping.
 */
export function applyDuoAwkwardMeet(
  rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number, _vocal = 0, localSec?: number,
): void {
  const lt = Math.max(0, localSec ?? t);
  const side = phaseOffset > 0.5 ? 1 : -1;
  const halt = Math.min(1, Math.max(0, lt / 0.9));
  const look = Math.min(1, Math.max(0, (lt - 1.45) / 1.2));
  rig.hips.position.y = 0.875 + Math.sin(t * 1.9) * 0.006;
  rig.spine.rotation.x = 0.08 * halt * (1 - look * 0.4);
  rig.head.rotation.x = 0.18 * (1 - look * 0.65);
  rig.head.rotation.y = side * 0.28 * halt * (1 - look);
  rig.leftShoulder.rotation.set(-0.22 * halt, 0.14, 0.16);
  rig.rightShoulder.rotation.set(-0.42 * halt, -0.18, -0.16);
  rig.leftElbow.rotation.x = -0.35; rig.rightElbow.rotation.x = -0.62 * halt;
}
