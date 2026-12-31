import { ASSET_CATALOG, createSceneObjectFromCatalog } from '../../sim/catalog.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import type { SceneObject } from '../../sim/types.ts';
import { buildSceneObjectRig, type ModelRig } from '../models.ts';
import type { OfflineWorldBundle } from './worldScene.ts';

export interface VideoGenActorOption {
  assetId: string;
  name: string;
  group: 'character' | 'vehicle' | 'aircraft';
}

export function listVideoGenActorOptions(): VideoGenActorOption[] {
  const out: VideoGenActorOption[] = [];
  for (const item of ASSET_CATALOG) {
    if (item.interaction === 'character' || item.interaction === 'vehicle' || item.interaction === 'aircraft') {
      out.push({
        assetId: item.id,
        name: item.name,
        group: item.interaction,
      });
    }
  }
  return out;
}

/**
 * Ensures the user's chosen character/vehicle/aircraft (`actorId`) exists in the offline world
 * and returns its SceneObject + ModelRig. If `'random'` or omitted, picks a visible eligible actor.
 */
export function resolveOrSpawnOfflineActor(
  world: OfflineWorldBundle,
  actorId?: string | 'random',
  preferredKind: 'any' | 'character' | 'vehicle' = 'any',
): { obj: SceneObject; rig: ModelRig } {
  const effWater = world.terrain.customMapWaterLevel;
  const pickGroundY = (x: number, z: number) => {
    const gy = sampleTerrainHeight(world.terrain, x, z);
    return effWater != null ? Math.max(effWater + 0.15, gy) : gy;
  };

  if (actorId && actorId !== 'random') {
    const existing = world.objects.find((o) => o.visible && o.assetId === actorId);
    if (existing) {
      const existingRig = world.rigMap.get(existing.id);
      if (existingRig) return { obj: existing, rig: existingRig };
    }
    const gy = pickGroundY(0, 0);
    const created = createSceneObjectFromCatalog(actorId, { x: 0, y: gy, z: 0 }, { visible: true, isMainVehicle: true });
    const rig = buildSceneObjectRig(created);
    rig.root.position.set(0, gy, 0);
    rig.root.scale.setScalar(created.scale || 1);
    world.scene.add(rig.root);
    world.objects.unshift(created);
    world.rigMap.set(created.id, rig);
    return { obj: created, rig };
  }

  const eligible = world.objects.filter((o) => {
    if (!o.visible) return false;
    if (preferredKind === 'character') return o.interaction === 'character';
    if (preferredKind === 'vehicle') return o.interaction === 'vehicle' || o.interaction === 'aircraft';
    return o.interaction === 'vehicle' || o.interaction === 'character' || o.interaction === 'aircraft';
  });
  const chosen = eligible[0] ?? world.objects.find((o) => o.visible) ?? world.objects[0];
  const rig = world.rigMap.get(chosen.id);
  if (rig) return { obj: chosen, rig };

  const created = createSceneObjectFromCatalog('suv_red', { x: 0, y: pickGroundY(0, 0), z: 0 }, { visible: true, isMainVehicle: true });
  const fallbackRig = buildSceneObjectRig(created);
  world.scene.add(fallbackRig.root);
  world.objects.unshift(created);
  world.rigMap.set(created.id, fallbackRig);
  return { obj: created, rig: fallbackRig };
}

export function createOverlayCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Tidak dapat membuat kanvas komposit 2D untuk render video.');
  return { canvas, ctx };
}

export function animateRigLocomotion(rig: ModelRig, speed: number, clockSec: number, dt: number): void {
  if (rig.wheels.length > 0) {
    for (const w of rig.wheels) w.rotation.x += speed * dt * 1.4;
  }
  if (rig.propellers.length > 0) {
    for (const p of rig.propellers) p.rotation.y += dt * 18;
  }
  if (rig.limbs.length > 0) {
    const amp = Math.min(0.65, speed * 0.055);
    rig.limbs.forEach((limb, idx) => {
      limb.rotation.x = Math.sin(clockSec * 9.5 + idx * Math.PI) * amp;
    });
  }
}
