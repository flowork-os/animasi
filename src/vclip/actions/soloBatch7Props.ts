import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface SoloBatch7PropsHost {
  update: (action: VClipAction, timeSec: number, lt: number, propColor: string | undefined, hasHand: boolean, localHand: THREE.Vector3) => boolean;
  dispose: () => void;
}

function buildPierKit(): { group: THREE.Group; capMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#6b4423', roughness: 0.82 });
  const darkWood = new THREE.MeshStandardMaterial({ color: '#472c16', roughness: 0.86 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.45 });
  for (let i = 0; i < 6; i++) {
    const plank = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.06, 0.24), i % 2 === 0 ? wood : darkWood);
    plank.position.set(0, 0.03, -0.45 + i * 0.28);
    group.add(plank);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.07, 0.07), wood);
  rail.position.set(0, 0.92, 0.95);
  for (const px of [-0.82, 0.82]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.10, 1.0, 0.10), darkWood);
    post.position.set(px, 0.50, 0.95);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.06, 0.13), capMat);
    cap.position.set(px, 1.02, 0.95);
    group.add(post, cap);
  }
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 2.8),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.34, side: THREE.DoubleSide }),
  );
  water.rotation.x = -Math.PI * 0.5;
  water.position.set(0, 0.015, 2.3);
  group.add(rail, water);
  return { group, capMat };
}

function buildDiaryKit(): { book: THREE.Group; coverMat: THREE.MeshStandardMaterial; torn: THREE.Mesh; scraps: THREE.Mesh[] } {
  const book = new THREE.Group();
  const coverMat = new THREE.MeshStandardMaterial({ color: '#9f1239', roughness: 0.65 });
  const pageMat = new THREE.MeshStandardMaterial({ color: '#fef9e7', roughness: 0.86, side: THREE.DoubleSide });
  const coverL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.025), coverMat);
  coverL.position.set(-0.11, 0, 0); coverL.rotation.y = 0.24;
  const coverR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.025), coverMat);
  coverR.position.set(0.11, 0, 0); coverR.rotation.y = -0.24;
  const pageL = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.25, 0.015), pageMat);
  pageL.position.set(-0.10, 0, 0.016); pageL.rotation.y = 0.24;
  const pageR = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.25, 0.015), pageMat);
  pageR.position.set(0.10, 0, 0.016); pageR.rotation.y = -0.24;
  book.add(coverL, coverR, pageL, pageR);

  const torn = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.01), pageMat);
  const scraps = [0, 1, 2, 3].map(() => new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.008), pageMat));
  return { book, coverMat, torn, scraps };
}

function buildTracksKit(): THREE.Group {
  const g = new THREE.Group();
  const railMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.72, roughness: 0.35 });
  const tieMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.9 });
  for (const rx of [-0.42, 0.42]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 4.6), railMat);
    rail.position.set(rx, 0.055, 0);
    g.add(rail);
  }
  for (let i = 0; i < 9; i++) {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.04, 0.14), tieMat);
    tie.position.set(0, 0.02, -2.0 + i * 0.5);
    g.add(tie);
  }
  return g;
}

function buildSandKit(): { group: THREE.Group; puffs: THREE.Mesh[] } {
  const group = new THREE.Group();
  const sandMat = new THREE.MeshStandardMaterial({ color: '#e6c280', roughness: 0.95 });
  const patch = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.25, 0.04, 18), sandMat);
  patch.position.y = 0.02;
  const puffMat = new THREE.MeshBasicMaterial({ color: '#f3e1b6', transparent: true, opacity: 0.65 });
  const puffs = [0, 1, 2, 3, 4].map(() => {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 6), puffMat);
    group.add(p);
    return p;
  });
  group.add(patch);
  return { group, puffs };
}

