import type * as THREE from 'three';
import { triggerSlowMo, type SlowMoState } from '../../sim/realism.ts';
import {
  applyDamageTick,
  shouldTriggerCameraShake,
  type VehicleFireState,
} from '../../sim/traffic.ts';
import { computeSpatialGain } from '../../sim/spatialAudio.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { updateRigColor } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { VehicleDynState } from '../../sim/physics.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface ScorchPoolItem {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
}

export interface DebrisPoolItem {
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  vel: THREE.Vector3;
  spin: THREE.Vector3;
  life: number;
}

export interface FireAndCrashRuntimeState {
  scorchIdx: number;
  debrisIdx: number;
  lastCrashSpot: { x: number; z: number; at: number } | null;
  shockwaveTimer: number;
  cameraShake: number;
  slowMoState: SlowMoState;
}

export interface FireAndCrashDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  fireStateMap: Map<string, VehicleFireState>;
  damageMap: Map<string, number>;
  actorAirHopMap: Map<string, { vy: number; yOff: number }>;
  scorchPool: ScorchPoolItem[];
  debrisPool: DebrisPoolItem[];
  shockwaveMesh: THREE.Mesh;
  camera: THREE.PerspectiveCamera;
  realisticVfx: RealisticVfxSystem;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  getClockElapsed: () => number;
  getProps: () => SimulatorViewportProps;
}

export function spawnCrashDebrisPool(
  debrisPool: DebrisPoolItem[],
  state: Pick<FireAndCrashRuntimeState, 'debrisIdx'>,
  pos: THREE.Vector3,
  count: number,
  colorHex: string,
): void {
  for (let i = 0; i < count; i++) {
    const d = debrisPool[state.debrisIdx++ % debrisPool.length];
    d.mesh.position.set(
      pos.x + (Math.random() - 0.5) * 1.4,
      pos.y + 0.9 + Math.random() * 0.8,
      pos.z + (Math.random() - 0.5) * 1.4,
    );
    d.vel.set(
      (Math.random() - 0.5) * 14,
      6 + Math.random() * 9,
      (Math.random() - 0.5) * 14,
    );
    d.spin.set(
      (Math.random() - 0.5) * 12,
      (Math.random() - 0.5) * 12,
      (Math.random() - 0.5) * 12,
    );
    d.mat.color.set(i % 2 === 0 ? colorHex : '#1f2937');
    d.life = 2.6 + Math.random() * 1.4;
    d.mesh.visible = true;
  }
}

export function applyVehicleFireDamageTick(
  deps: FireAndCrashDeps,
  state: FireAndCrashRuntimeState,
  objs: SceneObject[],
  primaryVehicleId: string | null,
  vid: string,
  deltaDmg: number,
): void {
  const entry = deps.rigMap.get(vid);
  if (!entry || (entry.meta.interaction !== 'vehicle' && entry.meta.interaction !== 'aircraft')) return;
  const clockElapsed = deps.getClockElapsed();
  const cur = deps.getProps();
  const prevFire: VehicleFireState = deps.fireStateMap.get(vid) ?? {
    stage: 'intact', damage: 0, burning: false, fireIntensity: 0,
    extinguishedAt: null, burnStartedAt: null, respawnAt: null,
  };
  const next = applyDamageTick(prevFire, deltaDmg, clockElapsed);
  const justCaughtFire = prevFire.stage !== 'burning' && next.stage === 'burning';
  const justExploded = prevFire.stage !== 'exploded' && next.stage === 'exploded';
  deps.fireStateMap.set(vid, next);
  deps.damageMap.set(vid, next.damage);

  if (justCaughtFire) {
    deps.realisticVfx.emitFlame(entry.rig.root.position, 1.35, 1.1);
    deps.realisticVfx.emitSmoke(entry.rig.root.position, '#272b33', 4, 1.2, 0.65);
    deps.realisticVfx.emitSparks(entry.rig.root.position, 12, 1.0);
    const sc = deps.scorchPool[state.scorchIdx++ % deps.scorchPool.length];
    const gy = deps.sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
    sc.mesh.position.set(entry.rig.root.position.x, gy + 0.06, entry.rig.root.position.z);
    sc.mesh.scale.setScalar(0.95);
    sc.mesh.visible = true;
    sc.mat.opacity = 0.72;
    sc.life = 16;
    state.lastCrashSpot = { x: entry.rig.root.position.x, z: entry.rig.root.position.z, at: clockElapsed };
    cur.audioEngine.playFireCrackle();
    if (!cur.battleSettings?.active) {
      cur.onPlaygroundEvent?.('fire', `${entry.meta.name} TERBAKAR!`, '#f97316');
    }
  }
  if (justExploded) {
    deps.realisticVfx.emitExplosionPlume(entry.rig.root.position);
    spawnCrashDebrisPool(deps.debrisPool, state, entry.rig.root.position, 10, entry.meta.color);
    const sc = deps.scorchPool[state.scorchIdx++ % deps.scorchPool.length];
    const gy = deps.sampleWorldGround(cur.terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
    sc.mesh.position.set(entry.rig.root.position.x, gy + 0.06, entry.rig.root.position.z);
    sc.mesh.scale.setScalar(1.45);
    sc.mesh.visible = true;
    sc.mat.opacity = 0.72;
    sc.life = 18;
    state.lastCrashSpot = { x: entry.rig.root.position.x, z: entry.rig.root.position.z, at: clockElapsed };
    deps.shockwaveMesh.position.set(
      entry.rig.root.position.x,
      entry.rig.root.position.y + 0.45,
      entry.rig.root.position.z,
    );
    deps.shockwaveMesh.scale.setScalar(0.8);
    deps.shockwaveMesh.visible = true;
    state.shockwaveTimer = 0.72;
    updateRigColor(entry.rig, '#2b2d30');
    deps.actorAirHopMap.set(vid, { vy: 8.6, yOff: 0.2 });
    if (shouldTriggerCameraShake([vid], primaryVehicleId)) {
      state.cameraShake = Math.max(state.cameraShake, 0.85);
      if (cur.runSettings.crashSlowMo ?? true) {
        state.slowMoState = triggerSlowMo(entry.rig.root.position, 1.35);
      }
    }
    const expGain = computeSpatialGain(deps.camera.position, entry.rig.root.position, 'explosion');
    if (expGain > 0.02) {
      cur.audioEngine.playExplosion(0.8, {
        priority: expGain > 0.85,
        distanceScale: expGain,
      });
    }
    if (!cur.battleSettings?.active) {
      cur.onPlaygroundEvent?.('boom', `BOOM! ${entry.meta.name}!`, '#ef4444');
    }
    const ds = deps.dynMap.get(vid);
    if (ds) ds.speed *= 0.15;
  }
}
