import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface DuoBatch9BPropsHost {
  update: (action: VClipAction, anchors: VClipStageAnchors, t: number, lt: number, propColor?: string) => void;
  dispose: () => void;
}

function buildSnowPlayKit() {
  const g = new THREE.Group();
  const snow = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 });
  const mound = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), snow); mound.scale.set(1.2, 0.32, 1.4); mound.position.set(0.3, 0.12, 0);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), snow); body.position.set(0.55, 0.32, 0.42);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), snow); head.position.set(0.55, 0.68, 0.42);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), snow);
  g.add(mound, body, head, ball);
  return { group: g, ball };
}

function buildBbqKit() {
  const g = new THREE.Group();
  const grill = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.45, 0.46), new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.5, roughness: 0.55 }));
  grill.position.set(-0.35, 0.46, 0);
  const coal = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.38), new THREE.MeshBasicMaterial({ color: '#f97316' }));
  coal.position.set(-0.35, 0.71, 0);
  const smoke = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.35 }));
  smoke.position.set(-0.35, 1.05, 0);
  const chMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.8 });
  const c1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.36, 0.4), chMat); c1.position.set(0, 0.18, -0.72);
  const c2 = c1.clone(); c2.position.z = 0.72;
  g.add(grill, coal, smoke, c1, c2);
  return { group: g, smoke };
}

function buildClawKit() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.4 });
  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.88, 1.9, 1.1), bodyMat); cab.position.set(-0.92, 0.95, 0);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.85, 1.02), new THREE.MeshPhysicalMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.35 }));
  glass.position.set(-0.92, 1.38, 0);
  const claw = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 6), new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.8 }));
  const prize = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshStandardMaterial({ color: '#fde047', emissive: '#f59e0b', emissiveIntensity: 0.3 }));
  claw.position.set(-0.85, 1.68, 0); prize.position.set(-0.85, 1.08, 0);
  g.add(cab, glass, claw, prize);
  return { group: g, claw, prize, bodyMat };
}

function buildMarketKit() {
  const g = new THREE.Group();
  const tentMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.7 });
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.18, 2.8), tentMat); awning.position.set(-1.1, 2.3, 0);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.88, 2.5), new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.8 }));
  counter.position.set(-1.1, 0.44, 0);
  const lanternMat = new THREE.MeshBasicMaterial({ color: '#fbbf24' });
  for (const lz of [-0.95, -0.3, 0.3, 0.95]) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), lanternMat); l.position.set(-0.62, 2.08, lz); g.add(l);
  }
  const bagMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.8 });
  const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.12), bagMat); b1.position.set(0.12, 0.72, -0.44);
  const b2 = b1.clone(); b2.position.z = 0.44;
  g.add(awning, counter, b1, b2);
  return { group: g, tentMat };
}

function buildKaraokeKit() {
  const g = new THREE.Group();
  const screen = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 1.85), new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 1.1 }));
  screen.position.set(-1.6, 1.65, 0);
  const micMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.7, roughness: 0.3 });
  const m1 = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.25, 8), micMat); m1.position.set(-0.35, 0.65, -0.44);
  const m2 = m1.clone(); m2.position.z = 0.44;
  const spotMat = new THREE.MeshBasicMaterial({ color: '#f472b6', transparent: true, opacity: 0.22, side: THREE.DoubleSide });
  const spot = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.2, 16, 1, true), spotMat); spot.position.set(0, 1.8, 0);
  g.add(screen, m1, m2, spot);
  return { group: g, spotMat };
}

function buildSkateKit() {
  const g = new THREE.Group();
  const deckMat = new THREE.MeshStandardMaterial({ color: '#6366f1', roughness: 0.45 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
  const makeBoard = (z: number) => {
    const b = new THREE.Group();
    const deck = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.78), deckMat); deck.position.y = 0.1;
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.28, 8), wheelMat); w.rotation.z = Math.PI * 0.5; w.position.set(0, 0.04, 0.24);
    const w2 = w.clone(); w2.position.z = -0.24;
    b.add(deck, w, w2); b.position.z = z;
    return b;
  };
  const b1 = makeBoard(-0.44); const b2 = makeBoard(0.44);
  g.add(b1, b2);
  return { group: g, b1, b2, deckMat };
}

export function createDuoBatch9BProps(root: THREE.Group): DuoBatch9BPropsHost {
  const snow = buildSnowPlayKit();
  const bbq = buildBbqKit();
  const claw = buildClawKit();
  const market = buildMarketKit();
  const karaoke = buildKaraokeKit();
  const skate = buildSkateKit();
  const all = [snow.group, bbq.group, claw.group, market.group, karaoke.group, skate.group];
  root.add(...all);

  return {
    update: (action, anchors, t, lt, propColor) => {
      for (const o of all) o.visible = false;
      const ax = anchors.actorOrigin.x;
      const sy = anchors.sidewalkY;

      if (action === 'duo_snow_play') {
        const p = (t * 0.9) % 1;
        snow.ball.position.set(0, 1.15 + Math.sin(p * Math.PI) * 0.45, -0.5 + p * 1.0);
        snow.group.position.set(ax, sy, 0);
        snow.group.visible = true;
      } else if (action === 'duo_night_bbq') {
        bbq.smoke.position.y = 0.9 + (t * 0.45) % 0.7;
        bbq.group.position.set(ax, sy, 0);
        bbq.group.visible = true;
      } else if (action === 'duo_claw_machine') {
        claw.bodyMat.color.set(propColor || '#ec4899');
        const down = Math.min(1, Math.max(0, (lt - 0.35) / 0.85));
        const lift = Math.min(1, Math.max(0, (lt - 1.35) / 0.95));
        const y = 1.68 - down * 0.52 + lift * 0.52;
        claw.claw.position.y = y;
        claw.prize.position.y = lift > 0 ? y - 0.14 : 1.08;
        claw.group.position.set(ax, sy, 0);
        claw.group.visible = true;
      } else if (action === 'duo_night_market') {
        market.tentMat.color.set(propColor || '#dc2626');
        market.group.position.set(ax, sy, 0);
        market.group.visible = true;
      } else if (action === 'duo_karaoke') {
        karaoke.spotMat.color.set(propColor || '#f472b6');
        karaoke.group.position.set(ax, sy, 0);
        karaoke.group.visible = true;
      } else if (action === 'duo_skating_pair') {
        skate.deckMat.color.set(propColor || '#6366f1');
        skate.b1.rotation.y = Math.sin(t * 2.4) * 0.14;
        skate.b2.rotation.y = Math.sin(t * 2.4) * 0.14;
        skate.group.position.set(ax, sy, 0);
        skate.group.visible = true;
      }
    },
    dispose: () => { all.forEach(disposeObject3D); },
  };
}
