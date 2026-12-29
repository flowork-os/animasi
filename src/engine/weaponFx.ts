import * as THREE from 'three';
import { createFlameTexture, createShockwaveTexture } from './realisticFx.ts';
import type { WeaponSpec } from '../sim/weapons.ts';
import { getWeaponFireProfile } from '../sim/weaponVisuals.ts';

function makeSeededRand(seedInit: number): () => number {
  let s = seedInit;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Cracked molten magma / fireball core texture so no projectile ever looks like a flat plastic ball */
function createMagmaCoreTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = makeSeededRand(707);

  // Blazing yellow-orange molten base
  const baseGrad = ctx.createRadialGradient(size * 0.5, size * 0.5, 10, size * 0.5, size * 0.5, size * 0.65);
  baseGrad.addColorStop(0.0, '#fff9c4');
  baseGrad.addColorStop(0.35, '#ff9800');
  baseGrad.addColorStop(0.7, '#e63900');
  baseGrad.addColorStop(1.0, '#7c1100');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, size, size);

  // Bright incandescent plasma cells
  for (let i = 0; i < 42; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = 10 + rand() * 32;
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, r);
    if (i < 16) {
      g.addColorStop(0, 'rgba(255, 252, 205, 0.92)');
      g.addColorStop(0.5, 'rgba(255, 165, 20, 0.55)');
      g.addColorStop(1, 'rgba(255, 70, 0, 0)');
    } else {
      g.addColorStop(0, 'rgba(255, 110, 10, 0.65)');
      g.addColorStop(1, 'rgba(120, 15, 0, 0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dark cooled volcanic crust veins for dramatic realistic fireball contrast
  ctx.strokeStyle = 'rgba(42, 8, 4, 0.65)';
  ctx.lineCap = 'round';
  for (let i = 0; i < 24; i++) {
    ctx.lineWidth = 2 + rand() * 5.5;
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 4; s++) {
      x += (rand() - 0.5) * 48;
      y += (rand() - 0.5) * 48;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Turbulent additive flame-shell texture scrolled around flying fireballs and exhaust tails */
function createFlameShellTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = makeSeededRand(909);

  ctx.clearRect(0, 0, size, size);

  // Tapered flame tongues stretching vertically so they wrap cleanly along tails & shells
  for (let i = 0; i < 52; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const rx = 8 + rand() * 20;
    const ry = 22 + rand() * 48;
    const g = ctx.createRadialGradient(x, y, 2, x, y, ry);
    if (i < 16) {
      g.addColorStop(0.0, 'rgba(255, 250, 210, 0.85)');
      g.addColorStop(0.35, 'rgba(255, 190, 40, 0.6)');
      g.addColorStop(1.0, 'rgba(255, 60, 0, 0.0)');
    } else {
      g.addColorStop(0.0, 'rgba(255, 130, 18, 0.72)');
      g.addColorStop(0.45, 'rgba(225, 42, 6, 0.45)');
      g.addColorStop(1.0, 'rgba(120, 8, 0, 0.0)');
    }
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, (rand() - 0.5) * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

/** Displace an icosahedron slightly into a rugged organic blazing fireball/meteor core */
function buildOrganicFireballGeometry(radius: number): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(radius, 2);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n =
      Math.sin(v.x * 5.2 + v.y * 3.7) * 0.1 +
      Math.cos(v.y * 6.1 - v.z * 4.3) * 0.08 +
      Math.sin(v.z * 4.9 + v.x * 5.5) * 0.06;
    v.multiplyScalar(1 + n);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/** Tapered jagged flame plume cone trailing behind every projectile (-Z when using Object3D.lookAt) */
function buildFlameTailGeometry(radius: number, length: number): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, length, 10, 4, true);
  // Rotate cone tip (+Y) toward -Z (backward behind projectile nose pointing along +Z)
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, 0, -length * 0.48);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.max(0, Math.min(1, -z / Math.max(0.01, length)));
    const flare = Math.sin(t * Math.PI) * (0.18 + 0.12 * Math.sin(Math.atan2(y, x) * 4));
    pos.setXY(i, x * (1 + flare), y * (1 + flare));
  }
  geo.computeVertexNormals();
  return geo;
}

