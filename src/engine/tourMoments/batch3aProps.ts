import * as THREE from 'three';
import type { TourMomentSpec } from '../../sim/tourMoments/index.ts';
import { disposeBatch1Group, makeBatch1BannerTex, type Batch1PropHandle } from './batch1StageProps.ts';

export function buildMysteryBoxSmashProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_mystery_box_smash';
  const textures: THREE.CanvasTexture[] = [];
  const winIdx = Math.max(0, (spec.choices ?? []).findIndex((c) => c.isCorrect));
  const boxColors = ['#f43f5e', '#3b82f6', '#22c55e'];
  const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#eab308', emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.55 });

  const boxes: THREE.Group[] = [];
  for (let i = 0; i < 3; i += 1) {
    const bx = new THREE.Group();
    const isWin = i === winIdx;
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 2.1, 2.1),
      new THREE.MeshStandardMaterial({
        color: boxColors[i],
        emissive: isWin ? boxColors[i] : '#000000',
        emissiveIntensity: isWin ? 0.55 : 0,
        roughness: 0.28,
      }),
    );
    body.position.y = 1.05;
    body.castShadow = true;
    bx.add(body);
    const ribA = new THREE.Mesh(new THREE.BoxGeometry(2.18, 2.16, 0.34), goldMat);
    ribA.position.y = 1.05;
    bx.add(ribA);
    const ribB = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.16, 2.18), goldMat);
    ribB.position.y = 1.05;
    bx.add(ribB);
    const lid = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.35, 2.3), goldMat);
    lid.position.y = 2.25;
    bx.add(lid);
    bx.position.set((i - 1) * 3.8, 0, 0);
    group.add(bx);
    boxes.push(bx);
  }

  // Rising golden surprise reward emblem above the winning gift box
  const rewardTex = makeBatch1BannerTex(spec.targetEmoji ?? '⭐', spec.colorHex ?? '#facc15', '#0f172a');
  textures.push(rewardTex);
  const reward = new THREE.Mesh(
    new THREE.CircleGeometry(1.45, 24),
    new THREE.MeshBasicMaterial({ map: rewardTex, side: THREE.DoubleSide }),
  );
  reward.position.set((winIdx - 1) * 3.8, 1.5, 0);
  reward.visible = false;
  group.add(reward);

  const bannerTex = makeBatch1BannerTex(isId ? 'KOTAK MISTERI!' : 'MYSTERY BOX!', '#9f1239', '#fef08a');
  textures.push(bannerTex);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.1), new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide }));
  sign.position.set(0, 4.6, 0);
  group.add(sign);

  let popProg = 0;

  return {
    group,
    update: (clockSec, phase, completed, dt) => {
      const revealed = phase === 'mbox_reveal' || completed;
      if (revealed) popProg = Math.min(1, popProg + dt * 2.2);
      else popProg = 0;

      boxes.forEach((bx, idx) => {
        if (idx === winIdx) {
          bx.position.y = revealed ? Math.sin(popProg * Math.PI) * 1.4 : Math.sin(clockSec * 5) * 0.14;
          bx.scale.setScalar(revealed ? Math.max(0.2, 1 - popProg * 0.65) : 1 + Math.sin(clockSec * 6) * 0.05);
        } else {
          bx.position.y = 0;
          bx.scale.setScalar(revealed ? 0.8 : 1);
        }
      });
      reward.visible = revealed;
      reward.position.y = 1.8 + popProg * 2.6 + Math.sin(clockSec * 4) * 0.12;
      reward.rotation.y = clockSec * 1.8;
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

export function buildSpotTheImpostorProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_spot_the_impostor';
  const textures: THREE.CanvasTexture[] = [];
  const choices = spec.choices ?? [];

  // Stage platform tucked behind/beside route so vehicles stop cleanly to inspect all 4 pedestals
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 0.45, 3.2),
    new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.45 }),
  );
  deck.position.set(0, 0.22, -4.6);
  group.add(deck);

  const items: Array<{ mesh: THREE.Mesh; ring: THREE.MeshStandardMaterial; isOdd: boolean }> = [];
  for (let i = 0; i < 4; i += 1) {
    const ch = choices[i];
    const x = (i - 1.5) * 2.8;
    const isOdd = Boolean(ch?.isCorrect);
    const colHex = ch?.colorHex ?? '#38bdf8';

    const ringMat = new THREE.MeshStandardMaterial({ color: colHex, emissive: colHex, emissiveIntensity: 0.35 });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.18, 0.9, 18), ringMat);
    ped.position.set(x, 0.85, -4.6);
    group.add(ped);

    const iconTex = makeBatch1BannerTex(ch?.emoji ?? (isOdd ? '!' : '●'), colHex, '#ffffff');
    textures.push(iconTex);
    const disc = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 1.85, 0.36),
      new THREE.MeshStandardMaterial({ map: iconTex, roughness: 0.3 }),
    );
    disc.position.set(x, 2.55, -4.6);
    group.add(disc);
    items.push({ mesh: disc, ring: ringMat, isOdd });
  }

  const headTex = makeBatch1BannerTex(isId ? 'CARI YANG BEDA!' : 'SPOT THE ODD ONE!', '#0e7490', '#ffffff');
  textures.push(headTex);
  const head = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.2), new THREE.MeshBasicMaterial({ map: headTex, side: THREE.DoubleSide }));
  head.position.set(0, 4.9, -4.6);
  group.add(head);

  return {
    group,
    update: (clockSec, phase, completed) => {
      const reveal = phase === 'impostor_reveal' || completed;
      items.forEach((it, idx) => {
        const bounce = reveal && it.isOdd ? 0.55 + Math.abs(Math.sin(clockSec * 7)) * 0.45 : Math.sin(clockSec * 3 + idx) * 0.1;
        it.mesh.position.y = 2.55 + bounce;
        it.mesh.scale.setScalar(reveal && it.isOdd ? 1.28 : reveal ? 0.82 : 1);
        it.ring.emissiveIntensity = reveal ? (it.isOdd ? 2.6 : 0.08) : 0.35 + Math.sin(clockSec * 4 + idx) * 0.15;
      });
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

export function buildDriveThruOrderProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_drive_thru_order';
  const textures: THREE.CanvasTexture[] = [];

  const wallMat = new THREE.MeshStandardMaterial({ color: '#fff7ed', roughness: 0.45 });
  const orangeMat = new THREE.MeshStandardMaterial({ color: '#ea580c', roughness: 0.32 });

  // Kiosk booth on the side of the road (-6.2 X) so the lane stays clear
  const booth = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.8, 5.8), wallMat);
  booth.position.set(-6.2, 1.9, 0);
  booth.castShadow = true;
  group.add(booth);

  const win = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.5, 2.8), new THREE.MeshStandardMaterial({ color: '#0ea5e9', emissive: '#0284c7', emissiveIntensity: 0.25 }));
  win.position.set(-4.26, 2.0, 0);
  group.add(win);

  const awning = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.35, 6.2), orangeMat);
  awning.position.set(-3.8, 3.45, 0);
  awning.rotation.z = -0.22;
  group.add(awning);

  // Overhead sponsorship-friendly menu billboard spanning the route!
  const archPost = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.6, 0.55), orangeMat);
  archPost.position.set(4.8, 2.8, 0);
  group.add(archPost);
  const menuTex = makeBatch1BannerTex(`${spec.targetEmoji ?? '🍔'} ${isId ? 'DRIVE-THRU' : 'DRIVE-THRU'}`, '#c2410c', '#fef08a');
  textures.push(menuTex);
  const menuMat = new THREE.MeshBasicMaterial({ map: menuTex });
  const board = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.45, 0.5), orangeMat);
  board.position.set(-0.4, 5.5, 0);
  group.add(board);
  for (const sz of [-0.28, 0.28]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(10.2, 1.25), menuMat);
    face.position.set(-0.4, 5.5, sz);
    if (sz < 0) face.rotation.y = Math.PI;
    group.add(face);
  }

  // 3 glowing order tray lamps on the side counter
  const lamps: THREE.MeshStandardMaterial[] = [];
  for (let i = 0; i < 3; i += 1) {
    const lm = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#f59e0b', emissiveIntensity: 0.35 });
    const tray = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10), lm);
    tray.position.set(-4.0, 1.15, (i - 1) * 1.1);
    group.add(tray);
    lamps.push(lm);
  }

  return {
    group,
    update: (clockSec, phase, completed) => {
      const ordering = phase === 'drive_thru_ordering';
      const done = phase === 'drive_thru_done' || completed;
      lamps.forEach((lm, idx) => {
        if (done) { lm.color.set('#34d399'); lm.emissive.set('#10b981'); lm.emissiveIntensity = 2.0; }
        else if (ordering) { lm.color.set('#facc15'); lm.emissive.set('#f59e0b'); lm.emissiveIntensity = Math.sin(clockSec * 10 - idx * 1.2) > 0 ? 2.2 : 0.3; }
        else { lm.emissiveIntensity = 0.25; }
      });
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}
