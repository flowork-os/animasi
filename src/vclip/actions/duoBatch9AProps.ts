import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface DuoBatch9APropsHost {
  update: (action: VClipAction, anchors: VClipStageAnchors, t: number, propColor?: string, carColor?: string) => void;
  dispose: () => void;
}

function buildFerrisKit() {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.4, roughness: 0.45 });
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.12, 10, 32), frameMat);
  rim.position.set(0, 2.35, -1.35); rim.rotation.y = Math.PI * 0.5;
  const gondola = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.12, 1.46), frameMat);
  const bench = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 1.16), frameMat);
  bench.position.set(-0.02, 0.24, 0);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.88, 1.38), new THREE.MeshPhysicalMaterial({ color: '#bae6fd', transparent: true, opacity: 0.22 }));
  glass.position.y = 1.0;
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.08, 1.52), frameMat);
  roof.position.y = 1.96;
  const bulbs = [0, 1, 2, 3].map((i) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: i % 2 ? '#fde047' : '#f472b6' }));
    b.position.set(i < 2 ? -0.52 : 0.52, 2.02, i % 2 ? -0.62 : 0.62);
    return b;
  });
  gondola.add(floor, bench, glass, roof, ...bulbs);
  g.add(rim, gondola);
  return { group: g, rim, gondola, frameMat };
}

function buildCoasterKit() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#ef4444', metalness: 0.35, roughness: 0.35 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.3 });
  const railL = new THREE.Mesh(new THREE.BoxGeometry(14, 0.12, 0.12), railMat); railL.position.set(0, 0.48, -0.46);
  const railR = railL.clone(); railR.position.z = 0.46;
  const cart = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.55, 1.05), bodyMat); base.position.y = 0.48;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.92), railMat); bar.position.set(-0.28, 0.95, 0);
  cart.add(base, bar);
  g.add(railL, railR, cart);
  return { group: g, cart, bodyMat };
}

function buildCarouselKit() {
  const g = new THREE.Group();
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.45 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.75, roughness: 0.25 });
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.9, 0.25, 24), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.6 }));
  deck.position.y = 0.12;
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(2.05, 0.95, 16), canopyMat);
  canopy.position.y = 2.65;
  const spin = new THREE.Group();
  const poles = [0, 1].map((i) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.35, 8), goldMat);
    p.position.set(i === 0 ? 0.92 : -0.92, 1.25, 0);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.68), canopyMat);
    seat.position.set(i === 0 ? 0.92 : -0.92, 0.62, 0);
    spin.add(p, seat);
    return seat;
  });
  g.add(deck, canopy, spin);
  return { group: g, spin, poles, canopyMat };
}

function buildBalloonKit() {
  const g = new THREE.Group();
  const envMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.55 });
  const basketMat = new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.85 });
  const basket = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.85, 1.15), basketMat); basket.position.y = 1.45;
  const env = new THREE.Mesh(new THREE.SphereGeometry(2.1, 20, 16), envMat); env.position.y = 5.65; env.scale.set(1, 1.2, 1);
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#d6d3d1', roughness: 0.8 });
  for (const [rx, rz] of [[-0.45,-0.45],[0.45,-0.45],[-0.45,0.45],[0.45,0.45]]) {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.7, 6), ropeMat);
    r.position.set(rx, 3.15, rz); g.add(r);
  }
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 8), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
  flame.position.y = 3.1;
  g.add(basket, env, flame);
  return { group: g, envMat, flame };
}

function buildTandemKit() {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#14b8a6', metalness: 0.45, roughness: 0.35 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.9 });
  const w1 = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.05, 8, 18), tireMat); w1.position.set(0, 0.34, -0.78); w1.rotation.y = Math.PI * 0.5;
  const w2 = w1.clone(); w2.position.z = 0.78;
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 1.65), frameMat); bar.position.set(0, 0.62, 0);
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.26), new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.85 }));
  basket.position.set(0, 0.88, -0.92);
  g.add(w1, w2, bar, basket);
  return { group: g, w1, w2, frameMat };
}

