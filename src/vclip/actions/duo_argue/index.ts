import type { VClipCharacterRig } from '../../characters/index.ts';

export function applyDuoArgue(rig: VClipCharacterRig, t: number, _beat: number, phaseOffset: number): void {
  const isSecond = phaseOffset > 0.5;
  const gestic = Math.sin(t * 5.6 + (isSecond ? 1.8 : 0));
  const lean = isSecond ? 0.14 : 0.18;
  rig.hips.position.y = 0.88 + Math.abs(Math.sin(t * 3.8)) * 0.015;
  rig.spine.rotation.x = lean + Math.max(0, gestic) * 0.06;
  rig.spine.rotation.y = gestic * 0.16;
  rig.head.rotation.x = -0.06 + Math.sin(t * 6.2) * 0.05;
  rig.head.rotation.y = -gestic * 0.12;
  rig.leftShoulder.rotation.set(-0.65 - Math.max(0, gestic) * 0.5, 0.15, 0.25);
  rig.leftElbow.rotation.x = -0.68 - Math.abs(gestic) * 0.35;
  rig.rightShoulder.rotation.set(-0.85 + gestic * 0.48, -0.12, -0.22);
  rig.rightElbow.rotation.x = -0.78 + gestic * 0.28;
  rig.leftHip.rotation.x = -0.08;
  rig.rightHip.rotation.x = 0.08;
}
