import * as THREE from 'three';
import type { WeaponSpec } from '../../sim/weapons.ts';

export interface ActiveProjectile {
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
  spawnProjectile: (pos: THREE.Vector3, vel: THREE.Vector3, spec: WeaponSpec, ownerId: string, homingId: string | null) => void;
  spawnWave: (pos: THREE.Vector3, maxRadius: number, maxAge: number, colorHex: string) => void;
  spawnSlashArc: (origin: THREE.Vector3, yaw: number, radius?: number, colorHex?: string, durationSec?: number, flip?: boolean, pitchX?: number) => void;
  spawnCrossSlash: (origin: THREE.Vector3, yaw: number, radius?: number, colorHex?: string, durationSec?: number, isFinisher?: boolean) => void;
  showLaser: (origin: THREE.Vector3, target: THREE.Vector3, colorHex: string, durationSec?: number, thin?: boolean) => void;
  updateProjectiles: (dt: number, clockSec: number) => void;
  updateLaserAndWaves: (dt: number) => void;
  clear: () => void;
  dispose: () => void;
}