function buildCurtainKit(): { group: THREE.Group; curMat: THREE.MeshStandardMaterial; left: THREE.Mesh; right: THREE.Mesh; glow: THREE.MeshBasicMaterial } {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 });
  const curMat = new THREE.MeshStandardMaterial({ color: '#f472b6', roughness: 0.78 });
  const glow = new THREE.MeshBasicMaterial({ color: '#fef08a', transparent: true, opacity: 0.92, side: THREE.DoubleSide });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 1.85), glow);
  pane.position.set(0, 1.15, -0.50);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.1, 0.14), frameMat); top.position.set(0, 2.08, -0.46);
  const bot = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.1, 0.14), frameMat); bot.position.set(0, 0.22, -0.46);
  const lBar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.96, 0.14), frameMat); lBar.position.set(-0.76, 1.15, -0.46);
  const rBar = lBar.clone(); rBar.position.x = 0.76;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.85, 8), new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.7, roughness: 0.3 }));
  rod.rotation.z = Math.PI * 0.5; rod.position.set(0, 2.16, -0.42);
  const left = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.92, 0.06), curMat);
  left.position.set(-0.34, 1.15, -0.42);
  const right = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.92, 0.06), curMat);
  right.position.set(0.34, 1.15, -0.42);
  group.add(pane, top, bot, lBar, rBar, rod, left, right);
  return { group, curMat, left, right, glow };
}

/**
 * Modular Batch 7 solo-memory prop bundle: stand_pier, rip_diary, walk_tracks, kick_sand, open_curtain.
 */
export function createSoloBatch7Props(root: THREE.Group): SoloBatch7PropsHost {
  const pier = buildPierKit();
  const diary = buildDiaryKit();
  const tracks = buildTracksKit();
  const sand = buildSandKit();
  const curtain = buildCurtainKit();
  const objs: THREE.Object3D[] = [pier.group, diary.book, diary.torn, ...diary.scraps, tracks, sand.group, curtain.group];
  root.add(...objs);

  const update = (action: VClipAction, timeSec: number, lt: number, propColor: string | undefined, _hasHand: boolean, _localHand: THREE.Vector3): boolean => {
    for (const o of objs) o.visible = false;
    if (action === 'stand_pier') {
      pier.capMat.color.set(propColor || '#cbd5e1');
      pier.group.visible = true;
      return true;
    }
    if (action === 'rip_diary') {
      diary.coverMat.color.set(propColor || '#9f1239');
      diary.book.visible = true;
      diary.book.position.set(-0.08, 1.08, 0.36);
      diary.book.rotation.set(-0.3, 0.1, 0);
      const rip = Math.min(1, Math.max(0, (lt - 0.55) / 0.85));
      diary.torn.visible = rip > 0.02;
      diary.torn.position.set(0.14 + rip * 0.38, Math.max(0.03, 1.12 - rip * rip * 1.08), 0.38 + rip * 0.28);
      diary.torn.rotation.set(rip * 1.4, rip * 0.9, -rip * 0.8);
      diary.scraps.forEach((s, i) => {
        s.visible = rip > 0.15;
        const p = Math.min(1, Math.max(0, (lt - 0.72 - i * 0.06) / 0.9));
        s.position.set(0.08 + (i - 1.5) * 0.16 * p + Math.sin(p * 5 + i) * 0.05, Math.max(0.02, 1.06 - p * p * 1.04), 0.42 + p * (0.2 + i * 0.07));
        s.rotation.set(p * 2.1, i * 0.7 + p, p * 1.2);
      });
      return true;
    }
    if (action === 'walk_tracks') {
      tracks.visible = true;
      return true;
    }
    if (action === 'kick_sand') {
      sand.group.visible = true;
      sand.puffs.forEach((pf, i) => {
        const p = ((timeSec * 1.15 + i * 0.2) % 1);
        pf.position.set((i - 2) * 0.09, 0.06 + Math.sin(p * Math.PI) * 0.16, 0.28 + p * 0.52);
        pf.scale.setScalar(0.5 + (1 - p) * 0.8);
      });
      return true;
    }
    if (action === 'open_curtain') {
      curtain.curMat.color.set(propColor || '#f472b6');
      const open = Math.min(1, Math.max(0, (lt - 0.25) / 1.1));
      curtain.group.visible = true;
      curtain.left.position.x = -0.34 - open * 0.24;
      curtain.right.position.x = 0.34 + open * 0.24;
      curtain.left.scale.x = 1 - open * 0.42;
      curtain.right.scale.x = 1 - open * 0.42;
      curtain.glow.opacity = 0.32 + open * 0.64;
      return true;
    }
    return false;
  };

  return { update, dispose: () => { objs.forEach(disposeObject3D); } };
}
