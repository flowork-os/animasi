import * as THREE from 'three';
import type { VClipAction, VClipAudioBandsFrame } from '../../sim/vclip/types.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface SoloClubPropsHost {
  update: (action: VClipAction, t: number, lt: number, propColor?: string, carColor?: string, bands?: VClipAudioBandsFrame, beat?: number) => void;
  dispose: () => void;
}

const _col = new THREE.Color();

function makeClubFloorKit() {
  const g = new THREE.Group();
  const tiles: THREE.Mesh[] = [];
  const palette = ['#22d3ee', '#a855f7', '#ec4899', '#facc15'];
  for (let x = -2; x <= 2; x++) {
    for (let z = -2; z <= 2; z++) {
      const m = new THREE.Mesh(
        new THREE.BoxGeometry(0.62, 0.06, 0.62),
        new THREE.MeshStandardMaterial({ color: '#0f172a', emissive: palette[(Math.abs(x + z)) % 4], emissiveIntensity: 0.65, roughness: 0.3 }),
      );
      m.position.set(x * 0.68, 0.03, z * 0.68);
      g.add(m); tiles.push(m);
    }
  }
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), new THREE.MeshStandardMaterial({ color: '#f8fafc', metalness: 0.95, roughness: 0.1, emissive: '#e0f2fe', emissiveIntensity: 0.45 }));
  ball.position.set(0, 3.15, 0);
  const pillars: THREE.Mesh[] = [];
  for (const [px, pz] of [[-1.7, -1.6], [1.7, -1.6]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1, 0.24), new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 1.1 }));
    p.position.set(px, 0.5, pz); g.add(p); pillars.push(p);
  }
  g.add(ball);
  return { group: g, tiles, ball, pillars };
}

function makeDjBoothKit() {
  const g = new THREE.Group();
  const trimMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.9, roughness: 0.3 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.95, 0.72), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45 }));
  body.position.set(0, 0.48, 0.52);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.76), trimMat);
  trim.position.set(0, 0.96, 0.52);
  const decks = [-0.46, 0.46].map((dx) => {
    const d = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 18), new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.6, roughness: 0.25 }));
    d.position.set(dx, 1.02, 0.52); g.add(d); return d;
  });
  const vuBars = Array.from({ length: 8 }, (_, i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1, 0.06), new THREE.MeshBasicMaterial({ color: i < 5 ? '#22c55e' : i < 7 ? '#facc15' : '#ef4444' }));
    b.position.set(-0.56 + i * 0.16, 0.5, 0.14); g.add(b); return b;
  });
  const cones = [-1.45, 1.45].map((sx) => {
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.65, 0.58), new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.6 }));
    box.position.set(sx, 0.82, -0.75); g.add(box);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.12, 0.12, 16), new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.4 }));
    c.rotation.x = Math.PI * 0.5; c.position.set(sx, 0.98, -0.44); g.add(c); return c;
  });
  g.add(body, trim);
  return { group: g, trimMat, decks, vuBars, cones };
}

function makeEqWallKit() {
  const g = new THREE.Group();
  const bars: THREE.Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const hue = i / 15;
    _col.setHSL(0.55 - hue * 0.45, 0.95, 0.58);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1, 0.18), new THREE.MeshStandardMaterial({ color: _col.clone(), emissive: _col.clone(), emissiveIntensity: 1.15, roughness: 0.25 }));
    const ang = ((i / 15) - 0.5) * 1.35;
    bar.position.set(Math.sin(ang) * 3.1, 0.5, -Math.cos(ang) * 2.5 - 0.3);
    bar.rotation.y = -ang * 0.7;
    g.add(bar); bars.push(bar);
  }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.4), new THREE.MeshStandardMaterial({ color: '#090d16', roughness: 0.12, metalness: 0.85 }));
  floor.rotation.x = -Math.PI * 0.5; floor.position.set(0, 0.01, -0.8);
  g.add(floor);
  return { group: g, bars };
}

function makeNeonTunnelKit() {
  const g = new THREE.Group();
  const rings: THREE.Mesh[] = [];
  for (let i = 0; i < 10; i++) {
    _col.setHSL((0.52 + i * 0.05) % 1, 0.95, 0.6);
    const r = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.06, 8, 28), new THREE.MeshBasicMaterial({ color: _col.clone() }));
    r.position.set(0, 1.55, -i * 1.65 + 2.5);
    g.add(r); rings.push(r);
  }
  return { group: g, rings };
}

