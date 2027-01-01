import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyShoutSky(rig: VClipCharacterRig, t: number, beat: number): void {
  const pulse = 0.5 + 0.5 * Math.sin(t * 2.8);
  const shake = Math.sin(t * 24) * 0.025;
  rig.hips.position.y = 0.87 + pulse * 0.025 + beat * 0.015;
  rig.spine.rotation.x = -0.26 - pulse * 0.1 + shake;
  rig.head.rotation.x = -0.68 - pulse * 0.08;
  rig.head.rotation.z = Math.sin(t * 3.1) * 0.05;
  rig.leftHip.rotation.set(-0.08, 0, -0.06);
  rig.rightHip.rotation.set(0.08, 0, 0.06);
  rig.leftShoulder.rotation.set(-0.65 - pulse * 0.35, -0.1, 0.52);
  rig.rightShoulder.rotation.set(-0.65 - pulse * 0.35, 0.1, -0.52);
  rig.leftElbow.rotation.x = -1.15;
  rig.rightElbow.rotation.x = -1.15;
  if (rig.hairTail) rig.hairTail.rotation.x = 0.55 + beat * 0.15;
}
