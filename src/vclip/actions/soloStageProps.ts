import * as THREE from 'three';
import type { VClipAction, VClipAudioBandsFrame } from '../../sim/vclip/types.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface SoloStagePropsHost {
  update: (action: VClipAction, t: number, lt: number, propColor?: string, bands?: VClipAudioBandsFrame, beat?: number) => void;
  dispose: () => void;
}

function makeStageVocalKit() {
  const g = new THREE.Group();
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 1.38, 8), new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.8, roughness: 0.25 }));
  stand.position.set(0, 0.69, 0.34);
  const mic = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7 }));
  mic.position.set(0, 1.38, 0.34);
  const eq = Array.from({ length: 8 }, (_, i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1, 0.08), new THREE.MeshBasicMaterial({ color: i % 2 ? '#f59e0b' : '#38bdf8' }));
    b.position.set(-1.4 + i * 0.4, 1.2, -1.9); g.add(b); return b;
  });
  const spots = [-1.4, -0.5, 0.5, 1.4].map((x) => {
    const s = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.2, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
    s.position.set(x, 2.2, -0.5); s.rotation.x = 0.2; g.add(s); return s;
  });
  const mon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.24, 0.38), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.7 }));
  mon.position.set(0.65, 0.12, 0.62); mon.rotation.x = -0.35;
  g.add(stand, mic, mon);
  return { group: g, eq, spots };
}

function makeCrowdKit() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#0b1120', roughness: 0.9 });
  const people: THREE.Group[] = [];
  for (let i = 0; i < 12; i++) {
    const p = new THREE.Group();
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.95, 0.22), bodyMat); t.position.y = 0.48;
    const h = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), bodyMat); h.position.y = 1.08;
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 6), new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? '#f472b6' : i % 3 === 1 ? '#38bdf8' : '#facc15' }));
    stick.position.set(0.18, 1.32, 0.05);
    p.add(t, h, stick);
    p.position.set((i % 6 - 2.5) * 0.72, 0, -1.1 - Math.floor(i / 6) * 0.65);
    g.add(p); people.push(p);
  }
  const stageGlow = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.2, 0.15), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
  stageGlow.position.set(0, 1.5, -3.4);
  g.add(stageGlow);
  return { group: g, people, stageGlow };
}

function makeDropBurstKit() {
  const g = new THREE.Group();
  const sparks = Array.from({ length: 4 }, (_, i) => {
    const s = new THREE.Mesh(new THREE.ConeGeometry(0.28, 2.1, 8), new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.85 }));
    s.position.set(-1.5 + i * 1.0, 1.0, -0.8); g.add(s); return s;
  });
  const confetti = Array.from({ length: 18 }, (_, i) => {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.02), new THREE.MeshBasicMaterial({ color: ['#f472b6', '#38bdf8', '#facc15', '#34d399'][i % 4] }));
    g.add(c); return { m: c, vx: Math.sin(i * 2.1) * 1.8, vy: 2.2 + (i % 5) * 0.45, vz: Math.cos(i * 1.7) * 1.2 };
  });
  return { group: g, sparks, confetti };
}

function makeBackstageKit() {
  const g = new THREE.Group();
  const curMat = new THREE.MeshStandardMaterial({ color: '#4c1d24', roughness: 0.92 });
  const cL = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.0, 0.16), curMat); cL.position.set(-1.1, 1.5, -0.2);
  const cR = new THREE.Mesh(new THREE.BoxGeometry(1.6, 3.0, 0.16), curMat); cR.position.set(1.1, 1.5, -0.2);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.8, 0.06), new THREE.MeshBasicMaterial({ color: '#fef3c7', transparent: true, opacity: 0.42 }));
  beam.position.set(0, 1.4, -0.35);
  g.add(cL, cR, beam);
  return { group: g, cL, cR, beam };
}

function makeRooftopDjKit() {
  const g = new THREE.Group();
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.88, 0.62), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 }));
  deck.position.set(0, 0.44, 0.46);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.07, 10, 32), new THREE.MeshBasicMaterial({ color: '#a855f7' }));
  ring.position.set(0, 1.75, -1.2);
  const bulbs = Array.from({ length: 7 }, (_, i) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshBasicMaterial({ color: '#fde047' }));
    b.position.set(-1.8 + i * 0.6, 2.55 - Math.abs(i - 3) * 0.08, -0.6); g.add(b); return b;
  });
  g.add(deck, ring);
  return { group: g, ring, bulbs };
}

export function createSoloStageProps(root: THREE.Group): SoloStagePropsHost {
  const vocal = makeStageVocalKit();
  const crowd = makeCrowdKit();
  const drop = makeDropBurstKit();
  const back = makeBackstageKit();
  const roof = makeRooftopDjKit();
  const all = [vocal.group, crowd.group, drop.group, back.group, roof.group];
  root.add(...all);

  return {
    update: (action, t, lt, propColor, bands, beat = 0) => {
      for (const o of all) o.visible = false;
      const b = bands?.bass ?? beat;
      const m = bands?.mid ?? beat;
      const tr = bands?.treble ?? beat;
      const s8 = bands?.spectrum8;

      if (action === 'stage_lead_vocal') {
        vocal.group.visible = true;
        vocal.eq.forEach((bar, i) => {
          const h = Math.max(0.2, (s8?.[i] ?? m) * 2.2);
          bar.scale.y = h; bar.position.y = 0.4 + h * 0.5;
        });
        vocal.spots.forEach((s) => { (s.material as THREE.MeshBasicMaterial).opacity = 0.1 + b * 0.24; });
      } else if (action === 'concert_crowd_solo') {
        crowd.group.visible = true;
        crowd.people.forEach((p, i) => { p.position.y = Math.abs(Math.sin(t * 6.0 + i * 0.5)) * (0.06 + b * 0.18); });
        (crowd.stageGlow.material as THREE.MeshBasicMaterial).color.set(propColor || (tr > 0.55 ? '#f472b6' : '#38bdf8'));
      } else if (action === 'stage_drop_burst') {
        // [SEKALI] fires once per localSec and settles gently on the floor
        drop.group.visible = true;
        const burst = lt < 1.3 ? Math.sin((lt / 1.3) * Math.PI) : 0;
        drop.sparks.forEach((s) => { s.scale.set(1, Math.max(0.05, burst * 1.3), 1); s.visible = burst > 0.04; });
        const dt = Math.min(3.5, lt);
        drop.confetti.forEach(({ m: c, vx, vy, vz }) => {
          c.position.set(vx * dt * 0.48, Math.max(0.04, vy * dt - 2.4 * dt * dt + 0.5), -0.6 + vz * dt * 0.48);
          c.rotation.set(dt * 3, dt * 2, 0);
        });
      } else if (action === 'backstage_ready') {
        // [SEKALI] curtain opens once and stays parted
        back.group.visible = true;
        const open = Math.min(1, lt / 1.5);
        back.cL.position.x = -1.1 - open * 0.55;
        back.cR.position.x = 1.1 + open * 0.55;
        (back.beam.material as THREE.MeshBasicMaterial).opacity = 0.22 + open * 0.34;
      } else if (action === 'rooftop_dj_session') {
        roof.group.visible = true;
        roof.ring.scale.setScalar(0.92 + b * 0.24);
        (roof.ring.material as THREE.MeshBasicMaterial).color.set(propColor || '#a855f7');
        roof.bulbs.forEach((bulb, i) => { bulb.scale.setScalar(0.85 + Math.abs(Math.sin(t * 4 + i)) * 0.3 + tr * 0.25); });
      }
    },
    dispose: () => { all.forEach(disposeObject3D); },
  };
}
