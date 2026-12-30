import * as THREE from 'three';
import type { WeaponSpec } from '../../sim/weapons.ts';
import { getWeaponFireProfile } from '../../sim/weaponVisuals.ts';
import type { ActiveProjectile } from './types.ts';

export interface ProjectileGeos {
  fireballGeo: THREE.BufferGeometry;
  crateGeo: THREE.BufferGeometry;
  boltGeo: THREE.BufferGeometry;
  missileGeo: THREE.BufferGeometry;
  harpoonGeo: THREE.BufferGeometry;
}

export function createProjectilePool(
  group: THREE.Group,
  magmaTex: THREE.CanvasTexture,
  flameShellTex: THREE.CanvasTexture,
  glowTex: THREE.CanvasTexture,
  fireballGeo: THREE.BufferGeometry,
  flameShellGeo: THREE.BufferGeometry,
  tailGeo: THREE.BufferGeometry,
): ActiveProjectile[] {
  const projectiles: ActiveProjectile[] = [];
  for (let i = 0; i < 42; i++) {
    const pGroup = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffd56b', emissive: '#ff4d00', emissiveIntensity: 2.0, map: magmaTex, roughness: 0.35, metalness: 0.15,
    });
    const coreMesh = new THREE.Mesh(fireballGeo, mat);
    const shellMat = new THREE.MeshBasicMaterial({
      map: flameShellTex, color: '#ff6a00', transparent: true, opacity: 0.86, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const shellMesh = new THREE.Mesh(flameShellGeo, shellMat);
    const tailMat = new THREE.MeshBasicMaterial({
      map: flameShellTex, color: '#ff7b00', transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    const tailMesh = new THREE.Mesh(tailGeo, tailMat);
    const glowMat = new THREE.SpriteMaterial({
      map: glowTex, color: '#ff8a1f', transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    const glowSprite = new THREE.Sprite(glowMat);
    pGroup.add(coreMesh, shellMesh, tailMesh, glowSprite);
    pGroup.visible = false;
    group.add(pGroup);
    projectiles.push({
      mesh: pGroup, coreMesh, shellMesh, tailMesh, glowSprite, mat, shellMat, tailMat, glowMat,
      baseScale: 1, tailBaseLen: 1, glowBaseSize: 2.5, isFireball: true, spinPhase: i * 1.37,
      spec: null as unknown as WeaponSpec, vel: new THREE.Vector3(), age: 0, maxAge: 1,
      ownerId: '', homingId: null, active: false,
    });
  }
  return projectiles;
}

export function configureProjectile(
  p: ActiveProjectile,
  pos: THREE.Vector3,
  vel: THREE.Vector3,
  spec: WeaponSpec,
  ownerId: string,
  homingId: string | null,
  magmaTex: THREE.CanvasTexture,
  geos: ProjectileGeos,
): void {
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
  p.coreMesh.scale.setScalar(1.0);
  p.shellMesh.visible = true;

  if (profile.visualKind === 'fireball') {
    p.coreMesh.geometry = geos.fireballGeo;
    p.mat.map = magmaTex;
    p.mat.color.set(profile.coreColor);
    p.mat.emissive.set(profile.flameColor);
    p.mat.emissiveIntensity = 2.6;
    p.mat.roughness = 0.28;
    p.mat.metalness = 0.08;
    p.shellMesh.scale.set(1.12, 1.12, 1.18);
    p.tailMesh.scale.set(1.08, 1.08, profile.tailLength);
  } else if (profile.visualKind === 'fire_crate') {
    p.coreMesh.geometry = geos.crateGeo;
    p.mat.map = magmaTex;
    p.mat.color.set('#fb923c');
    p.mat.emissive.set('#ff4500');
    p.mat.emissiveIntensity = 1.6;
    p.mat.roughness = 0.45;
    p.mat.metalness = 0.2;
    p.shellMesh.scale.set(1.18, 1.05, 1.25);
    p.tailMesh.scale.set(1.1, 1.1, profile.tailLength);
  } else if (profile.visualKind === 'inferno_rocket' || profile.visualKind === 'fire_shell') {
    p.coreMesh.geometry = geos.missileGeo;
    p.mat.map = null;
    p.mat.color.set('#e2e8f0');
    p.mat.emissive.set(profile.flameColor);
    p.mat.emissiveIntensity = 1.9;
    p.mat.roughness = 0.35;
    p.mat.metalness = 0.55;
    p.shellMesh.scale.set(0.62, 0.62, 1.18);
    p.tailMesh.scale.set(0.75, 0.75, profile.tailLength);
  } else if (profile.visualKind === 'fire_harpoon') {
    p.coreMesh.geometry = geos.harpoonGeo;
    p.mat.map = null;
    p.mat.color.set('#fef08a');
    p.mat.emissive.set(profile.flameColor);
    p.mat.emissiveIntensity = 2.1;
    p.mat.roughness = 0.25;
    p.mat.metalness = 0.65;
    p.shellMesh.scale.set(0.55, 0.55, 1.25);
    p.tailMesh.scale.set(0.62, 0.62, profile.tailLength);
  } else {
    p.coreMesh.geometry = geos.boltGeo;
    p.mat.map = magmaTex;
    p.mat.color.set(profile.coreColor);
    p.mat.emissive.set(profile.flameColor);
    p.mat.emissiveIntensity = 2.75;
    p.mat.roughness = 0.22;
    p.mat.metalness = 0.1;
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
}
