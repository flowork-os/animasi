import * as THREE from 'three';
import type { VehicleDynState } from '../../sim/physics.ts';
import { isFireRespawnReady, type VehicleFireState } from '../../sim/traffic.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { updateRigColor } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { WeaponVisualSystem } from '../weaponFx.ts';
import type { DebrisPoolItem, ScorchPoolItem } from './fireAndCrashFx.ts';
import type { SceneRigEntry } from './objectSync.ts';

export interface KnockbackState {
  vx: number;
  vy: number;
  vz: number;
  yOff: number;
  spinX: number;
  spinZ: number;
  recoverAt: number;
  cooldownUntil: number;
}

export interface VehicleDamageAndPoolsState {
  fireFlameTickAt: number;
  fireCrackleAt: number;
  shockwaveTimer: number;
}

export interface VehicleDamageAndPoolsDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  knockbackMap: Map<string, KnockbackState>;
  fireStateMap: Map<string, VehicleFireState>;
  damageMap: Map<string, number>;
  actorAirHopMap: Map<string, { vy: number; yOff: number }>;
  waterMesh: THREE.Mesh;
  fireLights: THREE.PointLight[];
  shockwaveMesh: THREE.Mesh;
  shockwaveMat: THREE.MeshBasicMaterial;
  scorchPool: ScorchPoolItem[];
  skidPool: ScorchPoolItem[];
  debrisPool: DebrisPoolItem[];
  realisticVfx: RealisticVfxSystem;
  weaponFx: WeaponVisualSystem;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  onPlayFireCrackle: () => void;
}

