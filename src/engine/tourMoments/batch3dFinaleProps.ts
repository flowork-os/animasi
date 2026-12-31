import * as THREE from 'three';
import type { TourMomentSpec } from '../../sim/tourMoments/index.ts';
import { disposeBatch1Group, makeBatch1BannerTex, type Batch1PropHandle } from './batch1StageProps.ts';

function buildDeliveryDropoffProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_delivery_dropoff';
  const textures: THREE.CanvasTexture[] = [];
  const accent = spec.colorHex ?? '#14b8a6';

  // Cozy delivery house on the right side (+6.2 X)
  const house = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.2, 4.6), new THREE.MeshStandardMaterial({ color: '#fef9c3', roughness: 0.5 }));
  house.position.set(6.2, 1.6, 0);
  house.castShadow = true;
  group.add(house);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 2.2, 4), new THREE.MeshStandardMaterial({ color: accent, roughness: 0.38 }));
  roof.rotation.y = Math.PI / 4;
  roof.position.set(6.2, 4.2, 0);
  group.add(roof);

  // Sponsor-friendly front fence signboard
  const boardTex = makeBatch1BannerTex(`${spec.targetEmoji ?? '📦'} ${isId ? 'ANTAR PAKET' : 'DELIVERY'}`, '#0f766e', '#fef08a');
  textures.push(boardTex);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.15), new THREE.MeshBasicMaterial({ map: boardTex, side: THREE.DoubleSide }));
  board.position.set(6.2, 6.2, 0);
  group.add(board);

  // Gift package sliding from the lane edge onto the doorstep
  const gift = new THREE.Mesh(
    new THREE.BoxGeometry(1.3, 1.3, 1.3),
    new THREE.MeshStandardMaterial({ color: accent, emissive: accent, emissiveIntensity: 0.35, roughness: 0.28 }),
  );
  gift.position.set(2.2, 0.65, 0);
  group.add(gift);

  let drop = 0;
  return {
    group,
    update: (_clockSec, phase, completed, dt) => {
      if (phase === 'delivery_dropping') drop = Math.min(1, drop + dt * 0.55);
      else if (phase === 'delivery_done' || completed) drop = 1;
      else drop = 0;

      gift.position.x = 2.1 + drop * 1.9;
      gift.position.y = 0.65 + Math.sin(drop * Math.PI) * 1.4;
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

function buildBillboardFlythroughProp(_spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_billboard_flythrough';
  const textures: THREE.CanvasTexture[] = [];

  const frameMat = new THREE.MeshStandardMaterial({ color: '#4f46e5', emissive: '#4338ca', emissiveIntensity: 0.4, roughness: 0.25, metalness: 0.4 });
  for (const sx of [-5.8, 5.8]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.7, 6.8, 0.9), frameMat);
    pillar.position.set(sx, 3.4, 0);
    group.add(pillar);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(12.6, 2.2, 0.7), frameMat);
  beam.position.set(0, 6.6, 0);
  group.add(beam);

  const tex = makeBatch1BannerTex(isId ? '✨ GERBANG KILAU! ✨' : '✨ SHINE GATE! ✨', '#312e81', '#fef08a');
  textures.push(tex);
  for (const sz of [-0.4, 0.4]) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 1.85), new THREE.MeshBasicMaterial({ map: tex }));
    face.position.set(0, 6.6, sz);
    if (sz < 0) face.rotation.y = Math.PI;
    group.add(face);
  }

  // Sparkling glowing orbs lining both pillars
  const orbs: THREE.Mesh[] = [];
  const orbMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
  for (let i = 0; i < 6; i += 1) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), orbMat);
    orb.position.set(i % 2 === 0 ? -5.8 : 5.8, 1.5 + Math.floor(i / 2) * 1.9, 0.65);
    group.add(orb);
    orbs.push(orb);
  }

  return {
    group,
    update: (clockSec, phase) => {
      const flying = phase === 'billboard_flying';
      orbs.forEach((o, idx) => {
        const s = flying ? 1.45 + Math.sin(clockSec * 14 + idx) * 0.35 : 0.95 + Math.sin(clockSec * 4 + idx) * 0.15;
        o.scale.setScalar(s);
      });
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

export function buildBatch3dFinaleProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle | null {
  if (spec.kind === 'delivery_dropoff') return buildDeliveryDropoffProp(spec, isId);
  if (spec.kind === 'billboard_flythrough') return buildBillboardFlythroughProp(spec, isId);
  return null;
}
