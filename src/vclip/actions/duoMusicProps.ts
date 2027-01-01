import * as THREE from 'three';
import type { VClipAction, VClipAudioBandsFrame } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface DuoMusicPropsHost {
  update: (action: VClipAction, anchors: VClipStageAnchors, t: number, propColor?: string, bands?: VClipAudioBandsFrame, beat?: number) => void;
  dispose: () => void;
}

function makeDuoClubKit() {
  const g = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 3.2), new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: '#6366f1', emissiveIntensity: 0.55 }));
  floor.position.y = 0.04;
  const spotMat = new THREE.MeshBasicMaterial({ color: '#ec4899', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false });
  const spots = [-0.95, 0.95].map((z) => {
    const s = new THREE.Mesh(new THREE.ConeGeometry(0.55, 3.4, 12, 1, true), spotMat);
    s.position.set(0, 2.1, z); g.add(s); return s;
  });
  g.add(floor);
  return { group: g, floor, spots, spotMat };
}

function makeDuoCrowdKit() {
  const g = new THREE.Group();
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 3.2), new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.65 }));
  bar.position.set(-0.62, 0.48, 0);
  const stage = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2.4, 5.2), new THREE.MeshBasicMaterial({ color: '#f472b6' }));
  stage.position.set(-3.4, 1.45, 0);
  const sparks = [-1.4, 0, 1.4].map((z) => {
    const sp = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color: '#fde047' }));
    sp.position.set(-3.0, 2.9, z); g.add(sp); return sp;
  });
  g.add(bar, stage);
  return { group: g, stage, sparks };
}

function makeDuoSpotKit() {
  const g = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 3.2), new THREE.MeshStandardMaterial({ color: '#5c3d28', roughness: 0.8 }));
  deck.position.y = 0.07;
  const amp = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.85, 0.72), new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.7 }));
  amp.position.set(-1.1, 0.42, 0);
  const cones = [-0.56, 0.56].map((z) => {
    const c = new THREE.Mesh(new THREE.ConeGeometry(0.52, 3.2, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
    c.position.set(0, 1.95, z); g.add(c); return c;
  });
  g.add(deck, amp);
  return { group: g, amp, cones };
}

function makeDuoBandKit() {
  const g = new THREE.Group();
  const amp = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.82, 0.52), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.65 }));
  amp.position.set(-1.05, 0.41, 0.68);
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.28, 16), new THREE.MeshStandardMaterial({ color: '#b91c1c', roughness: 0.4 }));
  drum.rotation.x = Math.PI * 0.5; drum.position.set(0.35, 0.34, -0.78);
  const cym = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.02, 14), new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.85, roughness: 0.2 }));
  cym.position.set(0.6, 1.12, -0.95);
  const eq = Array.from({ length: 6 }, (_, i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1, 0.08), new THREE.MeshBasicMaterial({ color: i % 2 ? '#22d3ee' : '#f472b6' }));
    b.position.set(-1.8, 1.0, -1.2 + i * 0.48); g.add(b); return b;
  });
  g.add(amp, drum, cym);
  return { group: g, amp, drum, cym, eq };
}

export function createDuoMusicProps(root: THREE.Group): DuoMusicPropsHost {
  const club = makeDuoClubKit();
  const crowd = makeDuoCrowdKit();
  const spot = makeDuoSpotKit();
  const band = makeDuoBandKit();
  const all = [club.group, crowd.group, spot.group, band.group];
  root.add(...all);

  return {
    update: (action, anchors, t, propColor, bands, beat = 0) => {
      for (const o of all) o.visible = false;
      const ax = anchors.actorOrigin.x;
      const sy = anchors.sidewalkY;
      const b = bands?.bass ?? beat;
      const m = bands?.mid ?? beat;
      const tr = bands?.treble ?? beat;

      if (action === 'duo_club_dance') {
        club.group.visible = true; club.group.position.set(ax, sy, 0);
        club.spotMat.color.set(propColor || '#ec4899');
        (club.floor.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.28 + b * 0.9;
        club.spots.forEach((s, i) => { s.rotation.x = Math.sin(t * 2.2 + i * Math.PI) * 0.35; });
      } else if (action === 'duo_concert_crowd') {
        crowd.group.visible = true; crowd.group.position.set(ax, sy, 0);
        crowd.sparks.forEach((sp, i) => { sp.scale.setScalar(0.35 + tr * 1.15 + Math.abs(Math.sin(t * 8 + i)) * 0.2); });
      } else if (action === 'duo_stage_spotlight') {
        spot.group.visible = true; spot.group.position.set(ax, sy, 0);
        spot.amp.scale.setScalar(1 + b * 0.08);
        spot.cones.forEach((c) => { (c.material as THREE.MeshBasicMaterial).opacity = 0.1 + m * 0.22; });
      } else if (action === 'duo_band_jam') {
        band.group.visible = true; band.group.position.set(ax, sy, 0);
        band.drum.scale.setScalar(1 + b * 0.14);
        band.cym.rotation.z = Math.sin(t * 14) * tr * 0.2;
        band.eq.forEach((bar, i) => {
          const h = Math.max(0.25, (bands?.spectrum8?.[i] ?? m) * 2.1);
          bar.scale.y = h; bar.position.y = h * 0.5;
        });
      }
    },
    dispose: () => { all.forEach(disposeObject3D); },
  };
}