export interface ActiveProjectile {
  /** Top-level group positioned & oriented with lookAt(pos + vel) so +Z = forward, -Z = tail */
  mesh: THREE.Group;
  coreMesh: THREE.Mesh;
  shellMesh: THREE.Mesh;
  tailMesh: THREE.Mesh;
  glowSprite: THREE.Sprite;
  mat: THREE.MeshStandardMaterial;
  shellMat: THREE.MeshBasicMaterial;
  tailMat: THREE.MeshBasicMaterial;
  glowMat: THREE.SpriteMaterial;
  baseScale: number;
  tailBaseLen: number;
  glowBaseSize: number;
  isFireball: boolean;
  spinPhase: number;
  spec: WeaponSpec;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  ownerId: string;
  homingId: string | null;
  active: boolean;
}

export interface ActiveWave {
  group: THREE.Group;
  mesh: THREE.Mesh;
  innerMesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  innerMat: THREE.MeshBasicMaterial;
  age: number;
  maxAge: number;
  maxRadius: number;
  active: boolean;
}

export interface WeaponVisualSystem {
  projectiles: ActiveProjectile[];
  spawnProjectile: (
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    spec: WeaponSpec,
    ownerId: string,
    homingId: string | null,
  ) => void;
  spawnWave: (pos: THREE.Vector3, maxRadius: number, maxAge: number, colorHex: string) => void;
  spawnSlashArc: (
    origin: THREE.Vector3,
    yaw: number,
    radius?: number,
    colorHex?: string,
    durationSec?: number,
    flip?: boolean,
    pitchX?: number,
  ) => void;
  spawnCrossSlash: (
    origin: THREE.Vector3,
    yaw: number,
    radius?: number,
    colorHex?: string,
    durationSec?: number,
    isFinisher?: boolean,
  ) => void;
  showLaser: (origin: THREE.Vector3, target: THREE.Vector3, colorHex: string, durationSec?: number, thin?: boolean) => void;
  updateProjectiles: (dt: number, clockSec: number) => void;
  updateLaserAndWaves: (dt: number) => void;
  clear: () => void;
  dispose: () => void;
}

