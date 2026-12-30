import type * as THREE from 'three';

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
