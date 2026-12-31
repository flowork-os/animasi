import * as THREE from 'three';
import type { TourMomentSpec } from '../../sim/tourMoments/index.ts';
import { disposeBatch1Group, makeBatch1BannerTex, type Batch1PropHandle } from './batch1StageProps.ts';

export function buildRailCrossingProp(spec: TourMomentSpec): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_rail_crossing';
  const textures: THREE.CanvasTexture[] = [];
  const wagonsTotal = Math.max(3, Math.min(5, spec.wagonCount ?? 5));

  // Gravel track bed & twin steel rails crossing perpendicular (along X)
  const bed = new THREE.Mesh(
    new THREE.BoxGeometry(28, 0.14, 3.2),
    new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.95 }),
  );
  bed.position.y = 0.07;
  group.add(bed);

  const tieMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 });
  for (let i = -10; i <= 10; i += 1) {
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.12, 2.5), tieMat);
    tie.position.set(i * 1.25, 0.16, 0);
    group.add(tie);
  }
  const railMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.75, roughness: 0.25 });
  for (const rz of [-0.78, 0.78]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(28, 0.18, 0.18), railMat);
    rail.position.set(0, 0.24, rz);
    group.add(rail);
  }

  // Twin crossing posts & red/white striped barrier arms
  const arms: THREE.Group[] = [];
  const lamps: THREE.MeshStandardMaterial[] = [];
  for (const sx of [-5.2, 5.2]) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.22, 3.6, 10),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 }),
    );
    post.position.set(sx, 1.8, 2.1);
    group.add(post);

    const lampMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.2 });
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 10), lampMat);
    lamp.position.set(sx, 3.7, 2.1);
    group.add(lamp);
    lamps.push(lampMat);

    const armPivot = new THREE.Group();
    armPivot.position.set(sx, 1.55, 2.1);
    const dir = sx < 0 ? 1 : -1;
    for (let s = 0; s < 5; s += 1) {
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(0.95, 0.24, 0.22),
        new THREE.MeshStandardMaterial({ color: s % 2 === 0 ? '#ef4444' : '#f8fafc' }),
      );
      seg.position.set(dir * (0.5 + s * 0.96), 0, 0);
      armPivot.add(seg);
    }
    armPivot.rotation.z = sx < 0 ? 1.35 : -1.35;
    group.add(armPivot);
    arms.push(armPivot);
  }

  // Colorful miniature locomotive + numbered cargo wagons
  const train = new THREE.Group();
  const loco = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 2.1, 1.9),
    new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.32, metalness: 0.2 }),
  );
  loco.position.set(0, 1.38, 0);
  loco.castShadow = true;
  train.add(loco);
  const cab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 1.8), new THREE.MeshStandardMaterial({ color: '#facc15' }));
  cab.position.set(-0.7, 2.75, 0);
  train.add(cab);
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.35, 0.9, 10), new THREE.MeshStandardMaterial({ color: '#0f172a' }));
  chimney.position.set(0.95, 2.8, 0);
  train.add(chimney);

  const wColors = ['#3b82f6', '#22c55e', '#f59e0b', '#a855f7', '#06b6d4'];
  for (let i = 0; i < wagonsTotal; i += 1) {
    const tex = makeBatch1BannerTex(String(i + 1), wColors[i % wColors.length], '#ffffff');
    textures.push(tex);
    const car = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 1.65, 1.75),
      new THREE.MeshStandardMaterial({ color: wColors[i % wColors.length], roughness: 0.35 }),
    );
    car.position.set(-3.8 - i * 3.1, 1.15, 0);
    car.castShadow = true;
    train.add(car);
    for (const sz of [-0.9, 0.9]) {
      const badge = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.0), new THREE.MeshBasicMaterial({ map: tex }));
      badge.position.set(-3.8 - i * 3.1, 1.22, sz);
      if (sz < 0) badge.rotation.y = Math.PI;
      train.add(badge);
    }
  }
  train.position.set(-18, 0, 0);
  group.add(train);

  let trainProg = 0;

  return {
    group,
    update: (clockSec, phase, completed, dt) => {
      const passing = phase === 'rail_passing';
      const clear = phase === 'rail_clear' || completed;
      if (passing) trainProg = Math.min(1.15, trainProg + dt * 0.28);
      else if (clear) trainProg = Math.max(1.25, trainProg + dt * 0.25);
      else trainProg = 0;

      train.visible = passing;
      train.position.x = -12 + trainProg * 36;
      const targetAngle = passing ? 0 : 1.35;
      arms[0].rotation.z += (targetAngle - arms[0].rotation.z) * Math.min(1, dt * 6);
      arms[1].rotation.z += (-targetAngle - arms[1].rotation.z) * Math.min(1, dt * 6);
      lamps.forEach((lm, idx) => {
        lm.emissiveIntensity = passing ? (Math.sin(clockSec * 14 + idx * Math.PI) > 0 ? 2.6 : 0.2) : 0.12;
      });
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

export function buildJumpRampRingProp(_spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_jump_ramp_ring';
  const textures: THREE.CanvasTexture[] = [];

  // Stunt launch wedge ramp positioned facing approaching vehicle (+Z -> -Z)
  const rampGeo = new THREE.BoxGeometry(5.6, 1.4, 5.2);
  const rampMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.35, metalness: 0.15 });
  const ramp = new THREE.Mesh(rampGeo, rampMat);
  ramp.position.set(0, 0.32, 3.8);
  ramp.rotation.x = 0.24;
  ramp.castShadow = true;
  group.add(ramp);

  // Giant glowing golden hoop ring hovering over the route midpoint
  const ringMat = new THREE.MeshStandardMaterial({
    color: '#fde047', emissive: '#f59e0b', emissiveIntensity: 0.85, roughness: 0.2, metalness: 0.65,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.32, 14, 40), ringMat);
  ring.position.set(0, 4.35, -0.8);
  group.add(ring);

  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.35, 0.16, 10, 36),
    new THREE.MeshBasicMaterial({ color: '#38bdf8', fog: false }),
  );
  innerRing.position.set(0, 4.35, -0.8);
  group.add(innerRing);

  const signTex = makeBatch1BannerTex(isId ? 'LOMPAT!' : 'JUMP!', '#f59e0b', '#0f172a');
  textures.push(signTex);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
  sign.position.set(0, 8.8, -0.8);
  group.add(sign);

  return {
    group,
    update: (clockSec, phase, completed) => {
      const flying = phase === 'jump_airborne';
      const landed = phase === 'jump_landed' || completed;
      ring.rotation.z = clockSec * (flying ? 2.4 : 0.7);
      innerRing.rotation.z = -clockSec * (flying ? 3.0 : 1.0);
      ringMat.color.set(landed ? '#34d399' : '#fde047');
      ringMat.emissive.set(landed ? '#10b981' : '#f59e0b');
      ringMat.emissiveIntensity = flying ? 1.8 : 0.85;
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

export function buildTollGateCountProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_toll_gate_count';
  const textures: THREE.CanvasTexture[] = [];
  const totalCoins = Math.max(2, Math.min(5, spec.coinCount ?? 3));

  const pilMat = new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.35, metalness: 0.25 });
  for (const sx of [-4.6, 4.6]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(1.4, 5.4, 2.2), pilMat);
    pil.position.set(sx, 2.7, 0);
    pil.castShadow = true;
    group.add(pil);
  }
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(11.4, 1.25, 3.0),
    new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.3 }),
  );
  roof.position.set(0, 5.8, 0);
  roof.castShadow = true;
  group.add(roof);

  const label = isId ? 'GERBANG TOL' : 'TOLL GATE';
  const tex = makeBatch1BannerTex(label, '#047857', '#fef08a');
  textures.push(tex);
  const bMat = new THREE.MeshBasicMaterial({ map: tex });
  for (const sz of [-1.54, 1.54]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.1), bMat);
    sign.position.set(0, 5.8, sz);
    if (sz < 0) sign.rotation.y = Math.PI;
    group.add(sign);
  }

  const armPivot = new THREE.Group();
  armPivot.position.set(-4.0, 1.7, 0.9);
  const armBar = new THREE.Mesh(
    new THREE.BoxGeometry(7.8, 0.26, 0.26),
    new THREE.MeshStandardMaterial({ color: '#ef4444' }),
  );
  armBar.position.set(3.9, 0, 0);
  armPivot.add(armBar);
  group.add(armPivot);

  const coins: THREE.Mesh[] = [];
  const cGeo = new THREE.CylinderGeometry(0.68, 0.68, 0.18, 18);
  for (let i = 0; i < totalCoins; i += 1) {
    const cMat = new THREE.MeshStandardMaterial({
      color: '#facc15', emissive: '#f59e0b', emissiveIntensity: 0.55, metalness: 0.7, roughness: 0.2,
    });
    const coin = new THREE.Mesh(cGeo, cMat);
    coin.rotation.x = Math.PI / 2;
    coin.position.set((i - (totalCoins - 1) * 0.5) * 1.9, 3.65, 1.25);
    group.add(coin);
    coins.push(coin);
  }

  return {
    group,
    update: (clockSec, phase, completed, dt) => {
      const open = phase === 'toll_open' || completed;
      const targetRot = open ? 1.38 : 0;
      armPivot.rotation.z += (targetRot - armPivot.rotation.z) * Math.min(1, dt * 7);
      (armBar.material as THREE.MeshStandardMaterial).color.set(open ? '#34d399' : '#ef4444');
      coins.forEach((c, idx) => {
        c.rotation.z = clockSec * 2.8 + idx * 0.6;
        c.position.y = 3.65 + Math.sin(clockSec * 4 + idx) * 0.18 + (open ? 0.55 : 0);
        const mat = c.material as THREE.MeshStandardMaterial;
        mat.color.set(open ? '#34d399' : '#facc15');
        mat.emissive.set(open ? '#10b981' : '#f59e0b');
      });
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}
