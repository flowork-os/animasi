import * as THREE from 'three';

function makeSeededRand(seedInit: number): () => number {
  let s = seedInit;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Organic billowing flame texture (additive blending, white-hot core -> amber -> crimson edge) */
export function createFlameTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = makeSeededRand(101);

  ctx.clearRect(0, 0, size, size);

  // Tapered teardrop outer glow
  const baseGrad = ctx.createRadialGradient(size * 0.5, size * 0.62, 4, size * 0.5, size * 0.54, size * 0.46);
  baseGrad.addColorStop(0.0, 'rgba(255, 252, 230, 1.0)');
  baseGrad.addColorStop(0.24, 'rgba(255, 212, 74, 0.95)');
  baseGrad.addColorStop(0.52, 'rgba(255, 108, 20, 0.72)');
  baseGrad.addColorStop(0.78, 'rgba(185, 32, 10, 0.25)');
  baseGrad.addColorStop(1.0, 'rgba(40, 5, 0, 0.0)');
  ctx.fillStyle = baseGrad;
  ctx.beginPath();
  ctx.ellipse(size * 0.5, size * 0.56, size * 0.34, size * 0.44, 0, 0, Math.PI * 2);
  ctx.fill();

  // Turbulent flame licks rising upward
  for (let i = 0; i < 12; i++) {
    const lx = size * (0.32 + rand() * 0.36);
    const ly = size * (0.2 + rand() * 0.48);
    const rx = size * (0.07 + rand() * 0.14);
    const ry = size * (0.14 + rand() * 0.22);
    const g = ctx.createRadialGradient(lx, ly + ry * 0.18, 2, lx, ly, ry);
    g.addColorStop(0, i < 4 ? 'rgba(255,244,180,0.65)' : 'rgba(255,120,25,0.45)');
    g.addColorStop(1, 'rgba(255,60,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(lx, ly, rx, ry, (rand() - 0.5) * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft multi-lobe volumetric cloud puff for dark soot smoke, white steam, dust, and snow spray */
export function createSmokeTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = makeSeededRand(202);

  ctx.clearRect(0, 0, size, size);
  for (let i = 0; i < 14; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = rand() * size * 0.22;
    const cx = size * 0.5 + Math.cos(angle) * dist;
    const cy = size * 0.5 + Math.sin(angle) * dist;
    const r = size * (0.18 + rand() * 0.22);
    const g = ctx.createRadialGradient(cx, cy, r * 0.08, cx, cy, r);
    const shade = 215 + Math.floor(rand() * 40);
    g.addColorStop(0.0, `rgba(${shade},${shade},${shade},0.34)`);
    g.addColorStop(0.5, `rgba(${shade - 25},${shade - 25},${shade - 25},0.16)`);
    g.addColorStop(1.0, `rgba(${shade - 45},${shade - 45},${shade - 45},0.0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Bright aerated water foam texture scrolled along pressurized fire-hose jet geometry */
export function createWaterStreamTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = makeSeededRand(303);

  ctx.clearRect(0, 0, w, h);

  // Translucent cyan-white pressurized core band
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0.0, 'rgba(200,235,255,0.0)');
  vGrad.addColorStop(0.22, 'rgba(220,245,255,0.62)');
  vGrad.addColorStop(0.5, 'rgba(255,255,255,0.92)');
  vGrad.addColorStop(0.78, 'rgba(210,240,255,0.62)');
  vGrad.addColorStop(1.0, 'rgba(200,235,255,0.0)');
  ctx.fillStyle = vGrad;
  ctx.fillRect(0, 0, w, h);

  // High-speed frothy turbulence streaks
  for (let i = 0; i < 64; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const len = 18 + rand() * 48;
    const thickness = 1.5 + rand() * 4.5;
    ctx.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.45})`;
    ctx.beginPath();
    ctx.ellipse(x, y, len * 0.5, thickness * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 1.5);
  tex.needsUpdate = true;
  return tex;
}

/** Hot glowing spark / ember streak texture */
export function createSparkTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const g = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size * 0.46);
  g.addColorStop(0.0, 'rgba(255,255,240,1.0)');
  g.addColorStop(0.28, 'rgba(255,210,95,0.9)');
  g.addColorStop(0.65, 'rgba(255,110,20,0.35)');
  g.addColorStop(1.0, 'rgba(255,60,0,0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(size / 2, size / 2, size * 0.46, size * 0.14, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Feathered charcoal explosion scorch soot decal (zero hard circle edges) */
export function createScorchTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = makeSeededRand(404);

  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size * 0.48);
  g.addColorStop(0.0, 'rgba(12,12,14,0.92)');
  g.addColorStop(0.45, 'rgba(20,20,24,0.68)');
  g.addColorStop(0.75, 'rgba(28,26,24,0.28)');
  g.addColorStop(1.0, 'rgba(28,26,24,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  // Irregular radial blast soot streaks
  ctx.save();
  ctx.translate(size / 2, size / 2);
  for (let i = 0; i < 18; i++) {
    const a = rand() * Math.PI * 2;
    const len = size * (0.28 + rand() * 0.22);
    ctx.rotate(a);
    const rg = ctx.createLinearGradient(0, 0, len, 0);
    rg.addColorStop(0, 'rgba(15,15,18,0.55)');
    rg.addColorStop(1, 'rgba(15,15,18,0.0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(len, 0);
    ctx.lineTo(0, 4);
    ctx.closePath();
    ctx.fill();
    ctx.rotate(-a);
  }
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Realistic feathered double-ribbed rubber tire skidmark texture */
export function createSkidTexture(): THREE.CanvasTexture {
  const w = 64;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);
  const vGrad = ctx.createLinearGradient(0, 0, 0, h);
  vGrad.addColorStop(0.0, 'rgba(18,20,24,0.0)');
  vGrad.addColorStop(0.18, 'rgba(18,20,24,0.62)');
  vGrad.addColorStop(0.82, 'rgba(18,20,24,0.62)');
  vGrad.addColorStop(1.0, 'rgba(18,20,24,0.0)');

  ctx.fillStyle = vGrad;
  ctx.fillRect(10, 0, 14, h);
  ctx.fillRect(40, 0, 14, h);
  ctx.fillRect(27, 8, 10, h - 16);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Slender diagonal rain streak texture on a square canvas for crisp PointsMaterial storm rain */
export function createRainStreakTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(0.18); // slight wind slant

  const g = ctx.createLinearGradient(0, -size * 0.48, 0, size * 0.48);
  g.addColorStop(0.0, 'rgba(205,230,255,0.0)');
  g.addColorStop(0.3, 'rgba(210,235,255,0.48)');
  g.addColorStop(0.86, 'rgba(240,249,255,0.92)');
  g.addColorStop(1.0, 'rgba(240,249,255,0.0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.roundRect(-1.8, -size * 0.46, 3.6, size * 0.92, 1.8);
  ctx.fill();
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Soft feathered radial blast shockwave ring texture (replaces hard flat RingGeometry) */
export function createShockwaveTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.16, size / 2, size / 2, size * 0.5);
  g.addColorStop(0.0, 'rgba(255,220,160,0.0)');
  g.addColorStop(0.42, 'rgba(255,175,90,0.18)');
  g.addColorStop(0.68, 'rgba(255,225,180,0.78)');
  g.addColorStop(0.82, 'rgba(255,120,40,0.38)');
  g.addColorStop(1.0, 'rgba(255,80,20,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface SoftParticle {
  sprite: THREE.Sprite;
  mat: THREE.SpriteMaterial;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  startSize: number;
  endSize: number;
  spinRate: number;
  gravity: number;
  peakOpacity: number;
  kind: 'flame' | 'smoke' | 'spark' | 'mist';
}

export interface RealisticVfxSystem {
  group: THREE.Group;
  emitFlame: (pos: THREE.Vector3, intensity?: number, spread?: number, colorHex?: string) => void;
  emitSmoke: (pos: THREE.Vector3, colorHex: string, count?: number, scaleMul?: number, opacity?: number) => void;
  emitSparks: (pos: THREE.Vector3, count?: number, speedMul?: number, colorHex?: string) => void;
  emitMist: (pos: THREE.Vector3, colorHex?: string, count?: number, scaleMul?: number) => void;
  emitFireExplosion: (pos: THREE.Vector3, scale?: number, sparkCount?: number, colorHex?: string) => void;
  emitExplosionPlume: (pos: THREE.Vector3) => void;
  updateWaterJet: (origin: THREE.Vector3, target: THREE.Vector3, clockSec: number) => void;
  hideWaterJet: () => void;
  update: (dt: number) => void;
  clear: () => void;
  dispose: () => void;
}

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

  // Continuous curved pressurized water jet mesh (core stream + outer mist cone)
  const JET_SEGS = 18;
  const jetPoints: THREE.Vector3[] = [];
  for (let i = 0; i <= JET_SEGS; i++) jetPoints.push(new THREE.Vector3());
  const jetCurve = new THREE.CatmullRomCurve3(jetPoints);

  const jetCoreMat = new THREE.MeshBasicMaterial({
    map: waterStreamTex,
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const jetCoreMesh = new THREE.Mesh(
    new THREE.TubeGeometry(jetCurve, JET_SEGS, 0.22, 8, false),
    jetCoreMat,
  );
  jetCoreMesh.visible = false;
  jetCoreMesh.frustumCulled = false;
  group.add(jetCoreMesh);

  const jetMistMat = new THREE.MeshBasicMaterial({
    map: waterStreamTex,
    color: '#ffffff',
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.NormalBlending,
  });
  const jetMistMesh = new THREE.Mesh(
    new THREE.TubeGeometry(jetCurve, JET_SEGS, 0.42, 8, false),
    jetMistMat,
  );
  jetMistMesh.visible = false;
  jetMistMesh.frustumCulled = false;
  group.add(jetMistMesh);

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
      p.gravity = -2.4; // subtle buoyancy upward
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
      p.vel.set(
        (Math.random() - 0.5) * 1.6,
        2.2 + Math.random() * 2.4,
        (Math.random() - 0.5) * 1.6,
      );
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
      p.vel.set(
        Math.cos(ang) * spd,
        4.5 + Math.random() * 7.5 * speedMul,
        Math.sin(ang) * spd,
      );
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
    // Blazing volumetric core fireball + dark rising soot mushroom + fast hot spark shower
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

  const taperTubeGeometry = (geo: THREE.TubeGeometry, segs: number, radialSegs: number, startMul: number, endMul: number) => {
    const pos = geo.getAttribute('position') as THREE.BufferAttribute;
    const ringSize = radialSegs + 1;
    const tmp = new THREE.Vector3();
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const center = jetCurve.getPointAt(t);
      const mul = startMul + (endMul - startMul) * Math.pow(t, 0.85);
      for (let j = 0; j < ringSize; j++) {
        const idx = i * ringSize + j;
        tmp.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(mul).add(center);
        pos.setXYZ(idx, tmp.x, tmp.y, tmp.z);
      }
    }
    pos.needsUpdate = true;
  };

  let lastJetKey = '';
  let lastJetMistAt = -1;
  const updateWaterJet = (origin: THREE.Vector3, target: THREE.Vector3, clockSec: number) => {
    waterStreamTex.offset.x = -clockSec * 5.8;
    const dist = Math.hypot(target.x - origin.x, target.z - origin.z);
    const arcHeight = Math.min(4.8, Math.max(1.2, dist * 0.28));

    // Only rebuild tube geometry when origin/target moved noticeably
    const key = `${origin.x.toFixed(1)},${origin.y.toFixed(1)},${origin.z.toFixed(1)}|${target.x.toFixed(1)},${target.y.toFixed(1)},${target.z.toFixed(1)}`;
    if (key !== lastJetKey) {
      lastJetKey = key;
      for (let i = 0; i <= JET_SEGS; i++) {
        const t = i / JET_SEGS;
        jetPoints[i].set(
          origin.x + (target.x - origin.x) * t,
          origin.y + (target.y - origin.y) * t + Math.sin(t * Math.PI) * arcHeight,
          origin.z + (target.z - origin.z) * t,
        );
      }
      jetCoreMesh.geometry.dispose();
      jetMistMesh.geometry.dispose();
      const coreGeo = new THREE.TubeGeometry(jetCurve, JET_SEGS, 0.16, 8, false);
      taperTubeGeometry(coreGeo, JET_SEGS, 8, 0.58, 1.85);
      const mistGeo = new THREE.TubeGeometry(jetCurve, JET_SEGS, 0.34, 8, false);
      taperTubeGeometry(mistGeo, JET_SEGS, 8, 0.65, 2.55);
      jetCoreMesh.geometry = coreGeo;
      jetMistMesh.geometry = mistGeo;
    }

    // Subtle aerated spray turbulence shedding along the jet arc
    if (clockSec - lastJetMistAt > 0.09) {
      lastJetMistAt = clockSec;
      const sampleT = 0.25 + Math.random() * 0.7;
      const pt = jetCurve.getPointAt(sampleT);
      emitMist(pt, '#e0f2fe', 1, 0.5 + sampleT * 0.65);
    }

    jetCoreMesh.visible = true;
    jetMistMesh.visible = true;
  };

  const hideWaterJet = () => {
    jetCoreMesh.visible = false;
    jetMistMesh.visible = false;
  };

  const stepPool = (pool: SoftParticle[], dt: number) => {
    for (const p of pool) {
      if (!p.sprite.visible) continue;
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.sprite.visible = false;
        continue;
      }
      const t = p.life / p.maxLife;
      p.vel.y -= p.gravity * dt;
      p.sprite.position.addScaledVector(p.vel, dt);
      const sz = p.startSize + (p.endSize - p.startSize) * t;
      if (p.kind === 'spark') {
        const angle = Math.atan2(p.vel.y, Math.hypot(p.vel.x, p.vel.z) + 0.001);
        p.mat.rotation = angle;
        p.sprite.scale.set(sz * 1.55, sz * 0.36, 1);
      } else {
        p.mat.rotation += p.spinRate * dt;
        p.sprite.scale.setScalar(sz);
      }

      if (p.kind === 'flame') {
        p.mat.opacity = p.peakOpacity * (t < 0.2 ? t / 0.2 : Math.pow(1 - (t - 0.2) / 0.8, 1.35));
      } else if (p.kind === 'spark') {
        p.mat.opacity = Math.pow(1 - t, 1.2);
      } else {
        // Smoke / mist softly fades in then billows out
        const fadeIn = Math.min(1, t / 0.18);
        const fadeOut = Math.pow(1 - t, 1.45);
        p.mat.opacity = p.peakOpacity * fadeIn * fadeOut;
      }
    }
  };

  const update = (dt: number) => {
    stepPool(flames, dt);
    stepPool(smokes, dt);
    stepPool(sparks, dt);
  };

  const clear = () => {
    for (const pool of [flames, smokes, sparks]) {
      for (const p of pool) {
        p.sprite.visible = false;
        p.life = p.maxLife;
      }
    }
    hideWaterJet();
  };

  const dispose = () => {
    flameTex.dispose();
    smokeTex.dispose();
    sparkTex.dispose();
    waterStreamTex.dispose();
    jetCoreMesh.geometry.dispose();
    jetMistMesh.geometry.dispose();
    jetCoreMat.dispose();
    jetMistMat.dispose();
    for (const pool of [flames, smokes, sparks]) {
      for (const p of pool) p.mat.dispose();
    }
    scene.remove(group);
  };

  return {
    group,
    emitFlame,
    emitSmoke,
    emitSparks,
    emitMist,
    emitFireExplosion,
    emitExplosionPlume,
    updateWaterJet,
    hideWaterJet,
    update,
    clear,
    dispose,
  };
}
