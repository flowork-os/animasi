import * as THREE from 'three';
import type { TourMomentSpec } from '../../sim/tourMoments/index.ts';
import { disposeBatch1Group, makeBatch1BannerTex, type Batch1PropHandle } from './batch1StageProps.ts';

function buildDrawbridgeBoatProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_drawbridge_boat';
  const textures: THREE.CanvasTexture[] = [];

  // Water strip crossing beneath the drawbridge
  const water = new THREE.Mesh(
    new THREE.BoxGeometry(20, 0.14, 7.6),
    new THREE.MeshStandardMaterial({ color: '#0ea5e9', emissive: '#0284c7', emissiveIntensity: 0.2, roughness: 0.18 }),
  );
  water.position.y = 0.04;
  group.add(water);

  // Twin hinged bridge leaves (front & back along Z)
  const deckMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.5 });
  const leafA = new THREE.Group();
  leafA.position.set(0, 0.26, -3.6);
  const deckA = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.34, 3.6), deckMat);
  deckA.position.set(0, 0, 1.8);
  leafA.add(deckA);
  group.add(leafA);

  const leafB = new THREE.Group();
  leafB.position.set(0, 0.26, 3.6);
  const deckB = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.34, 3.6), deckMat);
  deckB.position.set(0, 0, -1.8);
  leafB.add(deckB);
  group.add(leafB);

  // Side control towers
  const towerMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.38 });
  for (const sx of [-4.4, 4.4]) {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(1.1, 4.6, 1.3), towerMat);
    tower.position.set(sx, 2.3, 3.6);
    group.add(tower);
  }

  // Passing boat gliding along X across the water gap
  const boat = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.85, 1.8), new THREE.MeshStandardMaterial({ color: spec.colorHex ?? '#0284c7', roughness: 0.28 }));
  hull.position.y = 0.5;
  boat.add(hull);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.0, 1.25), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.32 }));
  cabin.position.set(-0.2, 1.4, 0);
  boat.add(cabin);
  const mast = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.4, 0.16), new THREE.MeshStandardMaterial({ color: '#78350f' }));
  mast.position.set(0.85, 2.0, 0);
  boat.add(mast);
  const sail = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.6), new THREE.MeshBasicMaterial({ color: '#fef08a', side: THREE.DoubleSide }));
  sail.position.set(0.15, 2.2, 0.05);
  boat.add(sail);
  boat.position.set(-12, 0.1, 0);
  group.add(boat);

  const bannerTex = makeBatch1BannerTex(`${spec.targetEmoji ?? '⛵'} ${isId ? 'JEMBATAN ANGKAT' : 'DRAWBRIDGE'}`, '#0369a1', '#fef08a');
  textures.push(bannerTex);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 1.25), new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide }));
  board.position.set(0, 5.2, 3.6);
  group.add(board);

  let lift = 0;
  let boatProg = 0;
  return {
    group,
    update: (clockSec, phase, completed, dt) => {
      const opening = phase === 'drawbridge_open';
      const targetLift = opening ? 0.78 : 0;
      lift += (targetLift - lift) * Math.min(1, dt * 4.5);
      leafA.rotation.x = -lift;
      leafB.rotation.x = lift;

      if (opening) {
        boatProg = Math.min(1, boatProg + dt * 0.42);
      } else if (completed || phase === 'drawbridge_ready') {
        boatProg = 1;
      } else {
        boatProg = 0;
      }
      boat.visible = opening;
      boat.position.x = -11 + boatProg * 22;
      boat.position.y = 0.1 + Math.sin(clockSec * 5) * 0.08;
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

function buildSpeedBumpBounceProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_speed_bump_bounce';
  const textures: THREE.CanvasTexture[] = [];
  const count = spec.plankCount ?? 4;
  const rainbow = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6'];
  const bumps: THREE.Mesh[] = [];

  for (let i = 0; i < count; i += 1) {
    const col = rainbow[i % rainbow.length];
    const bump = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.48, 6.8, 14, 1, false, 0, Math.PI),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.25, roughness: 0.3 }),
    );
    bump.rotation.z = Math.PI / 2;
    const z = (i - (count - 1) / 2) * 3.1;
    bump.position.set(0, 0.02, z);
    group.add(bump);
    bumps.push(bump);
  }

  for (const sx of [-4.2, 4.2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.4, 0.32), new THREE.MeshStandardMaterial({ color: '#f97316' }));
    post.position.set(sx, 2.2, 0);
    group.add(post);
  }
  const bannerTex = makeBatch1BannerTex(isId ? `BOING! ${count} POLISI TIDUR` : `BOING! ${count} BUMPS`, '#ea580c', '#ffffff');
  textures.push(bannerTex);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 1.25), new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide }));
  sign.position.set(0, 4.4, 0);
  group.add(sign);

  return {
    group,
    update: (clockSec, phase) => {
      const bouncing = phase === 'bump_bouncing';
      bumps.forEach((b, idx) => {
        b.scale.set(bouncing ? 1.15 : 1, 1, bouncing ? 1.12 + Math.sin(clockSec * 12 - idx) * 0.14 : 1);
      });
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

function buildIceSlideDriftProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_ice_slide_drift';
  const textures: THREE.CanvasTexture[] = [];

  // Glossy icy drift lane
  const ice = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 0.12, 14.0),
    new THREE.MeshStandardMaterial({ color: '#bae6fd', emissive: '#38bdf8', emissiveIntensity: 0.25, roughness: 0.08, metalness: 0.2 }),
  );
  ice.position.y = 0.05;
  group.add(ice);

  // 6 giant bowling pins arranged across the ice exit edge
  const pinMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: spec.colorHex ?? '#ef4444', roughness: 0.28 });
  const pinCoords = [
    [-2.1, -3.5], [0, -3.5], [2.1, -3.5],
    [-1.1, -5.0], [1.1, -5.0],
    [0, -6.4],
  ];
  const pins: Array<{ grp: THREE.Group; baseX: number; baseZ: number; dir: number }> = [];
  pinCoords.forEach(([px, pz], idx) => {
    const grp = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 2.0, 12), pinMat);
    body.position.y = 1.0;
    grp.add(body);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.28, 12), stripeMat);
    neck.position.y = 1.45;
    grp.add(neck);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), pinMat);
    head.position.y = 2.15;
    grp.add(head);
    grp.position.set(px, 0.08, pz);
    group.add(grp);
    pins.push({ grp, baseX: px, baseZ: pz, dir: idx % 2 === 0 ? -1 : 1 });
  });

  const bannerTex = makeBatch1BannerTex(isId ? 'ZONA ES & BOWLING!' : 'ICE DRIFT STRIKE!', '#0284c7', '#e0f2fe');
  textures.push(bannerTex);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 1.25), new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide }));
  sign.position.set(0, 4.9, 0);
  group.add(sign);

  let fall = 0;
  return {
    group,
    update: (_clockSec, phase, completed, dt) => {
      const struck = phase === 'ice_done' || completed;
      fall = struck ? Math.min(1, fall + dt * 5.0) : 0;
      pins.forEach((p, idx) => {
        p.grp.rotation.z = p.dir * fall * (1.35 + (idx % 3) * 0.12);
        p.grp.rotation.x = -fall * 0.45;
        p.grp.position.set(p.baseX + p.dir * fall * 1.4, 0.08, p.baseZ - fall * 0.9);
      });
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

export function buildBatch3cProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle | null {
  if (spec.kind === 'drawbridge_boat') return buildDrawbridgeBoatProp(spec, isId);
  if (spec.kind === 'speed_bump_bounce') return buildSpeedBumpBounceProp(spec, isId);
  if (spec.kind === 'ice_slide_drift') return buildIceSlideDriftProp(spec, isId);
  return null;
}