function buildFerryDeckKit() {
  const g = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.55, roughness: 0.35 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.14, 3.6), new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.8 }));
  deck.position.y = 0.05;
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.6), railMat); rail.position.set(0.55, 1.02, 0);
  const water = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.MeshBasicMaterial({ color: '#0ea5e9', transparent: true, opacity: 0.35, side: THREE.DoubleSide }));
  water.rotation.x = -Math.PI * 0.5; water.position.set(2.2, -0.15, 0);
  g.add(deck, rail, water);
  return { group: g, water };
}

function buildKiteKit() {
  const g = new THREE.Group();
  const kiteMat = new THREE.MeshStandardMaterial({ color: '#f43f5e', roughness: 0.45, side: THREE.DoubleSide });
  const kite = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.85, 4), kiteMat); kite.position.set(-1.6, 3.6, 0); kite.rotation.z = 0.45;
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.8, 6), new THREE.MeshBasicMaterial({ color: '#f8fafc' }));
  str.position.set(-0.8, 2.35, 0.2); str.rotation.z = 0.56;
  g.add(kite, str);
  return { group: g, kite, kiteMat };
}

export function createDuoBatch9AProps(root: THREE.Group): DuoBatch9APropsHost {
  const ferris = buildFerrisKit();
  const coaster = buildCoasterKit();
  const carousel = buildCarouselKit();
  const balloon = buildBalloonKit();
  const tandem = buildTandemKit();
  const ferry = buildFerryDeckKit();
  const kite = buildKiteKit();
  const all = [ferris.group, coaster.group, carousel.group, balloon.group, tandem.group, ferry.group, kite.group];
  root.add(...all);

  return {
    update: (action, anchors, t, propColor, carColor) => {
      for (const o of all) o.visible = false;
      const ax = anchors.actorOrigin.x;
      const sy = anchors.sidewalkY;

      if (action === 'duo_ferris_ride') {
        const ang = t * 0.24;
        ferris.frameMat.color.set(propColor || '#f59e0b');
        ferris.rim.rotation.x = ang;
        ferris.gondola.position.set(0, 1.45 + Math.sin(ang) * 0.95, 0);
        ferris.group.position.set(ax, sy, 0);
        ferris.group.visible = true;
      } else if (action === 'duo_roller_coaster') {
        coaster.bodyMat.color.set(carColor || '#ef4444');
        const wave = Math.sin(t * 1.45);
        coaster.cart.position.set(0, 0.72 + wave * 0.38, 0);
        coaster.cart.rotation.z = Math.cos(t * 1.45) * 0.22;
        coaster.group.position.set(ax, sy, 0);
        coaster.group.visible = true;
      } else if (action === 'duo_carousel') {
        carousel.canopyMat.color.set(propColor || '#ec4899');
        carousel.spin.rotation.y = t * 0.65;
        carousel.poles[0].position.y = 0.62 + Math.sin(t * 2.6) * 0.14;
        carousel.poles[1].position.y = 0.62 + Math.sin(t * 2.6 + Math.PI) * 0.14;
        carousel.group.position.set(ax, sy, 0);
        carousel.group.visible = true;
      } else if (action === 'duo_hot_air_balloon') {
        balloon.envMat.color.set(propColor || '#f97316');
        const bob = Math.sin(t * 0.85) * 0.16;
        balloon.flame.scale.setScalar(0.8 + Math.sin(t * 9) * 0.25);
        balloon.group.position.set(ax, sy + bob, 0);
        balloon.group.visible = true;
      } else if (action === 'duo_tandem_bike') {
        tandem.frameMat.color.set(propColor || '#14b8a6');
        tandem.w1.rotation.x = t * 8; tandem.w2.rotation.x = t * 8;
        tandem.group.position.set(ax, sy, 0);
        tandem.group.visible = true;
      } else if (action === 'duo_ferry_deck') {
        ferry.water.position.y = -0.15 + Math.sin(t * 1.2) * 0.05;
        ferry.group.position.set(ax, sy, 0);
        ferry.group.visible = true;
      } else if (action === 'duo_fly_kite') {
        kite.kiteMat.color.set(propColor || '#f43f5e');
        kite.kite.position.y = 3.6 + Math.sin(t * 2.2) * 0.22;
        kite.kite.rotation.z = 0.45 + Math.sin(t * 3.1) * 0.14;
        kite.group.position.set(ax, sy, 0);
        kite.group.visible = true;
      }
    },
    dispose: () => { all.forEach(disposeObject3D); },
  };
}
