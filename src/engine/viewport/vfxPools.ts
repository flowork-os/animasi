import * as THREE from 'three';
import { getEcoConfig } from '../../sim/edu.ts';
import type { QualityLevel } from '../../sim/types.ts';
import {
  createRainStreakTexture, createScorchTexture, createShockwaveTexture,
  createSkidTexture, createSmokeTexture,
} from '../realisticFx.ts';
import type { ParticleItem } from './types.ts';

export function createVfxPools(
  scene: THREE.Scene,
  getEcoArgs: () => { ecoMode: boolean; quality: QualityLevel },
) {
  const scorchTex = createScorchTexture();
  const skidTex = createSkidTexture();
  const shockwaveTex = createShockwaveTexture();
  const rainStreakTex = createRainStreakTexture();
  const softSnowTex = createSmokeTexture();

  const shockwaveMat = new THREE.MeshBasicMaterial({
    map: shockwaveTex, color: '#ffb870', side: THREE.DoubleSide, transparent: true,
    opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const shockwaveMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), shockwaveMat);
  shockwaveMesh.rotation.x = -Math.PI / 2;
  shockwaveMesh.visible = false;
  scene.add(shockwaveMesh);

  const fireLights = [
    new THREE.PointLight('#ff7b1a', 0, 22, 1.5),
    new THREE.PointLight('#ff5a14', 0, 22, 1.5),
  ];
  fireLights.forEach((l) => scene.add(l));

  const scorchGeo = new THREE.PlaneGeometry(5.8, 5.8);
  const scorchPool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; life: number }[] = [];
  for (let i = 0; i < 10; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: scorchTex, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false,
    });
    const mesh = new THREE.Mesh(scorchGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    scene.add(mesh);
    scorchPool.push({ mesh, mat, life: 0 });
  }

  const skidGeo = new THREE.PlaneGeometry(0.44, 1.68);
  const skidPool: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; life: number }[] = [];
  for (let i = 0; i < 44; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: skidTex, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false,
    });
    const mesh = new THREE.Mesh(skidGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    scene.add(mesh);
    skidPool.push({ mesh, mat, life: 0 });
  }

  const debrisGeo = new THREE.BoxGeometry(0.32, 0.22, 0.42);
  const debrisPool: {
    mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial;
    vel: THREE.Vector3; spin: THREE.Vector3; life: number;
  }[] = [];
  for (let i = 0; i < 24; i++) {
    const mat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.7, metalness: 0.4 });
    const mesh = new THREE.Mesh(debrisGeo, mat);
    mesh.visible = false;
    scene.add(mesh);
    debrisPool.push({ mesh, mat, vel: new THREE.Vector3(), spin: new THREE.Vector3(), life: 0 });
  }

  const brushRing = new THREE.Mesh(
    new THREE.RingGeometry(0.92, 1.0, 36),
    new THREE.MeshBasicMaterial({
      color: '#38bdf8', side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false,
    }),
  );
  brushRing.rotation.x = -Math.PI / 2;
  brushRing.visible = false;
  scene.add(brushRing);

  const tracksGroup = new THREE.Group();
  scene.add(tracksGroup);
  const ghostsGroup = new THREE.Group();
  scene.add(ghostsGroup);

  const particleGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
  const particles: ParticleItem[] = [];
  const MAX_PARTICLE_POOL = 90;
  for (let i = 0; i < MAX_PARTICLE_POOL; i++) {
    const pm = new THREE.Mesh(particleGeo, new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.55 }));
    pm.visible = false;
    scene.add(pm);
    particles.push({ mesh: pm, vel: new THREE.Vector3(), life: 0, maxLife: 1 });
  }
  let particleCursor = 0;
  const spawnBurst = (pos: THREE.Vector3, colorHex: string, count = 12) => {
    const args = getEcoArgs();
    const eco = getEcoConfig(args.ecoMode, args.quality);
    const scaledCount = Math.max(2, Math.round(count * eco.confettiScale));
    const cap = Math.min(particles.length, eco.maxParticles);
    for (let i = 0; i < scaledCount; i++) {
      const p = particles[particleCursor % cap];
      particleCursor++;
      p.mesh.position.set(pos.x, pos.y + 0.5, pos.z);
      (p.mesh.material as THREE.MeshStandardMaterial).color.set(colorHex);
      p.vel.set((Math.random() - 0.5) * 9.5, 3.5 + Math.random() * 6.5, (Math.random() - 0.5) * 9.5);
      p.life = 0;
      p.maxLife = 0.7 + Math.random() * 0.55;
      p.mesh.scale.setScalar(0.8 + Math.random() * 0.9);
      p.mesh.visible = true;
    }
  };

  const rainbowGroup = new THREE.Group();
  const rainbowMats: THREE.MeshBasicMaterial[] = [];
  const skyRainbowColors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#6366f1', '#a855f7'];
  skyRainbowColors.forEach((hex, idx) => {
    const rm = new THREE.MeshBasicMaterial({
      color: hex, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false,
    });
    rainbowMats.push(rm);
    rainbowGroup.add(new THREE.Mesh(new THREE.TorusGeometry(68 - idx * 2.2, 1.05, 8, 48, Math.PI), rm));
  });
  rainbowGroup.visible = false;
  scene.add(rainbowGroup);

  const partyState = { rainbowTimer: 0 };

  const bubbleGeo = new THREE.SphereGeometry(0.45, 10, 8);
  const bubbles: {
    mesh: THREE.Mesh; life: number; maxLife: number; vy: number;
    driftX: number; driftZ: number; phase: number;
  }[] = [];
  for (let i = 0; i < 28; i++) {
    const bm = new THREE.Mesh(
      bubbleGeo,
      new THREE.MeshBasicMaterial({
        color: i % 3 === 0 ? '#bae6fd' : i % 3 === 1 ? '#fbcfe8' : '#fef08a',
        transparent: true, opacity: 0.55, depthWrite: false,
      }),
    );
    bm.visible = false;
    scene.add(bm);
    bubbles.push({ mesh: bm, life: 0, maxLife: 3, vy: 2.5, driftX: 0, driftZ: 0, phase: i * 0.7 });
  }
  let bubbleCursor = 0;

  const triggerPartyEffects = (centerPos: THREE.Vector3, includeRainbow = true) => {
    const args = getEcoArgs();
    const eco = getEcoConfig(args.ecoMode, args.quality);
    if (includeRainbow) {
      partyState.rainbowTimer = 8.5;
      rainbowGroup.position.set(centerPos.x, 4, centerPos.z - 55);
      rainbowGroup.rotation.y = 0;
      rainbowGroup.visible = true;
    }
    const bCount = Math.min(bubbles.length, eco.bubbleCount);
    for (let i = 0; i < bCount; i++) {
      const b = bubbles[bubbleCursor % Math.max(1, eco.bubbleCount)];
      bubbleCursor++;
      b.mesh.position.set(
        centerPos.x + (Math.random() - 0.5) * 14,
        centerPos.y + 0.8 + Math.random() * 2.5,
        centerPos.z + (Math.random() - 0.5) * 14,
      );
      b.vy = 2.2 + Math.random() * 2.8;
      b.driftX = (Math.random() - 0.5) * 1.4;
      b.driftZ = (Math.random() - 0.5) * 1.4;
      b.life = 0;
      b.maxLife = 2.8 + Math.random() * 1.8;
      b.mesh.scale.setScalar(0.55 + Math.random() * 0.95);
      b.mesh.visible = true;
    }
    ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#ec4899', '#a855f7'].forEach((col, i) => {
      spawnBurst(new THREE.Vector3(centerPos.x + (i - 2.5) * 1.1, centerPos.y + 2.8, centerPos.z), col, 7);
    });
  };

  return {
    scorchTex, skidTex, shockwaveTex, rainStreakTex, softSnowTex,
    shockwaveMat, shockwaveMesh, fireLights, scorchPool, skidPool, debrisPool,
    brushRing, tracksGroup, ghostsGroup, particles, spawnBurst,
    rainbowGroup, rainbowMats, bubbles, partyState, triggerPartyEffects,
  };
}
