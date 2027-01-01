import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import { disposeObject3D } from '../disposeObject.ts';
import { createGuitarProp } from '../props/guitar/index.ts';

export interface DuoBatch5PropsHost {
  update: (action: VClipAction, sitX: number, anchors: VClipStageAnchors, timeSec: number, lt: number, propColor?: string) => boolean;
  dispose: () => void;
}

function buildSelfiePhone(): { group: THREE.Group; caseMat: THREE.MeshStandardMaterial; flash: THREE.PointLight; halo: THREE.Mesh } {
  const group = new THREE.Group();
  const caseMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.35, metalness: 0.25 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.20, 0.018), caseMat);
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.17, 0.022), new THREE.MeshStandardMaterial({ color: '#e0f2fe', emissive: '#7dd3fc', emissiveIntensity: 0.55 }));
  const flash = new THREE.PointLight('#fef9c3', 0, 7.5);
  flash.position.set(0, 0.06, -0.15);
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0 }));
  halo.position.set(0, 0.06, -0.14);
  group.add(body, screen, flash, halo);
  return { group, caseMat, flash, halo };
}

function buildCafeKit(): { group: THREE.Group; steam: THREE.Mesh[] } {
  const group = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.65 });
  const wood = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.62 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.045, 18), wood);
  top.position.y = 0.72;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.7, 10), metal);
  pole.position.y = 0.36;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.04, 14), metal);
  base.position.y = 0.02;
  const stoolMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.7 });
  for (const sz of [-0.66, 0.66]) {
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 12), stoolMat); seat.position.set(0, 0.44, sz);
    const sleg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.44, 8), metal); sleg.position.set(0, 0.22, sz);
    group.add(seat, sleg);
  }
  const cupMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
  const steamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.36, depthWrite: false });
  const steam: THREE.Mesh[] = [];
  for (const cz of [-0.2, 0.2]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.04, 0.095, 10), cupMat);
    cup.position.set(0, 0.79, cz); group.add(cup);
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.024, 6, 6), steamMat);
    w.position.set(0, 0.88, cz); group.add(w); steam.push(w);
  }
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.14, 10), new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#fbbf24', emissiveIntensity: 1.5 }));
  lamp.position.set(-0.18, 0.82, 0);
  const glow = new THREE.PointLight('#fbbf24', 3.8, 5.2); glow.position.set(-0.18, 0.96, 0);
  group.add(top, pole, base, lamp, glow);
  return { group, steam };
}

function buildMicStand(): THREE.Group {
  const g = new THREE.Group();
  const dark = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.35, metalness: 0.7 });
  const chrome = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.22, metalness: 0.85 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.20, 0.035, 14), dark); base.position.y = 0.018;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.38, 8), dark); pole.position.y = 0.70;
  const mic = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), chrome); mic.position.set(0, 1.42, 0.04);
  g.add(base, pole, mic);
  return g;
}

function buildSplashRings(): THREE.Mesh[] {
  return [0, 1, 2, 3].map(() => {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.23, 22),
      new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.62, side: THREE.DoubleSide }),
    );
    r.rotation.x = -Math.PI * 0.5;
    return r;
  });
}

/**
 * Modular Batch 5 duo-memory prop bundle: duo_selfie, duo_cafe_date, duo_duet_music, duo_play_rain.
 */
export function createDuoBatch5Props(root: THREE.Group): DuoBatch5PropsHost {
  const selfie = buildSelfiePhone();
  const cafe = buildCafeKit();
  const mic = buildMicStand();
  const guitar = createGuitarProp('#b45309');
  const splashes = buildSplashRings();
  root.add(selfie.group, cafe.group, mic, guitar.group, ...splashes);

  const update = (action: VClipAction, _sitX: number, anchors: VClipStageAnchors, timeSec: number, lt: number, propColor?: string): boolean => {
    selfie.group.visible = false; cafe.group.visible = false; mic.visible = false; guitar.group.visible = false;
    for (const s of splashes) s.visible = false;
    const sy = anchors.sidewalkY;
    const ax = anchors.actorOrigin.x;

    if (action === 'duo_selfie') {
      selfie.caseMat.color.set(propColor || '#38bdf8');
      const pose = Math.min(1, Math.max(0, lt / 0.65));
      const flashPulse = lt >= 1.1 && lt <= 1.38 ? Math.sin(((lt - 1.1) / 0.28) * Math.PI) : 0;
      selfie.group.visible = true;
      selfie.group.position.set(ax - 0.56, sy + 1.32 + pose * 0.14, 0.04);
      selfie.group.rotation.set(0, -Math.PI * 0.5, 0);
      selfie.flash.intensity = flashPulse * 14;
      (selfie.halo.material as THREE.MeshBasicMaterial).opacity = flashPulse * 0.85;
      selfie.halo.scale.setScalar(0.6 + flashPulse * 1.4);
      return true;
    }
    if (action === 'duo_cafe_date') {
      cafe.group.visible = true;
      cafe.group.position.set(ax, sy, 0);
      cafe.steam.forEach((w, i) => {
        const p = (timeSec * 0.72 + i * 0.5) % 1;
        w.position.set(Math.sin(p * 6 + i) * 0.025, 0.86 + p * 0.22, i === 0 ? -0.2 : 0.2);
        w.scale.setScalar(0.75 + p * 0.95);
      });
      return true;
    }
    if (action === 'duo_duet_music') {
      guitar.setColor(propColor || '#b45309');
      guitar.group.visible = true;
      guitar.group.position.set(ax - 0.20, sy + 1.04 + Math.sin(timeSec * 3.8) * 0.02, -0.52);
      guitar.group.rotation.set(0.08, -Math.PI * 0.5, -0.78 + Math.sin(timeSec * 8.4) * 0.04);
      mic.visible = true;
      mic.position.set(ax - 0.34, sy, 0.52);
      return true;
    }
    if (action === 'duo_play_rain') {
      splashes.forEach((r, i) => {
        const age = (timeSec * 1.4 + i * 0.25) % 1;
        r.visible = true;
        r.position.set(ax + (i % 2 === 0 ? -0.05 : 0.05), sy + 0.02, i < 2 ? 0.52 : -0.52);
        r.scale.setScalar(0.55 + age * 2.2);
        (r.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.65 * (1 - age));
      });
      return true;
    }
    return false;
  };

  return { update, dispose: () => { guitar.dispose(); [selfie.group, cafe.group, mic, ...splashes].forEach(disposeObject3D); } };
}