export function createWeaponVisualSystem(scene: THREE.Scene): WeaponVisualSystem {
  const group = new THREE.Group();
  scene.add(group);

  const magmaTex = createMagmaCoreTexture();
  const flameShellTex = createFlameShellTexture();
  const glowTex = createFlameTexture();
  const waveTex = createShockwaveTexture();

  // Core geometries
  const fireballGeo = buildOrganicFireballGeometry(0.56);
  const flameShellGeo = buildOrganicFireballGeometry(0.76);
  const crateGeo = new THREE.BoxGeometry(0.92, 0.72, 1.18);
  const boltGeo = new THREE.CapsuleGeometry(0.16, 1.18, 5, 10);
  boltGeo.rotateX(Math.PI / 2);
  const missileGeo = new THREE.CylinderGeometry(0.13, 0.21, 1.56, 10);
  missileGeo.rotateX(Math.PI / 2);
  // Harpoon points FORWARD along +Z (rotateX(+PI/2) maps +Y tip -> +Z)
  const harpoonGeo = new THREE.ConeGeometry(0.15, 1.95, 8);
  harpoonGeo.rotateX(Math.PI / 2);
  const tailGeo = buildFlameTailGeometry(0.46, 2.2);

  const projectiles: ActiveProjectile[] = [];
  for (let i = 0; i < 42; i++) {
    const pGroup = new THREE.Group();

    const mat = new THREE.MeshStandardMaterial({
      color: '#ffd56b',
      emissive: '#ff4d00',
      emissiveIntensity: 2.0,
      map: magmaTex,
      roughness: 0.35,
      metalness: 0.15,
    });
    const coreMesh = new THREE.Mesh(fireballGeo, mat);

    const shellMat = new THREE.MeshBasicMaterial({
      map: flameShellTex,
      color: '#ff6a00',
      transparent: true,
      opacity: 0.86,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const shellMesh = new THREE.Mesh(flameShellGeo, shellMat);

    const tailMat = new THREE.MeshBasicMaterial({
      map: flameShellTex,
      color: '#ff7b00',
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const tailMesh = new THREE.Mesh(tailGeo, tailMat);

    const glowMat = new THREE.SpriteMaterial({
      map: glowTex,
      color: '#ff8a1f',
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glowSprite = new THREE.Sprite(glowMat);

    pGroup.add(coreMesh);
    pGroup.add(shellMesh);
    pGroup.add(tailMesh);
    pGroup.add(glowSprite);
    pGroup.visible = false;
    group.add(pGroup);

    projectiles.push({
      mesh: pGroup,
      coreMesh,
      shellMesh,
      tailMesh,
      glowSprite,
      mat,
      shellMat,
      tailMat,
      glowMat,
      baseScale: 1,
      tailBaseLen: 1,
      glowBaseSize: 2.5,
      isFireball: true,
      spinPhase: i * 1.37,
      spec: null as unknown as WeaponSpec,
      vel: new THREE.Vector3(),
      age: 0,
      maxAge: 1,
      ownerId: '',
      homingId: null,
      active: false,
    });
  }

  let projCursor = 0;

  // Dual-layer fiery shockwave rings (outer blazing flame ring + hot white-gold inner core ring)
  const waveGeo = new THREE.PlaneGeometry(2, 2);
  const waves: ActiveWave[] = [];
  for (let i = 0; i < 12; i++) {
    const wGroup = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      map: waveTex,
      color: '#ff5500',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const innerMat = new THREE.MeshBasicMaterial({
      map: waveTex,
      color: '#fef08a',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(waveGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    const innerMesh = new THREE.Mesh(waveGeo, innerMat);
    innerMesh.rotation.x = -Math.PI / 2;
    innerMesh.position.y = 0.08;
    innerMesh.scale.setScalar(0.72);
    wGroup.add(mesh);
    wGroup.add(innerMesh);
    wGroup.visible = false;
    group.add(wGroup);
    waves.push({ group: wGroup, mesh, innerMesh, mat, innerMat, age: 0, maxAge: 0.7, maxRadius: 12, active: false });
  }
  let waveCursor = 0;

  // Pool of 6 scorching fire-plasma laser beams (white-hot core + blazing orange-red flame halo)
  const laserGeo = new THREE.CylinderGeometry(0.12, 0.12, 1, 8, 1, true);
  laserGeo.rotateX(Math.PI / 2);
  const lasers: {
    core: THREE.Mesh;
    halo: THREE.Mesh;
    flame: THREE.Mesh;
    coreMat: THREE.MeshBasicMaterial;
    haloMat: THREE.MeshBasicMaterial;
    flameMat: THREE.MeshBasicMaterial;
    remaining: number;
    duration: number;
  }[] = [];
  for (let i = 0; i < 6; i++) {
    const coreMat = new THREE.MeshBasicMaterial({
      color: '#fffbe0',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#ff6a00',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const flameMat = new THREE.MeshBasicMaterial({
      map: flameShellTex,
      color: '#ff2e00',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const core = new THREE.Mesh(laserGeo, coreMat);
    const halo = new THREE.Mesh(laserGeo, haloMat);
    const flame = new THREE.Mesh(laserGeo, flameMat);
    core.visible = false;
    halo.visible = false;
    flame.visible = false;
    group.add(core);
    group.add(halo);
    group.add(flame);
    lasers.push({ core, halo, flame, coreMat, haloMat, flameMat, remaining: 0, duration: 0.25 });
  }
  let laserCursor = 0;

  // Build a razor-sharp tapered crescent fiery Katana slash arc (wide blazing middle, sharp needle tips)
  const buildCrescentGeometry = (): THREE.BufferGeometry => {
    const segs = 28;
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];
    const span = Math.PI * 1.24;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const angle = -span * 0.5 + u * span;
      const taper = Math.pow(Math.sin(u * Math.PI), 0.72);
      const outerR = 1.08;
      const innerR = outerR - 0.62 * taper;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      positions.push(c * innerR, s * innerR, 0);
      positions.push(c * outerR, s * outerR, 0);
      uvs.push(u, 0, u, 1);
      if (i < segs) {
        const b = i * 2;
        indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };
  const slashGeo = buildCrescentGeometry();
  const slashArcs: {
    group: THREE.Group;
    outerMesh: THREE.Mesh;
    midMesh: THREE.Mesh;
    coreMesh: THREE.Mesh;
    outerMat: THREE.MeshBasicMaterial;
    midMat: THREE.MeshBasicMaterial;
    coreMat: THREE.MeshBasicMaterial;
    age: number;
    maxAge: number;
    baseRadius: number;
    startRoll: number;
    startPitch: number;
    flip: boolean;
    active: boolean;
  }[] = [];
  for (let i = 0; i < 16; i++) {
    const slashGroup = new THREE.Group();
    const outerMat = new THREE.MeshBasicMaterial({
      map: flameShellTex,
      color: '#ff3d00',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const midMat = new THREE.MeshBasicMaterial({
      color: '#ff7b00',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: '#fff9c4',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const outerMesh = new THREE.Mesh(slashGeo, outerMat);
    outerMesh.rotation.x = -Math.PI / 2;
    outerMesh.scale.set(1.08, 1.08, 1);
    const midMesh = new THREE.Mesh(slashGeo, midMat);
    midMesh.rotation.x = -Math.PI / 2;
    const coreMesh = new THREE.Mesh(slashGeo, coreMat);
    coreMesh.rotation.x = -Math.PI / 2;
    coreMesh.scale.set(0.93, 0.93, 1);
    slashGroup.add(outerMesh);
    slashGroup.add(midMesh);
    slashGroup.add(coreMesh);
    slashGroup.visible = false;
    group.add(slashGroup);
    slashArcs.push({
      group: slashGroup,
      outerMesh,
      midMesh,
      coreMesh,
      outerMat,
      midMat,
      coreMat,
      age: 0,
      maxAge: 0.34,
      baseRadius: 4.2,
      startRoll: 0.42,
      startPitch: 0,
      flip: false,
      active: false,
    });
  }
  let slashCursor = 0;

  const spawnProjectile = (
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    spec: WeaponSpec,
    ownerId: string,
    homingId: string | null,
  ) => {
    const p = projectiles[projCursor++ % projectiles.length];
    const profile = getWeaponFireProfile(spec.weaponId);
    p.active = true;
    p.spec = spec;
    p.vel.copy(vel);
    p.age = 0;
    p.maxAge = spec.ttlSec;
    p.ownerId = ownerId;
    p.homingId = homingId;
    p.isFireball = profile.isFireball;
    p.baseScale = profile.scale;
    p.tailBaseLen = profile.tailLength;
    p.glowBaseSize = profile.glowSize;

    // Configure core geometry + molten fire material
    if (profile.visualKind === 'fireball') {
      p.coreMesh.geometry = fireballGeo;
      p.coreMesh.scale.setScalar(1.0);
      p.mat.map = magmaTex;
      p.mat.color.set(profile.coreColor);
      p.mat.emissive.set(profile.flameColor);
      p.mat.emissiveIntensity = 2.6;
      p.mat.roughness = 0.28;
      p.mat.metalness = 0.08;
      p.shellMesh.visible = true;
      p.shellMesh.scale.set(1.12, 1.12, 1.18);
      p.tailMesh.scale.set(1.08, 1.08, profile.tailLength);
    } else if (profile.visualKind === 'fire_crate') {
      p.coreMesh.geometry = crateGeo;
      p.coreMesh.scale.setScalar(1.0);
      p.mat.map = magmaTex;
      p.mat.color.set('#fb923c');
      p.mat.emissive.set('#ff4500');
      p.mat.emissiveIntensity = 1.6;
      p.mat.roughness = 0.45;
      p.mat.metalness = 0.2;
      p.shellMesh.visible = true;
      p.shellMesh.scale.set(1.18, 1.05, 1.25);
      p.tailMesh.scale.set(1.1, 1.1, profile.tailLength);
    } else if (profile.visualKind === 'inferno_rocket' || profile.visualKind === 'fire_shell') {
      p.coreMesh.geometry = missileGeo;
      p.coreMesh.scale.setScalar(1.0);
      p.mat.map = null;
      p.mat.color.set('#e2e8f0');
      p.mat.emissive.set(profile.flameColor);
      p.mat.emissiveIntensity = 1.9;
      p.mat.roughness = 0.35;
      p.mat.metalness = 0.55;
      p.shellMesh.visible = true;
      p.shellMesh.scale.set(0.62, 0.62, 1.18);
      p.tailMesh.scale.set(0.75, 0.75, profile.tailLength);
    } else if (profile.visualKind === 'fire_harpoon') {
      p.coreMesh.geometry = harpoonGeo;
      p.coreMesh.scale.setScalar(1.0);
      p.mat.map = null;
      p.mat.color.set('#fef08a');
      p.mat.emissive.set(profile.flameColor);
      p.mat.emissiveIntensity = 2.1;
      p.mat.roughness = 0.25;
      p.mat.metalness = 0.65;
      p.shellMesh.visible = true;
      p.shellMesh.scale.set(0.55, 0.55, 1.25);
      p.tailMesh.scale.set(0.62, 0.62, profile.tailLength);
    } else {
      // fire_bolt (blazing flaming tracers / plasma firebolts / thunder-fire)
      p.coreMesh.geometry = boltGeo;
      p.coreMesh.scale.setScalar(1.0);
      p.mat.map = magmaTex;
      p.mat.color.set(profile.coreColor);
      p.mat.emissive.set(profile.flameColor);
      p.mat.emissiveIntensity = 2.75;
      p.mat.roughness = 0.22;
      p.mat.metalness = 0.1;
      p.shellMesh.visible = true;
      p.shellMesh.scale.set(0.58, 0.58, 1.22);
      p.tailMesh.scale.set(0.64, 0.64, profile.tailLength);
    }

    p.mat.needsUpdate = true;
    p.shellMat.color.set(profile.flameColor);
    p.shellMat.opacity = profile.isFireball ? 0.92 : 0.78;
    p.tailMat.color.set(profile.emberColor);
    p.tailMat.opacity = 0.9;
    p.glowMat.color.set(profile.flameColor);
    p.glowMat.opacity = profile.isFireball ? 0.92 : 0.76;
    p.glowSprite.scale.setScalar(profile.glowSize);

    p.mesh.scale.setScalar(profile.scale);
    p.mesh.position.copy(pos);
    p.mesh.lookAt(pos.x + vel.x, pos.y + vel.y, pos.z + vel.z);
    p.mesh.visible = true;
  };

  const spawnWave = (pos: THREE.Vector3, maxRadius: number, maxAge: number, colorHex: string) => {
    const w = waves[waveCursor++ % waves.length];
    w.active = true;
    w.age = 0;
    w.maxAge = maxAge;
    w.maxRadius = maxRadius;
    // Always radiate hot fiery energy around every shockwave ring
    const isWarm = /^#(f|e|d)/i.test(colorHex);
    w.mat.color.set(isWarm ? colorHex : '#ff5a00');
    w.innerMat.color.set('#fef08a');
    w.mat.opacity = 0.92;
    w.innerMat.opacity = 0.88;
    w.group.position.set(pos.x, pos.y + 0.35, pos.z);
    w.group.scale.setScalar(0.8);
    w.group.visible = true;
  };

  const showLaser = (
    origin: THREE.Vector3,
    target: THREE.Vector3,
    colorHex: string,
    durationSec = 0.25,
    thin = false,
  ) => {
    const l = lasers[laserCursor++ % lasers.length];
    const len = Math.max(1, origin.distanceTo(target));
    const mid = origin.clone().add(target).multiplyScalar(0.5);
    l.core.position.copy(mid);
    l.halo.position.copy(mid);
    l.flame.position.copy(mid);
    l.core.lookAt(target);
    l.halo.lookAt(target);
    l.flame.lookAt(target);
    l.core.scale.set(thin ? 0.16 : 0.72, thin ? 0.16 : 0.72, len);
    l.halo.scale.set(thin ? 0.48 : 2.35, thin ? 0.48 : 2.35, len);
    l.flame.scale.set(thin ? 0.86 : 3.65, thin ? 0.86 : 3.65, len);
    const isWarm = /^#(f|e|d)/i.test(colorHex);
    l.haloMat.color.set(isWarm ? colorHex : '#ff5500');
    l.flameMat.color.set('#ff3300');
    l.coreMat.opacity = 0.98;
    l.haloMat.opacity = thin ? 0.65 : 0.72;
    l.flameMat.opacity = thin ? 0.68 : 0.76;
    l.core.visible = true;
    l.halo.visible = true;
    l.flame.visible = true;
    l.remaining = durationSec;
    l.duration = durationSec;
  };

  const spawnSlashArc = (
    origin: THREE.Vector3,
    yaw: number,
    radius = 4.6,
    colorHex = '#ff4d00',
    durationSec = 0.34,
    flip = false,
    pitchX = 0,
  ) => {
    const s = slashArcs[slashCursor++ % slashArcs.length];
    s.active = true;
    s.age = 0;
    s.maxAge = Math.max(0.2, durationSec);
    s.baseRadius = radius;
    s.flip = flip;
    s.startPitch = pitchX;
    s.startRoll = flip ? -0.58 : 0.58;
    const isWarm = /^#(f|e|d)/i.test(colorHex);
    s.outerMat.color.set('#ff3300');
    s.midMat.color.set(isWarm ? colorHex : '#ff7b00');
    s.coreMat.color.set('#fff9c4');
    s.outerMat.opacity = 0.95;
    s.midMat.opacity = 0.94;
    s.coreMat.opacity = 1.0;
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    s.group.position.set(origin.x + fwdX * 1.45, origin.y + 1.65, origin.z + fwdZ * 1.45);
    s.group.rotation.order = 'YXZ';
    s.group.rotation.set(pitchX, yaw + Math.PI * 0.5 + (flip ? 0.52 : -0.52), s.startRoll);
    s.group.scale.setScalar(radius * 0.9);
    s.group.visible = true;
  };

  const spawnCrossSlash = (
    origin: THREE.Vector3,
    yaw: number,
    radius = 5.2,
    colorHex = '#ff4d00',
    durationSec = 0.44,
    isFinisher = false,
  ) => {
    const scale = isFinisher ? 1.28 : 1.04;
    spawnSlashArc(origin, yaw, radius * scale, colorHex, durationSec, false, isFinisher ? 0.42 : 0.24);
    spawnSlashArc(
      new THREE.Vector3(origin.x, origin.y + 0.35, origin.z),
      yaw,
      radius * (isFinisher ? 1.18 : 0.92),
      isFinisher ? '#fef08a' : '#ff7b00',
      durationSec * 1.08,
      true,
      isFinisher ? -0.42 : -0.22,
    );
  };

  const updateProjectiles = (dt: number, clockSec: number) => {
    // Scroll procedural flame shell texture continuously for live roaring flames
    flameShellTex.offset.y = (clockSec * 2.8) % 1;
    flameShellTex.offset.x = (clockSec * 0.65) % 1;
    magmaTex.offset.x = (clockSec * 0.4) % 1;

    for (const p of projectiles) {
      if (!p.active) continue;
      const ph = clockSec * 18 + p.spinPhase;
      const pulse = 1 + Math.sin(ph) * 0.14 + Math.cos(ph * 1.7) * 0.08;
      if (p.isFireball) {
        p.coreMesh.rotation.x += dt * 5.2;
        p.coreMesh.rotation.y += dt * 6.8;
        p.shellMesh.rotation.x -= dt * 7.5;
        p.shellMesh.rotation.z += dt * 9.2;
        p.shellMesh.scale.set(1.12 * pulse, 1.12 * pulse, 1.22 * pulse);
      } else {
        p.shellMesh.rotation.z += dt * 10.5;
        p.shellMesh.scale.setScalar(0.58 * pulse);
      }
      const tailFlicker = 0.88 + Math.abs(Math.sin(ph * 1.35)) * 0.38;
      p.tailMesh.rotation.z += dt * 13.0;
      p.tailMesh.scale.set(
        (p.isFireball ? 1.08 : 0.72) * (0.94 + Math.sin(ph) * 0.1),
        (p.isFireball ? 1.08 : 0.72) * (0.94 + Math.cos(ph) * 0.1),
        p.tailBaseLen * tailFlicker,
      );
      p.glowSprite.scale.setScalar(p.glowBaseSize * (0.9 + Math.sin(ph * 1.2) * 0.14));
      p.glowMat.rotation += dt * 2.2;
    }
  };

  const updateLaserAndWaves = (dt: number) => {
    for (const w of waves) {
      if (!w.active) continue;
      w.age += dt;
      if (w.age >= w.maxAge) {
        w.active = false;
        w.group.visible = false;
        continue;
      }
      const t = w.age / w.maxAge;
      const eased = 1 - Math.pow(1 - t, 2);
      w.group.scale.setScalar(0.8 + eased * w.maxRadius);
      w.mat.opacity = Math.max(0, (1 - t) * 0.92);
      w.innerMat.opacity = Math.max(0, (1 - Math.pow(t, 1.35)) * 0.86);
    }

    for (const l of lasers) {
      if (l.remaining <= 0) continue;
      l.remaining = Math.max(0, l.remaining - dt);
      const ratio = l.remaining / Math.max(0.05, l.duration);
      l.coreMat.opacity = ratio * 0.98;
      l.haloMat.opacity = ratio * 0.7;
      l.flameMat.opacity = ratio * 0.74;
      if (l.remaining <= 0) {
        l.core.visible = false;
        l.halo.visible = false;
        l.flame.visible = false;
      }
    }

    for (const s of slashArcs) {
      if (!s.active) continue;
      s.age += dt;
      if (s.age >= s.maxAge) {
        s.active = false;
        s.group.visible = false;
        continue;
      }
      const t = s.age / s.maxAge;
      const eased = 1 - Math.pow(1 - t, 3);
      s.group.scale.setScalar(s.baseRadius * (0.8 + eased * 0.65));
      const sweepDir = s.flip ? -1 : 1;
      s.group.rotation.y += sweepDir * dt * 5.8;
      s.group.rotation.x = s.startPitch * (1 - eased * 0.35);
      s.group.rotation.z = s.startRoll + sweepDir * eased * -0.68;
      s.outerMat.opacity = Math.max(0, (1 - Math.pow(t, 1.3)) * 0.95);
      s.midMat.opacity = Math.max(0, (1 - Math.pow(t, 1.45)) * 0.92);
      s.coreMat.opacity = Math.max(0, (1 - Math.pow(t, 1.65)) * 1.0);
    }
  };

  const clear = () => {
    for (const p of projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const w of waves) {
      w.active = false;
      w.group.visible = false;
    }
    for (const l of lasers) {
      l.remaining = 0;
      l.core.visible = false;
      l.halo.visible = false;
      l.flame.visible = false;
    }
    for (const s of slashArcs) {
      s.active = false;
      s.group.visible = false;
    }
  };

  const dispose = () => {
    magmaTex.dispose();
    flameShellTex.dispose();
    glowTex.dispose();
    waveTex.dispose();
    fireballGeo.dispose();
    flameShellGeo.dispose();
    crateGeo.dispose();
    boltGeo.dispose();
    missileGeo.dispose();
    harpoonGeo.dispose();
    tailGeo.dispose();
    waveGeo.dispose();
    laserGeo.dispose();
    slashGeo.dispose();
    for (const l of lasers) {
      l.coreMat.dispose();
      l.haloMat.dispose();
      l.flameMat.dispose();
    }
    for (const s of slashArcs) {
      s.outerMat.dispose();
      s.midMat.dispose();
      s.coreMat.dispose();
    }
    for (const p of projectiles) {
      p.mat.dispose();
      p.shellMat.dispose();
      p.tailMat.dispose();
      p.glowMat.dispose();
    }
    for (const w of waves) {
      w.mat.dispose();
      w.innerMat.dispose();
    }
    scene.remove(group);
  };

  return {
    projectiles,
    spawnProjectile,
    spawnWave,
    spawnSlashArc,
    spawnCrossSlash,
    showLaser,
    updateProjectiles,
    updateLaserAndWaves,
    clear,
    dispose,
  };
}
