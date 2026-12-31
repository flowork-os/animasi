import * as THREE from 'three';
import type { TourMomentSpec } from '../../sim/tourMoments/index.ts';
import { disposeBatch1Group, makeBatch1BannerTex, type Batch1PropHandle } from './batch1StageProps.ts';

function buildMagnetCollectProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_magnet_collect';
  const textures: THREE.CanvasTexture[] = [];

  // Overhead horseshoe magnet arch
  const redMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#dc2626', emissiveIntensity: 0.25, roughness: 0.28 });
  const tipMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.65, roughness: 0.22 });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.42, 10, 24, Math.PI), redMat);
  arch.position.y = 2.6;
  group.add(arch);
  for (const sx of [-4.4, 4.4]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.2, 12), redMat);
    leg.position.set(sx, 1.5, 0);
    group.add(leg);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.65, 12), tipMat);
    tip.position.set(sx, 0.35, 0);
    group.add(tip);
  }

  // 5 floating golden stars/coins on road edges pulled inward toward vehicle center
  const count = spec.plankCount ?? 5;
  const starMat = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#eab308', emissiveIntensity: 0.55, metalness: 0.5, roughness: 0.22 });
  const stars: Array<{ mesh: THREE.Mesh; startX: number; z: number }> = [];
  for (let i = 0; i < count; i += 1) {
    const mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), starMat);
    const startX = i % 2 === 0 ? -4.2 : 4.2;
    const z = (i - (count - 1) / 2) * 2.1;
    mesh.position.set(startX, 1.45, z);
    group.add(mesh);
    stars.push({ mesh, startX, z });
  }

  const tex = makeBatch1BannerTex(isId ? 'MAGNET BINTANG!' : 'MAGNET COLLECT!', '#a16207', '#fef08a');
  textures.push(tex);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 1.15), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  sign.position.set(0, 7.6, 0);
  group.add(sign);

  let pull = 0;
  return {
    group,
    update: (clockSec, phase, completed, dt) => {
      if (phase === 'magnet_active') pull = Math.min(1, pull + dt * 0.42);
      else if (phase === 'magnet_done' || completed) pull = 1;
      else pull = 0;

      stars.forEach((s, idx) => {
        const localPull = Math.min(1, Math.max(0, pull * 1.4 - idx * 0.14));
        s.mesh.visible = localPull < 0.98;
        s.mesh.position.x = s.startX * (1 - localPull);
        s.mesh.position.y = 1.45 + Math.sin(clockSec * 5 + idx) * 0.25 + localPull * 0.85;
        s.mesh.rotation.y = clockSec * 3.5 + idx;
      });
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

function buildFallingBoulderProp(_spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_falling_boulder_dodge';
  const textures: THREE.CanvasTexture[] = [];

  const boulder = new THREE.Mesh(
    new THREE.DodecahedronGeometry(1.9, 1),
    new THREE.MeshStandardMaterial({ color: '#78716c', roughness: 0.86 }),
  );
  boulder.position.set(-10, 1.9, -1.5);
  boulder.castShadow = true;
  group.add(boulder);

  const warnTex = makeBatch1BannerTex(isId ? 'AWAS BOLA BATU!' : 'BOULDER DODGE!', '#57534e', '#fde047');
  textures.push(warnTex);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.8, 1.2), new THREE.MeshBasicMaterial({ map: warnTex, side: THREE.DoubleSide }));
  sign.position.set(0, 5.2, -3.5);
  group.add(sign);

  let roll = 0;
  return {
    group,
    update: (_clockSec, phase, completed, dt) => {
      if (phase === 'boulder_rolling') roll = Math.min(1, roll + dt * 0.48);
      else if (phase === 'boulder_done' || completed) roll = 1;
      else roll = 0;

      boulder.position.x = -11 + roll * 22;
      boulder.rotation.z = -roll * Math.PI * 3.5;
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

function buildRocketCountdownProp(_spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_rocket_countdown';
  const textures: THREE.CanvasTexture[] = [];

  // Launch pad beside the road (-5.2 X)
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 0.5, 18), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 }));
  pad.position.set(-5.2, 0.25, -1.2);
  group.add(pad);

  const rocket = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.15, 5.2, 16), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.28 }));
  body.position.y = 3.1;
  rocket.add(body);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.95, 2.2, 16), new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.25 }));
  nose.position.y = 6.8;
  rocket.add(nose);
  for (let i = 0; i < 3; i += 1) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.8, 1.1), new THREE.MeshStandardMaterial({ color: '#ef4444' }));
    const a = (i * Math.PI * 2) / 3;
    fin.position.set(Math.sin(a) * 1.15, 1.3, Math.cos(a) * 1.15);
    fin.rotation.y = a;
    rocket.add(fin);
  }
  const flame = new THREE.Mesh(
    new THREE.ConeGeometry(0.9, 2.6, 12),
    new THREE.MeshBasicMaterial({ color: '#facc15' }),
  );
  flame.rotation.x = Math.PI;
  flame.position.y = -0.6;
  flame.visible = false;
  rocket.add(flame);
  rocket.position.set(-5.2, 0.5, -1.2);
  group.add(rocket);

  const tex = makeBatch1BannerTex(isId ? 'PELUNCURAN ROKET!' : 'ROCKET LAUNCH!', '#b91c1c', '#fef08a');
  textures.push(tex);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 1.2), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }));
  sign.position.set(-5.2, 9.2, -1.2);
  group.add(sign);

  let lift = 0;
  return {
    group,
    update: (clockSec, phase, completed, dt) => {
      const counting = phase === 'rocket_counting';
      const launched = phase === 'rocket_launched' || completed;
      if (launched) lift = Math.min(28, lift + dt * 16.5);
      else lift = 0;

      flame.visible = counting || launched;
      flame.scale.setScalar(launched ? 1.4 + Math.sin(clockSec * 30) * 0.25 : 0.75 + Math.sin(clockSec * 18) * 0.15);
      rocket.position.y = 0.5 + lift;
      rocket.position.x = -5.2 + (counting ? Math.sin(clockSec * 42) * 0.1 : 0);
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

export function buildBatch3dProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle | null {
  if (spec.kind === 'magnet_collect') return buildMagnetCollectProp(spec, isId);
  if (spec.kind === 'falling_boulder_dodge') return buildFallingBoulderProp(spec, isId);
  if (spec.kind === 'rocket_countdown') return buildRocketCountdownProp(spec, isId);
  return null;
}
