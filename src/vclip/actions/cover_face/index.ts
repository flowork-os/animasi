import type { VClipCharacterRig } from '../../characters/index.ts';

/**
 * Emotional overwhelm loop: hunched shoulders with both hands covering the face and trembling breath.
 */
export function applyCoverFace(
  rig: VClipCharacterRig, t: number, _beat: number,
): void {
  const sob = Math.sin(t * 4.8);
  rig.hips.position.y = 0.86 + sob * 0.01;
  rig.spine.rotation.x = 0.24 + sob * 0.025;
  rig.head.rotation.x = 0.34 + sob * 0.03;
  rig.head.rotation.z = Math.sin(t * 1.6) * 0.07;
  rig.leftShoulder.rotation.set(-1.58, 0.32, 0.24);
  rig.rightShoulder.rotation.set(-1.58, -0.32, -0.24);
  rig.leftElbow.rotation.x = -1.42;
  rig.rightElbow.rotation.x = -1.42;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.26;
}
