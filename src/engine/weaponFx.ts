import * as THREE from 'three';
import { createFlameTexture, createShockwaveTexture } from './realisticFx.ts';
import type { WeaponSpec } from '../sim/weapons.ts';
import {
  buildCrescentGeometry,
  buildFlameTailGeometry,
  buildOrganicFireballGeometry,
  createFlameShellTexture,
  createMagmaCoreTexture,
} from './weaponFx/assets.ts';
import { configureProjectile, createProjectilePool } from './weaponFx/projectiles.ts';
import type { ActiveWave, WeaponVisualSystem } from './weaponFx/types.ts';

export type { ActiveProjectile, ActiveWave, WeaponVisualSystem } from './weaponFx/types.ts';

export function createWeaponVisualSystem(scene: THREE.Scene): WeaponVisualSystem {
  const group = new THREE.Group();
  scene.add(group);
  const magmaTex = createMagmaCoreTexture();
  const flameShellTex = createFlameShellTexture();
  const glowTex = createFlameTexture();
  const waveTex = createShockwaveTexture();

  const fireballGeo = buildOrganicFireballGeometry(0.56);
  const flameShellGeo = buildOrganicFireballGeometry(0.76);
  const crateGeo = new THREE.BoxGeometry(0.92, 0.72, 1.18);
  const boltGeo = new THREE.CapsuleGeometry(0.16, 1.18, 5, 10);
  boltGeo.rotateX(Math.PI / 2);
  const missileGeo = new THREE.CylinderGeometry(0.13, 0.21, 1.56, 10);
  missileGeo.rotateX(Math.PI / 2);
  const harpoonGeo = new THREE.ConeGeometry(0.15, 1.95, 8);
  harpoonGeo.rotateX(Math.PI / 2);
  const tailGeo = buildFlameTailGeometry(0.46, 2.2);

  const projectiles = createProjectilePool(group, magmaTex, flameShellTex, glowTex, fireballGeo, flameShellGeo, tailGeo);
  let projCursor = 0;

  const waveGeo = new THREE.PlaneGeometry(2, 2);
  const waves: ActiveWave[] = Array.from({ length: 12 }, () => {
    const wGroup = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ map: waveTex, color: '#ff5500', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const innerMat = new THREE.MeshBasicMaterial({ map: waveTex, color: '#fef08a', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const mesh = new THREE.Mesh(waveGeo, mat);
    mesh.rotation.x = -Math.PI / 2;
    const innerMesh = new THREE.Mesh(waveGeo, innerMat);
    innerMesh.rotation.x = -Math.PI / 2;
    innerMesh.position.y = 0.08;
    innerMesh.scale.setScalar(0.72);
    wGroup.add(mesh, innerMesh);
    wGroup.visible = false;
    group.add(wGroup);
    return { group: wGroup, mesh, innerMesh, mat, innerMat, age: 0, maxAge: 0.7, maxRadius: 12, active: false };
  });
  let waveCursor = 0;

  const laserGeo = new THREE.CylinderGeometry(0.12, 0.12, 1, 8, 1, true);
  laserGeo.rotateX(Math.PI / 2);
  const lasers = Array.from({ length: 6 }, () => {
    const coreMat = new THREE.MeshBasicMaterial({ color: '#fffbe0', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const haloMat = new THREE.MeshBasicMaterial({ color: '#ff6a00', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const flameMat = new THREE.MeshBasicMaterial({ map: flameShellTex, color: '#ff2e00', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    const core = new THREE.Mesh(laserGeo, coreMat);
    const halo = new THREE.Mesh(laserGeo, haloMat);
    const flame = new THREE.Mesh(laserGeo, flameMat);
    core.visible = halo.visible = flame.visible = false;
    group.add(core, halo, flame);
    return { core, halo, flame, coreMat, haloMat, flameMat, remaining: 0, duration: 0.25 };
  });
  let laserCursor = 0;

  const slashGeo = buildCrescentGeometry();
  const slashArcs = Array.from({ length: 16 }, () => {
    const slashGroup = new THREE.Group();
    const outerMat = new THREE.MeshBasicMaterial({ map: flameShellTex, color: '#ff3d00', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const midMat = new THREE.MeshBasicMaterial({ color: '#ff7b00', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const coreMat = new THREE.MeshBasicMaterial({ color: '#fff9c4', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
    const outerMesh = new THREE.Mesh(slashGeo, outerMat);
    outerMesh.rotation.x = -Math.PI / 2; outerMesh.scale.set(1.08, 1.08, 1);
    const midMesh = new THREE.Mesh(slashGeo, midMat);
    midMesh.rotation.x = -Math.PI / 2;
    const coreMesh = new THREE.Mesh(slashGeo, coreMat);
    coreMesh.rotation.x = -Math.PI / 2; coreMesh.scale.set(0.93, 0.93, 1);
    slashGroup.add(outerMesh, midMesh, coreMesh);
    slashGroup.visible = false;
    group.add(slashGroup);
    return { group: slashGroup, outerMesh, midMesh, coreMesh, outerMat, midMat, coreMat, age: 0, maxAge: 0.34, baseRadius: 4.2, startRoll: 0.42, startPitch: 0, flip: false, active: false };
  });
  let slashCursor = 0;

  const spawnSlashArc = (origin: THREE.Vector3, yaw: number, radius = 4.6, colorHex = '#ff4d00', durationSec = 0.34, flip = false, pitchX = 0) => {
    const s = slashArcs[slashCursor++ % slashArcs.length];
    s.active = true; s.age = 0; s.maxAge = Math.max(0.2, durationSec);
    s.baseRadius = radius; s.flip = flip; s.startPitch = pitchX; s.startRoll = flip ? -0.58 : 0.58;
    s.outerMat.color.set('#ff3300');
    s.midMat.color.set(/^#(f|e|d)/i.test(colorHex) ? colorHex : '#ff7b00');
    s.coreMat.color.set('#fff9c4');
    s.outerMat.opacity = 0.95; s.midMat.opacity = 0.94; s.coreMat.opacity = 1.0;
    s.group.position.set(origin.x - Math.sin(yaw) * 1.45, origin.y + 1.65, origin.z - Math.cos(yaw) * 1.45);
    s.group.rotation.order = 'YXZ';
    s.group.rotation.set(pitchX, yaw + Math.PI * 0.5 + (flip ? 0.52 : -0.52), s.startRoll);
    s.group.scale.setScalar(radius * 0.9);
    s.group.visible = true;
  };

  return {
    projectiles,
    spawnProjectile(pos: THREE.Vector3, vel: THREE.Vector3, spec: WeaponSpec, ownerId: string, homingId: string | null) {
      configureProjectile(projectiles[projCursor++ % projectiles.length], pos, vel, spec, ownerId, homingId, magmaTex, {
        fireballGeo, crateGeo, boltGeo, missileGeo, harpoonGeo,
      });
    },
    spawnWave(pos, maxRadius, maxAge, colorHex) {
      const w = waves[waveCursor++ % waves.length];
      w.active = true; w.age = 0; w.maxAge = maxAge; w.maxRadius = maxRadius;
      w.mat.color.set(/^#(f|e|d)/i.test(colorHex) ? colorHex : '#ff5a00');
      w.innerMat.color.set('#fef08a');
      w.mat.opacity = 0.92; w.innerMat.opacity = 0.88;
      w.group.position.set(pos.x, pos.y + 0.35, pos.z);
      w.group.scale.setScalar(0.8); w.group.visible = true;
    },
    spawnSlashArc,
    spawnCrossSlash(origin, yaw, radius = 5.2, colorHex = '#ff4d00', durationSec = 0.44, isFinisher = false) {
      spawnSlashArc(origin, yaw, radius * (isFinisher ? 1.28 : 1.04), colorHex, durationSec, false, isFinisher ? 0.42 : 0.24);
      spawnSlashArc(new THREE.Vector3(origin.x, origin.y + 0.35, origin.z), yaw, radius * (isFinisher ? 1.18 : 0.92), isFinisher ? '#fef08a' : '#ff7b00', durationSec * 1.08, true, isFinisher ? -0.42 : -0.22);
    },
    showLaser(origin, target, colorHex, durationSec = 0.25, thin = false) {
      const l = lasers[laserCursor++ % lasers.length];
      const len = Math.max(1, origin.distanceTo(target));
      const mid = origin.clone().add(target).multiplyScalar(0.5);
      l.core.position.copy(mid); l.halo.position.copy(mid); l.flame.position.copy(mid);
      l.core.lookAt(target); l.halo.lookAt(target); l.flame.lookAt(target);
      l.core.scale.set(thin ? 0.16 : 0.72, thin ? 0.16 : 0.72, len);
      l.halo.scale.set(thin ? 0.48 : 2.35, thin ? 0.48 : 2.35, len);
      l.flame.scale.set(thin ? 0.86 : 3.65, thin ? 0.86 : 3.65, len);
      l.haloMat.color.set(/^#(f|e|d)/i.test(colorHex) ? colorHex : '#ff5500');
      l.flameMat.color.set('#ff3300');
      l.coreMat.opacity = 0.98; l.haloMat.opacity = thin ? 0.65 : 0.72; l.flameMat.opacity = thin ? 0.68 : 0.76;
      l.core.visible = l.halo.visible = l.flame.visible = true;
      l.remaining = durationSec; l.duration = durationSec;
    },
    updateProjectiles(dt, clockSec) {
      flameShellTex.offset.y = (clockSec * 2.8) % 1;
      flameShellTex.offset.x = (clockSec * 0.65) % 1;
      magmaTex.offset.x = (clockSec * 0.4) % 1;
      for (const p of projectiles) {
        if (!p.active) continue;
        const ph = clockSec * 18 + p.spinPhase;
        const pulse = 1 + Math.sin(ph) * 0.14 + Math.cos(ph * 1.7) * 0.08;
        if (p.isFireball) {
          p.coreMesh.rotation.x += dt * 5.2; p.coreMesh.rotation.y += dt * 6.8;
          p.shellMesh.rotation.x -= dt * 7.5; p.shellMesh.rotation.z += dt * 9.2;
          p.shellMesh.scale.set(1.12 * pulse, 1.12 * pulse, 1.22 * pulse);
        } else {
          p.shellMesh.rotation.z += dt * 10.5; p.shellMesh.scale.setScalar(0.58 * pulse);
        }
        p.tailMesh.rotation.z += dt * 13.0;
        p.tailMesh.scale.set((p.isFireball ? 1.08 : 0.72) * (0.94 + Math.sin(ph) * 0.1), (p.isFireball ? 1.08 : 0.72) * (0.94 + Math.cos(ph) * 0.1), p.tailBaseLen * (0.88 + Math.abs(Math.sin(ph * 1.35)) * 0.38));
        p.glowSprite.scale.setScalar(p.glowBaseSize * (0.9 + Math.sin(ph * 1.2) * 0.14));
        p.glowMat.rotation += dt * 2.2;
      }
    },
    updateLaserAndWaves(dt) {
      for (const w of waves) {
        if (!w.active) continue;
        w.age += dt;
        if (w.age >= w.maxAge) { w.active = false; w.group.visible = false; continue; }
        const t = w.age / w.maxAge;
        w.group.scale.setScalar(0.8 + (1 - Math.pow(1 - t, 2)) * w.maxRadius);
        w.mat.opacity = Math.max(0, (1 - t) * 0.92);
        w.innerMat.opacity = Math.max(0, (1 - Math.pow(t, 1.35)) * 0.86);
      }
      for (const l of lasers) {
        if (l.remaining <= 0) continue;
        l.remaining = Math.max(0, l.remaining - dt);
        const r = l.remaining / Math.max(0.05, l.duration);
        l.coreMat.opacity = r * 0.98; l.haloMat.opacity = r * 0.7; l.flameMat.opacity = r * 0.74;
        if (l.remaining <= 0) l.core.visible = l.halo.visible = l.flame.visible = false;
      }
      for (const s of slashArcs) {
        if (!s.active) continue;
        s.age += dt;
        if (s.age >= s.maxAge) { s.active = false; s.group.visible = false; continue; }
        const t = s.age / s.maxAge;
        const eased = 1 - Math.pow(1 - t, 3);
        const dir = s.flip ? -1 : 1;
        s.group.scale.setScalar(s.baseRadius * (0.8 + eased * 0.65));
        s.group.rotation.y += dir * dt * 5.8;
        s.group.rotation.x = s.startPitch * (1 - eased * 0.35);
        s.group.rotation.z = s.startRoll + dir * eased * -0.68;
        s.outerMat.opacity = Math.max(0, (1 - Math.pow(t, 1.3)) * 0.95);
        s.midMat.opacity = Math.max(0, (1 - Math.pow(t, 1.45)) * 0.92);
        s.coreMat.opacity = Math.max(0, (1 - Math.pow(t, 1.65)) * 1.0);
      }
    },
    clear() {
      projectiles.forEach((p) => { p.active = false; p.mesh.visible = false; });
      waves.forEach((w) => { w.active = false; w.group.visible = false; });
      lasers.forEach((l) => { l.remaining = 0; l.core.visible = l.halo.visible = l.flame.visible = false; });
      slashArcs.forEach((s) => { s.active = false; s.group.visible = false; });
    },
    dispose() {
      [magmaTex, flameShellTex, glowTex, waveTex].forEach((t) => t.dispose());
      [fireballGeo, flameShellGeo, crateGeo, boltGeo, missileGeo, harpoonGeo, tailGeo, waveGeo, laserGeo, slashGeo].forEach((g) => g.dispose());
      lasers.forEach((l) => { l.coreMat.dispose(); l.haloMat.dispose(); l.flameMat.dispose(); });
      slashArcs.forEach((s) => { s.outerMat.dispose(); s.midMat.dispose(); s.coreMat.dispose(); });
      projectiles.forEach((p) => { p.mat.dispose(); p.shellMat.dispose(); p.tailMat.dispose(); p.glowMat.dispose(); });
      waves.forEach((w) => { w.mat.dispose(); w.innerMat.dispose(); });
      scene.remove(group);
    },
  };
}
