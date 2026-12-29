import * as THREE from 'three';
import { createShockwaveTexture } from './realisticFx.ts';
import type { WeaponSpec } from '../sim/weapons.ts';

export interface ActiveProjectile {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  spec: WeaponSpec;
  vel: THREE.Vector3;
  age: number;
  maxAge: number;
  ownerId: string;
  homingId: string | null;
  active: boolean;
}

export interface ActiveWave {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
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
  updateLaserAndWaves: (dt: number) => void;
  clear: () => void;
  dispose: () => void;
}

export function createWeaponVisualSystem(scene: THREE.Scene): WeaponVisualSystem {
  const group = new THREE.Group();
  scene.add(group);

  const sphereGeo = new THREE.IcosahedronGeometry(0.55, 1);
  const crateGeo = new THREE.BoxGeometry(0.9, 0.72, 1.15);
  const boltGeo = new THREE.CapsuleGeometry(0.14, 1.1, 4, 8);
  boltGeo.rotateX(Math.PI / 2);
  const missileGeo = new THREE.CylinderGeometry(0.14, 0.2, 1.5, 8);
  missileGeo.rotateX(Math.PI / 2);
  const harpoonGeo = new THREE.ConeGeometry(0.14, 1.9, 6);
  harpoonGeo.rotateX(-Math.PI / 2);

  const projectiles: ActiveProjectile[] = [];
  for (let i = 0; i < 36; i++) {
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#fbbf24',
      emissiveIntensity: 0.6,
      roughness: 0.45,
      metalness: 0.3,
    });
    const mesh = new THREE.Mesh(boltGeo, mat);
    mesh.visible = false;
    group.add(mesh);
    projectiles.push({
      mesh,
      mat,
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

  const waveTex = createShockwaveTexture();
  const waveGeo = new THREE.PlaneGeometry(2, 2);
  const waves: ActiveWave[] = [];
  for (let i = 0; i < 8; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: waveTex,
      color: '#38bdf8',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const mesh = new THREE.Mesh(waveGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.visible = false;
    group.add(mesh);
    waves.push({ mesh, mat, age: 0, maxAge: 0.7, maxRadius: 12, active: false });
  }
  let waveCursor = 0;

  // Pool of 6 instant scorching laser beams so mutual battles show simultaneous fire
  const laserGeo = new THREE.CylinderGeometry(0.12, 0.12, 1, 8, 1, true);
  laserGeo.rotateX(Math.PI / 2);
  const lasers: {
    core: THREE.Mesh;
    halo: THREE.Mesh;
    coreMat: THREE.MeshBasicMaterial;
    haloMat: THREE.MeshBasicMaterial;
    remaining: number;
    duration: number;
  }[] = [];
  for (let i = 0; i < 6; i++) {
    const coreMat = new THREE.MeshBasicMaterial({
      color: '#fff1f2',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const haloMat = new THREE.MeshBasicMaterial({
      color: '#f43f5e',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const core = new THREE.Mesh(laserGeo, coreMat);
    const halo = new THREE.Mesh(laserGeo, haloMat);
    core.visible = false;
    halo.visible = false;
    group.add(core);
    group.add(halo);
    lasers.push({ core, halo, coreMat, haloMat, remaining: 0, duration: 0.25 });
  }
  let laserCursor = 0;

  // Build a razor-sharp tapered crescent Katana slash arc (wide blazing middle, sharp needle tips)
  const buildCrescentGeometry = (): THREE.BufferGeometry => {
    const segs = 28;
    const positions: number[] = [];
    const indices: number[] = [];
    const span = Math.PI * 1.18;
    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const angle = -span * 0.5 + u * span;
      const taper = Math.pow(Math.sin(u * Math.PI), 0.72);
      const outerR = 1.05;
      const innerR = outerR - 0.56 * taper;
      const c = Math.cos(angle);
      const s = Math.sin(angle);
      positions.push(c * innerR, s * innerR, 0);
      positions.push(c * outerR, s * outerR, 0);
      if (i < segs) {
        const b = i * 2;
        indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };
  const slashGeo = buildCrescentGeometry();
  const slashArcs: {
    group: THREE.Group;
    outerMesh: THREE.Mesh;
    coreMesh: THREE.Mesh;
    outerMat: THREE.MeshBasicMaterial;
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
      color: '#38bdf8',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: '#f0f9ff',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const outerMesh = new THREE.Mesh(slashGeo, outerMat);
    outerMesh.rotation.x = -Math.PI / 2;
    const coreMesh = new THREE.Mesh(slashGeo, coreMat);
    coreMesh.rotation.x = -Math.PI / 2;
    coreMesh.scale.set(0.95, 0.95, 1);
    slashGroup.add(outerMesh);
    slashGroup.add(coreMesh);
    slashGroup.visible = false;
    group.add(slashGroup);
    slashArcs.push({
      group: slashGroup,
      outerMesh,
      coreMesh,
      outerMat,
      coreMat,
      age: 0,
      maxAge: 0.32,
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
    p.active = true;
    p.spec = spec;
    p.vel.copy(vel);
    p.age = 0;
    p.maxAge = spec.ttlSec;
    p.ownerId = ownerId;
    p.homingId = homingId;

    if (spec.weaponId === 'boulder_cannon' || spec.weaponId === 'hay_launcher') {
      p.mesh.geometry = sphereGeo;
      p.mesh.scale.setScalar(spec.weaponId === 'boulder_cannon' ? 1.15 : 1.0);
      p.mat.color.set(spec.color);
      p.mat.emissive.set(spec.weaponId === 'hay_launcher' ? '#ff6a00' : '#111111');
      p.mat.emissiveIntensity = spec.weaponId === 'hay_launcher' ? 1.4 : 0.05;
    } else if (spec.weaponId === 'crate_mortar') {
      p.mesh.geometry = crateGeo;
      p.mesh.scale.setScalar(1.0);
      p.mat.color.set(spec.color);
      p.mat.emissive.set('#ff4d00');
      p.mat.emissiveIntensity = 0.55;
    } else if (spec.weaponId === 'heat_missile' || spec.weaponId === 'air_rocket') {
      p.mesh.geometry = missileGeo;
      p.mesh.scale.setScalar(spec.weaponId === 'heat_missile' ? 1.15 : 0.92);
      p.mat.color.set('#e2e8f0');
      p.mat.emissive.set(spec.color);
      p.mat.emissiveIntensity = 1.6;
    } else if (spec.weaponId === 'harpoon_rail') {
      p.mesh.geometry = harpoonGeo;
      p.mesh.scale.setScalar(1.0);
      p.mat.color.set('#e2e8f0');
      p.mat.emissive.set('#64748b');
      p.mat.emissiveIntensity = 0.35;
    } else if (spec.weaponId === 'naval_cannon') {
      p.mesh.geometry = sphereGeo;
      p.mesh.scale.setScalar(0.95);
      p.mat.color.set('#1f2937');
      p.mat.emissive.set('#f97316');
      p.mat.emissiveIntensity = 1.15;
    } else if (spec.weaponId === 'tank_cannon') {
      p.mesh.geometry = sphereGeo;
      p.mesh.scale.setScalar(1.38);
      p.mat.color.set('#fde047');
      p.mat.emissive.set('#f97316');
      p.mat.emissiveIntensity = 2.4;
    } else if (spec.weaponId === 'bazoka_blok') {
      p.mesh.geometry = missileGeo;
      p.mesh.scale.setScalar(1.52);
      p.mat.color.set('#e2e8f0');
      p.mat.emissive.set('#ef4444');
      p.mat.emissiveIntensity = 1.9;
    } else if (spec.weaponId === 'lava_breath') {
      // Monster Raksasa Palu Magma & Lava colossal molten fireball
      p.mesh.geometry = sphereGeo;
      p.mesh.scale.setScalar(1.88);
      p.mat.color.set('#fef08a');
      p.mat.emissive.set('#ff4500');
      p.mat.emissiveIntensity = 2.6;
    } else if (spec.weaponId === 'citizen_blaster') {
      // Superhero Petir blazing golden thunderbolt
      p.mesh.geometry = boltGeo;
      p.mesh.scale.setScalar(1.48);
      p.mat.color.set('#fef08a');
      p.mat.emissive.set('#facc15');
      p.mat.emissiveIntensity = 2.8;
    } else {
      // plasma / MG tracer / energy bolt
      p.mesh.geometry = boltGeo;
      p.mesh.scale.setScalar(spec.weaponId === 'dual_mg' ? 0.58 : 0.85);
      p.mat.color.set(spec.color);
      p.mat.emissive.set(spec.color);
      p.mat.emissiveIntensity = 2.4;
    }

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
    w.mat.color.set(colorHex);
    w.mat.opacity = 0.85;
    w.mesh.position.set(pos.x, pos.y + 0.35, pos.z);
    w.mesh.scale.setScalar(0.8);
    w.mesh.visible = true;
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
    l.core.lookAt(target);
    l.halo.lookAt(target);
    l.core.scale.set(thin ? 0.14 : 0.75, thin ? 0.14 : 0.75, len);
    l.halo.scale.set(thin ? 0.42 : 2.8, thin ? 0.42 : 2.8, len);
    l.haloMat.color.set(colorHex);
    l.coreMat.opacity = 0.96;
    l.haloMat.opacity = thin ? 0.48 : 0.55;
    l.core.visible = true;
    l.halo.visible = true;
    l.remaining = durationSec;
    l.duration = durationSec;
  };

  const spawnSlashArc = (
    origin: THREE.Vector3,
    yaw: number,
    radius = 4.6,
    colorHex = '#38bdf8',
    durationSec = 0.34,
    flip = false,
    pitchX = 0,
  ) => {
    const s = slashArcs[slashCursor++ % slashArcs.length];
    s.active = true;
    s.age = 0;
    s.maxAge = Math.max(0.18, durationSec);
    s.baseRadius = radius;
    s.flip = flip;
    s.startPitch = pitchX;
    s.startRoll = flip ? -0.58 : 0.58;
    s.outerMat.color.set(colorHex);
    s.outerMat.opacity = 0.96;
    s.coreMat.opacity = 1.0;
    // Align arc crescent in front of character heading (-sin(yaw), -cos(yaw))
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    s.group.position.set(origin.x + fwdX * 1.45, origin.y + 1.65, origin.z + fwdZ * 1.45);
    s.group.rotation.order = 'YXZ';
    s.group.rotation.set(pitchX, yaw + Math.PI * 0.5 + (flip ? 0.52 : -0.52), s.startRoll);
    s.group.scale.setScalar(radius * 0.88);
    s.group.visible = true;
  };

  const spawnCrossSlash = (
    origin: THREE.Vector3,
    yaw: number,
    radius = 5.2,
    colorHex = '#38bdf8',
    durationSec = 0.44,
    isFinisher = false,
  ) => {
    const scale = isFinisher ? 1.24 : 1.0;
    spawnSlashArc(origin, yaw, radius * scale, colorHex, durationSec, false, isFinisher ? 0.42 : 0.24);
    spawnSlashArc(
      new THREE.Vector3(origin.x, origin.y + 0.35, origin.z),
      yaw,
      radius * (isFinisher ? 1.16 : 0.9),
      isFinisher ? '#e0f2fe' : '#7dd3fc',
      durationSec * 1.08,
      true,
      isFinisher ? -0.42 : -0.22,
    );
  };

  const updateLaserAndWaves = (dt: number) => {
    for (const w of waves) {
      if (!w.active) continue;
      w.age += dt;
      if (w.age >= w.maxAge) {
        w.active = false;
        w.mesh.visible = false;
        continue;
      }
      const t = w.age / w.maxAge;
      const eased = 1 - Math.pow(1 - t, 2);
      w.mesh.scale.setScalar(0.8 + eased * w.maxRadius);
      w.mat.opacity = Math.max(0, (1 - t) * 0.88);
    }

    for (const l of lasers) {
      if (l.remaining <= 0) continue;
      l.remaining = Math.max(0, l.remaining - dt);
      const ratio = l.remaining / Math.max(0.05, l.duration);
      l.coreMat.opacity = ratio * 0.95;
      l.haloMat.opacity = ratio * 0.55;
      if (l.remaining <= 0) {
        l.core.visible = false;
        l.halo.visible = false;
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
      s.group.scale.setScalar(s.baseRadius * (0.78 + eased * 0.62));
      const sweepDir = s.flip ? -1 : 1;
      s.group.rotation.y += sweepDir * dt * 5.8;
      s.group.rotation.x = s.startPitch * (1 - eased * 0.35);
      s.group.rotation.z = s.startRoll + sweepDir * eased * -0.68;
      s.outerMat.opacity = Math.max(0, (1 - Math.pow(t, 1.4)) * 0.96);
      s.coreMat.opacity = Math.max(0, (1 - Math.pow(t, 1.6)) * 1.0);
    }
  };

  const clear = () => {
    for (const p of projectiles) {
      p.active = false;
      p.mesh.visible = false;
    }
    for (const w of waves) {
      w.active = false;
      w.mesh.visible = false;
    }
    for (const l of lasers) {
      l.remaining = 0;
      l.core.visible = false;
      l.halo.visible = false;
    }
    for (const s of slashArcs) {
      s.active = false;
      s.group.visible = false;
    }
  };

  const dispose = () => {
    sphereGeo.dispose();
    crateGeo.dispose();
    boltGeo.dispose();
    missileGeo.dispose();
    harpoonGeo.dispose();
    waveGeo.dispose();
    waveTex.dispose();
    laserGeo.dispose();
    slashGeo.dispose();
    for (const l of lasers) {
      l.coreMat.dispose();
      l.haloMat.dispose();
    }
    for (const s of slashArcs) {
      s.outerMat.dispose();
      s.coreMat.dispose();
    }
    for (const p of projectiles) p.mat.dispose();
    for (const w of waves) w.mat.dispose();
    scene.remove(group);
  };

  return {
    projectiles,
    spawnProjectile,
    spawnWave,
    spawnSlashArc,
    spawnCrossSlash,
    showLaser,
    updateLaserAndWaves,
    clear,
    dispose,
  };
}
