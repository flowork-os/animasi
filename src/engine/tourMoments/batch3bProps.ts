import * as THREE from 'three';
import type { TourMomentSpec } from '../../sim/tourMoments/index.ts';
import { disposeBatch1Group, makeBatch1BannerTex, type Batch1PropHandle } from './batch1StageProps.ts';

function buildHideAndSeekPeekProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_hide_and_seek_peek';
  const textures: THREE.CanvasTexture[] = [];
  const choices = spec.choices ?? [];
  const hideIdx = Math.max(0, choices.findIndex((c) => c.isCorrect));

  const bushDark = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.78 });
  const bushLight = new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.72 });
  const bushes: THREE.Group[] = [];

  for (let i = 0; i < 3; i += 1) {
    const x = (i - 1) * 4.4;
    const bush = new THREE.Group();
    const center = new THREE.Mesh(new THREE.SphereGeometry(1.45, 14, 12), i === 1 ? bushLight : bushDark);
    center.scale.set(1.25, 0.92, 0.85);
    center.position.y = 1.1;
    center.castShadow = true;
    bush.add(center);

    for (const ox of [-0.95, 0.95]) {
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.95, 12, 10), bushLight);
      lobe.position.set(ox, 0.8, 0.12);
      bush.add(lobe);
    }

    const spotLabel = isId ? ['KIRI', 'TENGAH', 'KANAN'][i] : ['LEFT', 'CENTER', 'RIGHT'][i];
    const tagTex = makeBatch1BannerTex(spotLabel, '#14532d', '#fef08a');
    textures.push(tagTex);
    const tag = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.65), new THREE.MeshBasicMaterial({ map: tagTex, side: THREE.DoubleSide }));
    tag.position.set(0, 0.45, 1.35);
    bush.add(tag);

    bush.position.set(x, 0, -4.4);
    group.add(bush);
    bushes.push(bush);
  }

  // Peeking critter card that wiggles slightly and pops out on reveal
  const critterTex = makeBatch1BannerTex(spec.targetEmoji ?? '🐱', spec.colorHex ?? '#10b981', '#ffffff');
  textures.push(critterTex);
  const critter = new THREE.Mesh(
    new THREE.CircleGeometry(1.25, 24),
    new THREE.MeshBasicMaterial({ map: critterTex, side: THREE.DoubleSide }),
  );
  critter.position.set((hideIdx - 1) * 4.4, 1.2, -4.2);
  group.add(critter);

  const headTex = makeBatch1BannerTex(isId ? 'PETAK UMPET!' : 'HIDE & SEEK!', '#047857', '#fef08a');
  textures.push(headTex);
  const head = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.2), new THREE.MeshBasicMaterial({ map: headTex, side: THREE.DoubleSide }));
  head.position.set(0, 4.9, -4.4);
  group.add(head);

  let popProg = 0;
  return {
    group,
    update: (clockSec, phase, completed, dt) => {
      const counting = phase === 'peek_countdown';
      const revealed = phase === 'peek_reveal' || completed;
      popProg = revealed ? Math.min(1, popProg + dt * 2.8) : 0;

      bushes.forEach((b, idx) => {
        const rustle = counting && idx === hideIdx ? Math.sin(clockSec * 14) * 0.08 : 0;
        b.rotation.z = rustle;
        b.scale.setScalar(revealed && idx === hideIdx ? 1.08 : 1);
      });
      if (revealed) {
        critter.visible = true;
        critter.position.y = 1.6 + popProg * 2.1 + Math.abs(Math.sin(clockSec * 6)) * 0.25;
        critter.scale.setScalar(1.15);
      } else {
        critter.visible = counting && Math.sin(clockSec * 5.2) > 0.35;
        critter.position.y = 1.9 + Math.sin(clockSec * 5.2) * 0.3;
        critter.scale.setScalar(0.72);
      }
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

function buildSizeGateProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_size_gate';
  const textures: THREE.CanvasTexture[] = [];
  const choices = spec.choices ?? [];
  const dims = [
    { w: 2.2, h: 2.0, col: '#38bdf8' },
    { w: 3.4, h: 3.0, col: '#facc15' },
    { w: 4.8, h: 4.1, col: '#8b5cf6' },
  ];
  const archMats: THREE.MeshStandardMaterial[] = [];

  for (let i = 0; i < 3; i += 1) {
    const ch = choices[i];
    const d = dims[i];
    const x = (i - 1) * 5.1;
    const mat = new THREE.MeshStandardMaterial({ color: d.col, emissive: d.col, emissiveIntensity: 0.22, roughness: 0.3 });
    archMats.push(mat);

    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.45, d.h, 0.55), mat);
    postL.position.set(x - d.w / 2, d.h / 2, 0);
    group.add(postL);
    const postR = new THREE.Mesh(new THREE.BoxGeometry(0.45, d.h, 0.55), mat);
    postR.position.set(x + d.w / 2, d.h / 2, 0);
    group.add(postR);
    const top = new THREE.Mesh(new THREE.BoxGeometry(d.w + 0.5, 0.52, 0.65), mat);
    top.position.set(x, d.h + 0.15, 0);
    group.add(top);

    const label = ch ? (isId ? ch.labelId : ch.labelEn) : ['Small', 'Medium', 'Big'][i];
    const lTex = makeBatch1BannerTex(label.toUpperCase(), d.col, '#0f172a');
    textures.push(lTex);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(2.0, d.w), 0.72), new THREE.MeshBasicMaterial({ map: lTex, side: THREE.DoubleSide }));
    face.position.set(x, d.h + 0.9, 0);
    group.add(face);
  }

  const headTex = makeBatch1BannerTex(isId ? 'GERBANG UKURAN!' : 'SIZE GATE!', '#5b21b6', '#ffffff');
  textures.push(headTex);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.1), new THREE.MeshBasicMaterial({ map: headTex, side: THREE.DoubleSide }));
  banner.position.set(0, 6.2, 0);
  group.add(banner);

  return {
    group,
    update: (clockSec, phase, completed) => {
      const done = phase === 'size_done' || completed;
      archMats.forEach((mat, idx) => {
        const isWin = Boolean(choices[idx]?.isCorrect);
        if (done && isWin) {
          mat.color.set('#34d399');
          mat.emissive.set('#10b981');
          mat.emissiveIntensity = 1.9;
        } else if (done) {
          mat.emissiveIntensity = 0.05;
        } else {
          mat.emissiveIntensity = 0.25 + Math.sin(clockSec * 5 + idx) * 0.15;
        }
      });
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

function buildBallPitDropProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_ball_pit_drop';
  const textures: THREE.CanvasTexture[] = [];
  const accent = spec.colorHex ?? '#ec4899';
  const palette = [accent, '#38bdf8', '#facc15', '#22c55e', '#f97316', '#a855f7'];

  // Low road pit frame rails on left/right
  const railMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.35 });
  for (const sx of [-4.6, 4.6]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, 10.2), railMat);
    rail.position.set(sx, 0.36, 0);
    group.add(rail);
  }

  const balls: Array<{ mesh: THREE.Mesh; baseY: number; phaseOff: number }> = [];
  const sphereGeo = new THREE.SphereGeometry(0.46, 10, 8);
  for (let i = 0; i < 24; i += 1) {
    const col = palette[i % palette.length];
    const ball = new THREE.Mesh(sphereGeo, new THREE.MeshStandardMaterial({ color: col, roughness: 0.22 }));
    const colIdx = i % 6;
    const rowIdx = Math.floor(i / 6);
    const bx = (colIdx - 2.5) * 1.45 + ((rowIdx % 2) * 0.45 - 0.22);
    const bz = (rowIdx - 1.5) * 2.2;
    const baseY = 0.46 + (i % 3) * 0.14;
    ball.position.set(bx, baseY, bz);
    group.add(ball);
    balls.push({ mesh: ball, baseY, phaseOff: i * 0.73 });
  }

  // Overhead banner so the ball pit is obvious from far down the track
  for (const sx of [-4.6, 4.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.38, 5.2, 0.38), railMat);
    post.position.set(sx, 2.6, 0);
    group.add(post);
  }
  const bannerTex = makeBatch1BannerTex(isId ? 'HUJAN BOLA WARNA!' : 'BALL PIT DROP!', accent, '#ffffff');
  textures.push(bannerTex);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 1.3), new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide }));
  board.position.set(0, 5.1, 0);
  group.add(board);

  return {
    group,
    update: (clockSec, phase) => {
      const splashing = phase === 'ball_splashing';
      const amp = splashing ? 1.85 : 0.32;
      const spd = splashing ? 10.5 : 3.2;
      for (const b of balls) {
        b.mesh.position.y = b.baseY + Math.abs(Math.sin(clockSec * spd + b.phaseOff)) * amp;
      }
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

export function buildBatch3bProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle | null {
  if (spec.kind === 'hide_and_seek_peek') return buildHideAndSeekPeekProp(spec, isId);
  if (spec.kind === 'size_gate') return buildSizeGateProp(spec, isId);
  if (spec.kind === 'ball_pit_drop') return buildBallPitDropProp(spec, isId);
  return null;
}