export function stepVehicleDamageAndPools(
  deps: VehicleDamageAndPoolsDeps,
  state: VehicleDamageAndPoolsState,
  terrain: TerrainState,
  objs: SceneObject[],
  activeBiomeWaterBaseY: number,
  boundsHalf: number,
  dt: number,
  clockElapsed: number,
): void {
  deps.knockbackMap.forEach((kb, kid) => {
    const entry = deps.rigMap.get(kid);
    if (!entry) return;
    if (clockElapsed >= kb.recoverAt) {
      entry.rig.root.rotation.x = 0;
      entry.rig.root.rotation.z = 0;
      entry.rig.bodyGroup.rotation.set(0, 0, 0);
      entry.rig.bodyGroup.position.y = 0;
      const gy = deps.sampleWorldGround(terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
      entry.rig.root.position.y = gy;
      const ds = deps.dynMap.get(kid);
      if (ds) ds.position.y = gy;
      if (clockElapsed >= kb.cooldownUntil) deps.knockbackMap.delete(kid);
      return;
    }
    entry.rig.root.position.x = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.x + kb.vx * dt));
    entry.rig.root.position.z = Math.max(-boundsHalf + 2, Math.min(boundsHalf - 2, entry.rig.root.position.z + kb.vz * dt));
    kb.vy -= 24 * dt;
    kb.yOff += kb.vy * dt;
    if (kb.yOff < 0) {
      kb.yOff = 0;
      kb.vy = Math.abs(kb.vy) > 2 ? -kb.vy * 0.42 : 0;
      kb.vx *= 0.65;
      kb.vz *= 0.65;
      kb.spinX *= 0.55;
      kb.spinZ *= 0.55;
    }
    const gy = deps.sampleWorldGround(terrain, objs, entry.rig.root.position.x, entry.rig.root.position.z);
    entry.rig.root.position.y = gy + kb.yOff;
    entry.rig.bodyGroup.rotation.x += kb.spinX * dt;
    entry.rig.bodyGroup.rotation.z += kb.spinZ * dt;
    entry.shadowDisc.position.set(entry.rig.root.position.x, gy + 0.04, entry.rig.root.position.z);
  });

  // Self-heal any vehicle/aircraft stuck at max damage without a fire/respawn entry.
  deps.damageMap.forEach((dmg, vid) => {
    if (dmg < 1 || deps.fireStateMap.has(vid)) return;
    const entry = deps.rigMap.get(vid);
    if (!entry || (entry.meta.interaction !== 'vehicle' && entry.meta.interaction !== 'aircraft')) return;
    deps.fireStateMap.set(vid, {
      stage: 'exploded',
      damage: 1,
      burning: true,
      fireIntensity: 1,
      extinguishedAt: null,
      burnStartedAt: clockElapsed,
      respawnAt: clockElapsed + 5.5,
    });
  });

  let activeFireLightCount = 0;
  const shouldEmitFlames = clockElapsed - state.fireFlameTickAt > 0.055;
  if (shouldEmitFlames) state.fireFlameTickAt = clockElapsed;

  deps.fireStateMap.forEach((fs, vid) => {
    const entry = deps.rigMap.get(vid);
    if (!entry) return;
    if (isFireRespawnReady(fs, clockElapsed)) {
      deps.fireStateMap.delete(vid);
      deps.damageMap.delete(vid);
      deps.actorAirHopMap.delete(vid);
      deps.knockbackMap.delete(vid);
      const px = entry.rig.root.position.x;
      const pz = entry.rig.root.position.z;
      const rawGy = deps.sampleWorldGround(terrain, objs, px, pz);
      const isBoatOnWater = entry.meta.assetId === 'kapal_laut' && deps.waterMesh.visible && rawGy < activeBiomeWaterBaseY;
      const ds = deps.dynMap.get(vid);
      if (entry.meta.interaction !== 'aircraft' || entry.meta.isParked) {
        const targetY = isBoatOnWater ? activeBiomeWaterBaseY - 0.12 : rawGy;
        entry.rig.root.position.y = targetY;
        entry.shadowDisc.position.set(px, (isBoatOnWater ? activeBiomeWaterBaseY - 0.08 : rawGy) + 0.04, pz);
        entry.shadowDisc.scale.setScalar(entry.meta.scale);
        if (ds) { ds.position.y = targetY; ds.speed = 0; ds.verticalVel = 0; }
      } else if (entry.rig.root.position.y < rawGy) {
        entry.rig.root.position.y = rawGy;
        if (ds) { ds.position.y = rawGy; ds.speed = 0; ds.verticalVel = 0; }
      }
      entry.rig.root.rotation.x = 0;
      entry.rig.root.rotation.z = 0;
      entry.rig.root.visible = entry.meta.visible;
      entry.shadowDisc.visible = entry.meta.visible && entry.meta.assetId !== 'road_strip';
      entry.rig.bodyGroup.scale.set(1, 1, 1);
      entry.rig.bodyGroup.rotation.set(0, 0, 0);
      entry.rig.bodyGroup.position.y = 0;
      updateRigColor(entry.rig, entry.meta.color);
      deps.realisticVfx.emitMist(entry.rig.root.position, '#bae6fd', 6, 1.15);
      return;
    }
    if ((fs.stage === 'burning' || fs.stage === 'exploded') && activeFireLightCount < deps.fireLights.length) {
      const fl = deps.fireLights[activeFireLightCount++];
      fl.position.set(entry.rig.root.position.x, entry.rig.root.position.y + 2.0, entry.rig.root.position.z);
      fl.intensity = 3.2 + Math.sin(clockElapsed * 20 + vid.length) * 1.1;
    }
    if (shouldEmitFlames && (fs.stage === 'burning' || fs.stage === 'exploded')) {
      const p = entry.rig.root.position;
      deps.realisticVfx.emitFlame(
        new THREE.Vector3(p.x, p.y + 0.95, p.z),
        fs.stage === 'exploded' ? 1.35 : 1.0,
        fs.stage === 'exploded' ? 1.35 : 0.95,
      );
      if (Math.random() < 0.65) {
        deps.realisticVfx.emitSmoke(
          new THREE.Vector3(p.x, p.y + 1.85, p.z),
          fs.stage === 'exploded' ? '#1c2026' : '#2f343c',
          1,
          fs.stage === 'exploded' ? 1.45 : 1.15,
          fs.stage === 'exploded' ? 0.72 : 0.58,
        );
      }
      if (Math.random() < 0.35) {
        deps.realisticVfx.emitSparks(new THREE.Vector3(p.x, p.y + 1.2, p.z), 2, 0.75);
      }
      if (clockElapsed - state.fireCrackleAt > 0.6) {
        state.fireCrackleAt = clockElapsed;
        deps.onPlayFireCrackle();
      }
    }
  });
  for (let i = activeFireLightCount; i < deps.fireLights.length; i++) deps.fireLights[i].intensity = 0;

  if (state.shockwaveTimer > 0) {
    state.shockwaveTimer = Math.max(0, state.shockwaveTimer - dt);
    const progress = 1 - state.shockwaveTimer / 0.72;
    deps.shockwaveMesh.scale.setScalar(1 + progress * 9.5);
    deps.shockwaveMat.opacity = Math.max(0, (1 - progress) * 0.62);
    if (state.shockwaveTimer <= 0) deps.shockwaveMesh.visible = false;
  }

  for (const sc of deps.scorchPool) {
    if (sc.life <= 0) continue;
    sc.life = Math.max(0, sc.life - dt);
    sc.mat.opacity = Math.min(0.72, sc.life * 0.08);
    if (sc.life <= 0) sc.mesh.visible = false;
  }
  for (const sk of deps.skidPool) {
    if (sk.life <= 0) continue;
    sk.life = Math.max(0, sk.life - dt);
    sk.mat.opacity = Math.min(0.55, sk.life * 0.07);
    if (sk.life <= 0) sk.mesh.visible = false;
  }
  for (const d of deps.debrisPool) {
    if (d.life <= 0) continue;
    d.life = Math.max(0, d.life - dt);
    d.vel.y -= 24 * dt;
    d.mesh.position.addScaledVector(d.vel, dt);
    d.mesh.rotation.x += d.spin.x * dt;
    d.mesh.rotation.y += d.spin.y * dt;
    d.mesh.rotation.z += d.spin.z * dt;
    const gy = deps.sampleWorldGround(terrain, objs, d.mesh.position.x, d.mesh.position.z);
    if (d.mesh.position.y < gy + 0.14) {
      d.mesh.position.y = gy + 0.14;
      d.vel.y = Math.abs(d.vel.y) * 0.35;
      d.vel.x *= 0.72;
      d.vel.z *= 0.72;
      d.spin.multiplyScalar(0.65);
    }
    if (d.life <= 0) d.mesh.visible = false;
  }
  deps.realisticVfx.update(dt);
  deps.weaponFx.updateProjectiles(dt, clockElapsed);
  deps.weaponFx.updateLaserAndWaves(dt);
}