function makeCarBassKit() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.6 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.92, 1.35), bodyMat);
  body.position.set(0, 0.66, -1.15);
  const hatch = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.76, 0.08), bodyMat);
  hatch.position.set(0, 1.38, -0.52); hatch.rotation.x = -0.85;
  const subs = [-0.46, 0.46].map((sx) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 20), new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#38bdf8', emissiveIntensity: 1.1 }));
    ring.position.set(sx, 0.72, -0.46);
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 0.1, 18), new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.5 }));
    cone.rotation.x = Math.PI * 0.5; cone.position.set(sx, 0.72, -0.44);
    g.add(ring, cone); return { ring, cone };
  });
  const eq = Array.from({ length: 8 }, (_, i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.25, 0.05), new THREE.MeshBasicMaterial({ color: i % 2 ? '#22d3ee' : '#ec4899' }));
    b.position.set(-0.56 + i * 0.16, 1.18, -0.46); g.add(b); return b;
  });
  g.add(body, hatch);
  return { group: g, bodyMat, subs, eq };
}

export function createSoloClubProps(root: THREE.Group): SoloClubPropsHost {
  const club = makeClubFloorKit();
  const dj = makeDjBoothKit();
  const wall = makeEqWallKit();
  const tunnel = makeNeonTunnelKit();
  const bassCar = makeCarBassKit();
  const all = [club.group, dj.group, wall.group, tunnel.group, bassCar.group];
  root.add(...all);

  return {
    update: (action, t, _lt, propColor, carColor, bands, beat = 0) => {
      for (const o of all) o.visible = false;
      const b = bands?.bass ?? beat;
      const m = bands?.mid ?? beat;
      const tr = bands?.treble ?? beat;
      const s16 = bands?.spectrum16;
      const s8 = bands?.spectrum8;

      if (action === 'club_dance_floor') {
        club.group.visible = true;
        club.ball.rotation.y = t * (0.9 + tr * 1.4);
        club.tiles.forEach((tile, i) => {
          const mat = tile.material as THREE.MeshStandardMaterial;
          mat.emissiveIntensity = 0.28 + ((i + Math.floor(t * 4)) % 3 === 0 ? b : tr) * 1.35;
          tile.scale.y = 0.8 + b * 0.9;
        });
        club.pillars.forEach((p, i) => {
          const h = 0.8 + (i === 0 ? b : m) * 2.4;
          p.scale.y = h; p.position.y = h * 0.5;
        });
      } else if (action === 'dj_booth_drop') {
        dj.group.visible = true;
        dj.trimMat.color.set(propColor || '#38bdf8');
        dj.trimMat.emissive.set(propColor || '#0284c7');
        dj.decks.forEach((d, i) => { d.rotation.y = t * (i === 0 ? 4.2 : -3.6); });
        dj.vuBars.forEach((bar, i) => {
          const h = Math.max(0.12, (s8?.[i] ?? m) * 0.88);
          bar.scale.y = h; bar.position.y = 0.16 + h * 0.42;
        });
        dj.cones.forEach((c) => { c.position.z = -0.44 + b * 0.09; c.scale.setScalar(1 + b * 0.12); });
      } else if (action === 'eq_wall_stage') {
        wall.group.visible = true;
        wall.bars.forEach((bar, i) => {
          const h = Math.max(0.25, (s16?.[i] ?? (i < 5 ? b : i < 11 ? m : tr)) * 3.8);
          bar.scale.y = h; bar.position.y = h * 0.5;
        });
      } else if (action === 'neon_eq_tunnel') {
        tunnel.group.visible = true;
        tunnel.rings.forEach((r, i) => {
          const wave = Math.sin(t * 5.2 - i * 0.55) * 0.5 + 0.5;
          r.scale.setScalar(0.92 + b * 0.24 * wave);
          r.position.z = (((-i * 1.65 + (t * 2.6) % 1.65) + 16.5) % 16.5) - 12;
        });
      } else if (action === 'car_bass_trunk') {
        bassCar.group.visible = true;
        bassCar.bodyMat.color.set(carColor || '#1e293b');
        bassCar.subs.forEach(({ ring, cone }) => {
          cone.position.z = -0.44 + b * 0.11;
          ring.scale.setScalar(1 + b * 0.18);
        });
        bassCar.eq.forEach((bar, i) => {
          const h = Math.max(0.08, (s8?.[i] ?? b) * 0.42);
          bar.scale.y = h / 0.25; bar.position.y = 1.05 + h * 0.5;
        });
      }
    },
    dispose: () => { all.forEach(disposeObject3D); },
  };
}
