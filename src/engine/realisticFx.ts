import * as THREE from 'three';
import {
  createFlameTexture,
  createSmokeTexture,
  createSparkTexture,
  createWaterStreamTexture,
} from './fx/texturesCore.ts';
import { createWaterJetController } from './fx/waterJet.ts';
import type { RealisticVfxSystem, SoftParticle } from './fx/types.ts';

export {
  createFlameTexture,
  createSmokeTexture,
  createWaterStreamTexture,
  createSparkTexture,
} from './fx/texturesCore.ts';
export {
  createScorchTexture,
  createSkidTexture,
  createRainStreakTexture,
  createShockwaveTexture,
} from './fx/texturesDecal.ts';
export type { SoftParticle, RealisticVfxSystem } from './fx/types.ts';

/**
 * Self-contained realistic volumetric VFX engine using soft procedural CanvasTextures,
 * additive fire/sparks, billowing alpha-blended smoke/steam/dust, and a continuous
 * curved high-pressure water cannon stream for the Fire Truck.
 */
export function createRealisticVfxSystem(scene: THREE.Scene): RealisticVfxSystem {
  const group = new THREE.Group();
  scene.add(group);

  const flameTex = createFlameTexture();
  const smokeTex = createSmokeTexture();
  const sparkTex = createSparkTexture();
  const waterStreamTex = createWaterStreamTexture();

  const flames: SoftParticle[] = [];
  const smokes: SoftParticle[] = [];
  const sparks: SoftParticle[] = [];

  const makeSpriteItem = (
    tex: THREE.CanvasTexture,
    additive: boolean,
    kind: SoftParticle['kind'],
  ): SoftParticle => {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.visible = false;
    group.add(sprite);
    return {
      sprite,
      mat,
      vel: new THREE.Vector3(),
      life: 0,
      maxLife: 1,
      startSize: 1,
      endSize: 2,
      spinRate: 0,
      gravity: 0,
      peakOpacity: 0.85,
      kind,
    };
  };

  for (let i = 0; i < 168; i++) flames.push(makeSpriteItem(flameTex, true, 'flame'));
  for (let i = 0; i < 160; i++) smokes.push(makeSpriteItem(smokeTex, false, 'smoke'));
  for (let i = 0; i < 128; i++) sparks.push(makeSpriteItem(sparkTex, true, 'spark'));

  let flameCursor = 0;
  let smokeCursor = 0;
  let sparkCursor = 0;

  const emitFlame = (pos: THREE.Vector3, intensity = 1, spread = 0.85, colorHex?: string) => {
    const count = Math.max(1, Math.round(2 * intensity));
    for (let i = 0; i < count; i++) {
      const p = flames[flameCursor++ % flames.length];
      p.sprite.position.set(
        pos.x + (Math.random() - 0.5) * spread,
        pos.y + 0.28 + Math.random() * 0.42,
        pos.z + (Math.random() - 0.5) * spread,
      );
      p.vel.set(
        (Math.random() - 0.5) * (1.2 + spread * 0.6),
        2.8 + Math.random() * 3.6 * intensity,
        (Math.random() - 0.5) * (1.2 + spread * 0.6),
      );
      p.life = 0;
      p.maxLife = 0.36 + Math.random() * 0.34;
      p.startSize = (1.2 + Math.random() * 0.72) * Math.min(2.0, 0.82 + intensity * 0.44);
      p.endSize = p.startSize * (1.6 + Math.random() * 0.55);
      p.peakOpacity = Math.min(1, 0.85 + Math.random() * 0.15);
      p.spinRate = (Math.random() - 0.5) * 2.8;
      p.gravity = -2.4;
      p.mat.color.set(i === 0 && Math.random() < 0.48 ? '#fff4bd' : colorHex ?? '#ff7b1c');
      p.mat.rotation = Math.random() * Math.PI * 2;
      p.sprite.scale.setScalar(p.startSize);
      p.mat.opacity = p.peakOpacity;
      p.sprite.visible = true;
    }
  };

  const emitSmoke = (pos: THREE.Vector3, colorHex = '#272a30', count = 2, scaleMul = 1, opacity = 0.62) => {
    for (let i = 0; i < count; i++) {
      const p = smokes[smokeCursor++ % smokes.length];
      p.sprite.position.set(
        pos.x + (Math.random() - 0.5) * 0.9 * scaleMul,
        pos.y + 0.25 + Math.random() * 0.35,
        pos.z + (Math.random() - 0.5) * 0.9 * scaleMul,
      );
      p.vel.set((Math.random() - 0.5) * 1.6, 2.2 + Math.random() * 2.4, (Math.random() - 0.5) * 1.6);
      p.life = 0;
      p.maxLife = 1.6 + Math.random() * 1.2;
      p.startSize = (1.1 + Math.random() * 0.65) * scaleMul;
      p.endSize = p.startSize * (2.6 + Math.random() * 0.9);
      p.peakOpacity = opacity;
      p.spinRate = (Math.random() - 0.5) * 0.9;
      p.gravity = -0.8;
      p.mat.color.set(colorHex);
      p.mat.rotation = Math.random() * Math.PI * 2;
      p.sprite.scale.setScalar(p.startSize);
      p.mat.opacity = 0;
      p.sprite.visible = true;
    }
  };

  const emitSparks = (pos: THREE.Vector3, count = 10, speedMul = 1, colorHex?: string) => {
    for (let i = 0; i < count; i++) {
      const p = sparks[sparkCursor++ % sparks.length];
      p.sprite.position.set(
        pos.x + (Math.random() - 0.5) * 0.6,
        pos.y + 0.35 + Math.random() * 0.3,
        pos.z + (Math.random() - 0.5) * 0.6,
      );
      const ang = Math.random() * Math.PI * 2;
      const spd = (5.5 + Math.random() * 10.5) * speedMul;
      p.vel.set(Math.cos(ang) * spd, 4.5 + Math.random() * 7.5 * speedMul, Math.sin(ang) * spd);
      p.life = 0;
      p.maxLife = 0.35 + Math.random() * 0.38;
      p.startSize = 0.72 + Math.random() * 0.58;
      p.endSize = 0.16;
      p.peakOpacity = 1;
      p.spinRate = 0;
      p.gravity = 22;
      p.mat.color.set(Math.random() < 0.42 ? '#fff8d6' : colorHex ?? '#ff7b1c');
      p.mat.rotation = ang;
      p.sprite.scale.set(p.startSize * 1.45, p.startSize * 0.44, 1);
      p.mat.opacity = 1;
      p.sprite.visible = true;
    }
  };

  const emitMist = (pos: THREE.Vector3, colorHex = '#e0f2fe', count = 3, scaleMul = 1) => {
    for (let i = 0; i < count; i++) {
      const p = smokes[smokeCursor++ % smokes.length];
      p.sprite.position.set(
        pos.x + (Math.random() - 0.5) * 1.1 * scaleMul,
        pos.y + 0.15 + Math.random() * 0.45,
        pos.z + (Math.random() - 0.5) * 1.1 * scaleMul,
      );
      const ang = Math.random() * Math.PI * 2;
      p.vel.set(
        Math.cos(ang) * (1.8 + Math.random() * 2.4),
        1.2 + Math.random() * 2.8,
        Math.sin(ang) * (1.8 + Math.random() * 2.4),
      );
      p.life = 0;
      p.maxLife = 0.65 + Math.random() * 0.55;
      p.startSize = (0.7 + Math.random() * 0.5) * scaleMul;
      p.endSize = p.startSize * 2.5;
      p.peakOpacity = 0.5;
      p.spinRate = (Math.random() - 0.5) * 1.4;
      p.gravity = 2.8;
      p.mat.color.set(colorHex);
      p.mat.rotation = Math.random() * Math.PI * 2;
      p.sprite.scale.setScalar(p.startSize);
      p.mat.opacity = 0;
      p.sprite.visible = true;
    }
  };

  const emitFireExplosion = (pos: THREE.Vector3, scale = 1, sparkCount = 18, colorHex = '#ff5a00') => {
    const s = Math.max(0.5, Math.min(2.2, scale));
    const puffs = Math.max(3, Math.round(5 * s));
    for (let i = 0; i < puffs; i++) {
      emitFlame(
        new THREE.Vector3(
          pos.x + (Math.random() - 0.5) * 1.25 * s,
          pos.y + 0.25 + Math.random() * 0.65 * s,
          pos.z + (Math.random() - 0.5) * 1.25 * s,
        ),
        1.15 * s,
        0.95 * s,
        colorHex,
      );
    }
    emitSmoke(new THREE.Vector3(pos.x, pos.y + 0.55, pos.z), '#27272a', Math.max(2, Math.round(4 * s)), 1.15 * s, 0.62);
    emitSparks(new THREE.Vector3(pos.x, pos.y + 0.45, pos.z), sparkCount, 1.05 + s * 0.22, colorHex);
  };

  const emitExplosionPlume = (pos: THREE.Vector3) => {
    for (let i = 0; i < 14; i++) {
      emitFlame(
        new THREE.Vector3(
          pos.x + (Math.random() - 0.5) * 2.1,
          pos.y + 0.5 + Math.random() * 1.2,
          pos.z + (Math.random() - 0.5) * 2.1,
        ),
        1.85,
        1.5,
        i % 3 === 0 ? '#ff3d00' : '#ff7b00',
      );
    }
    emitSmoke(new THREE.Vector3(pos.x, pos.y + 1.0, pos.z), '#1c1917', 9, 2.0, 0.8);
    emitSmoke(new THREE.Vector3(pos.x, pos.y + 2.3, pos.z), '#3b3734', 7, 1.65, 0.66);
    emitSparks(new THREE.Vector3(pos.x, pos.y + 1.0, pos.z), 26, 1.4, '#ff9429');
  };

  const waterJet = createWaterJetController(group, waterStreamTex, emitMist);

  const stepPool = (pool: SoftParticle[], dt: number) => {
    for (const p of pool) {
      if (!p.sprite.visible) continue;
      p.life += dt;
      if (p.life >= p.maxLife) { p.sprite.visible = false; continue; }
      const t = p.life / p.maxLife;
      p.vel.y -= p.gravity * dt;
      p.sprite.position.addScaledVector(p.vel, dt);
      const sz = p.startSize + (p.endSize - p.startSize) * t;
      if (p.kind === 'spark') {
        p.mat.rotation = Math.atan2(p.vel.y, Math.hypot(p.vel.x, p.vel.z) + 0.001);
        p.sprite.scale.set(sz * 1.55, sz * 0.36, 1);
      } else {
        p.mat.rotation += p.spinRate * dt;
        p.sprite.scale.setScalar(sz);
      }
      p.mat.opacity =
        p.kind === 'flame'
          ? p.peakOpacity * (t < 0.2 ? t / 0.2 : Math.pow(1 - (t - 0.2) / 0.8, 1.35))
          : p.kind === 'spark'
            ? Math.pow(1 - t, 1.2)
            : p.peakOpacity * Math.min(1, t / 0.18) * Math.pow(1 - t, 1.45);
    }
  };

  return {
    group,
    emitFlame,
    emitSmoke,
    emitSparks,
    emitMist,
    emitFireExplosion,
    emitExplosionPlume,
    updateWaterJet: waterJet.update,
    hideWaterJet: waterJet.hide,
    update(dt: number) { stepPool(flames, dt); stepPool(smokes, dt); stepPool(sparks, dt); },
    clear() {
      for (const pool of [flames, smokes, sparks]) {
        for (const p of pool) { p.sprite.visible = false; p.life = p.maxLife; }
      }
      waterJet.hide();
    },
    dispose() {
      flameTex.dispose(); smokeTex.dispose(); sparkTex.dispose(); waterStreamTex.dispose();
      waterJet.dispose();
      for (const pool of [flames, smokes, sparks]) for (const p of pool) p.mat.dispose();
      scene.remove(group);
    },
  };
}
