import type * as THREE from 'three';
import { computeVehicleDent } from '../../sim/pluggable.ts';
import type { SceneRigEntry } from './objectSync.ts';

export interface CartoonEyeRig {
  group: THREE.Group;
  leftPupil: THREE.Object3D;
  rightPupil: THREE.Object3D;
  blinkTimer: number;
  nextBlink: number;
}

export function stepCartoonEyesAndSquash(
  rigMap: Map<string, SceneRigEntry>,
  eyeRigMap: Map<string, CartoonEyeRig>,
  attachCartoonEyes: (entry: SceneRigEntry) => CartoonEyeRig,
  squashMap: Map<string, number>,
  damageMap: Map<string, number>,
  cartoonEyesEnabled: boolean,
  hornPressed: boolean,
  activeControlId: string | null,
  dt: number,
  clockElapsed: number,
): void {
  rigMap.forEach((entry, vid) => {
    if (entry.meta.interaction !== 'vehicle' && entry.meta.interaction !== 'aircraft') return;
    if (cartoonEyesEnabled) {
      const er = attachCartoonEyes(entry);
      er.group.visible = true;
      er.blinkTimer += dt;
      let eyeScaleY = 1.18;
      if (er.blinkTimer >= er.nextBlink) {
        const p = er.blinkTimer - er.nextBlink;
        if (p < 0.14) {
          eyeScaleY = 0.12;
        } else {
          er.blinkTimer = 0;
          er.nextBlink = 2.0 + Math.random() * 2.6;
        }
      }
      er.group.children.forEach((ch) => {
        ch.scale.y = eyeScaleY;
      });
      const gazeX = Math.sin(clockElapsed * 1.4 + vid.length) * 0.08;
      er.leftPupil.position.x = gazeX;
      er.rightPupil.position.x = gazeX;
    } else {
      const er = eyeRigMap.get(vid);
      if (er) er.group.visible = false;
    }

    const sq = squashMap.get(vid) ?? 0;
    if (sq > 0) {
      const nextSq = Math.max(0, sq - dt);
      if (nextSq <= 0) squashMap.delete(vid);
      else squashMap.set(vid, nextSq);
      const bounce = nextSq > 0 ? Math.sin((1 - nextSq / 0.6) * Math.PI * 3) * (nextSq / 0.6) * 0.14 : 0;
      const dmg = damageMap.get(vid) ?? 0;
      const dent = computeVehicleDent(dmg);
      entry.rig.bodyGroup.scale.set(
        dent.scaleX * (1 + bounce),
        dent.scaleY * (1 - bounce * 0.9),
        dent.scaleZ * (1 + bounce * 0.5),
      );
    } else if (hornPressed && vid === activeControlId && Math.random() < 0.25) {
      squashMap.set(vid, 0.42);
    }
  });
}
