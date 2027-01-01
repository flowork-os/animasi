import * as THREE from 'three';
import { ENTITY_MANIFESTS } from '../../entities/registry.generated.ts';
import { buildSceneObjectRig, type ModelRig } from '../../engine/models.ts';
import type { SceneObject } from '../../sim/types.ts';
import { buildVClipAmbientPlan, getEntityWorldYawForZDir, type AmbientGroundActor, type AmbientSkyActor } from '../../sim/vclip/ambientPlan.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface VClipLivingAmbientHost {
  update: (opts: {
    visible: boolean;
    seed: number;
    slotIndex: number;
    mapId?: string;
    userCameoId?: string;
    timeSec: number;
    scrollZ: number;
    skipGround?: boolean;
  }) => void;
  dispose: () => void;
}

function buildHotAirBalloon(tintHex: string): THREE.Group {
  const g = new THREE.Group();
  const envMat = new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.72 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.75 });
  const basketMat = new THREE.MeshStandardMaterial({ color: '#7c4a26', roughness: 0.9 });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.45, 16, 12), envMat);
  bulb.scale.set(1, 1.24, 1); bulb.position.y = 2.1;
  const band = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.14, 8, 20), stripeMat);
  band.rotation.x = Math.PI * 0.5; band.position.y = 2.15;
  const skirt = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.85, 12), stripeMat);
  skirt.rotation.x = Math.PI; skirt.position.y = 0.72;
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.54, 0.68), basketMat);
  basket.position.y = 0.0;
  g.add(bulb, band, skirt, basket);
  return g;
}

function buildEntityRig(entityId: string, targetDim: number): ModelRig | null {
  const manifest = ENTITY_MANIFESTS[entityId];
  if (!manifest) return null;
  const cat = manifest.category === 'aircraft' ? 'pesawat' : manifest.category === 'animal' ? 'hewan' : 'kendaraan';
  const obj: SceneObject = {
    id: `vclip_amb_${entityId}`, assetId: entityId, name: manifest.name, category: cat,
    kind: manifest.category === 'aircraft' ? 'aircraft' : manifest.category === 'animal' ? 'animal' : 'vehicle',
    position: { x: 0, y: 0, z: 0 }, rotationY: 0, scale: 1, color: manifest.defaultColor,
    halfExtents: manifest.halfExtents ?? { x: 0.6, y: 0.6, z: 0.6 },
    isSolid: false, physicsMode: 'static', interaction: 'decor', mass: 100, maxSpeed: 0,
    motionPreset: 'idle', waypointIds: [], tags: ['vclip_ambient'],
  };
  try {
    const built = buildSceneObjectRig(obj);
    built.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(built.root);
    const size = new THREE.Vector3(); box.getSize(size);
    const s = Math.min(1.5, targetDim / Math.max(size.x, size.y, size.z, 0.25));
    built.root.scale.setScalar(s);
    built.root.position.y = -box.min.y * s;
    return built;
  } catch { return null; }
}

interface MountedSky { spec: AmbientSkyActor; obj: THREE.Object3D; propellers: THREE.Object3D[] }
interface MountedGround { spec: AmbientGroundActor; rig: ModelRig }

export function createVClipLivingAmbientHost(scene: THREE.Scene): VClipLivingAmbientHost {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  let builtKey = '';
  let skyItems: MountedSky[] = [];
  let groundItems: MountedGround[] = [];

  const clear = () => {
    for (const s of skyItems) { root.remove(s.obj); disposeObject3D(s.obj); }
    for (const g of groundItems) { root.remove(g.rig.root); disposeObject3D(g.rig.root); }
    skyItems = []; groundItems = [];
  };

  const update: VClipLivingAmbientHost['update'] = ({ visible, seed, slotIndex, mapId, userCameoId, timeSec, scrollZ, skipGround = false }) => {
    if (!visible) { root.visible = false; return; }
    const key = `${seed}|${slotIndex}|${mapId ?? ''}|${userCameoId ?? ''}|${skipGround ? 'sky' : 'all'}`;
    if (builtKey !== key) {
      builtKey = key;
      clear();
      const plan = buildVClipAmbientPlan(seed, slotIndex, mapId, userCameoId);
      for (const sp of plan.sky) {
        if (sp.kind === 'balloon') {
          const obj = buildHotAirBalloon(sp.tintHex);
          root.add(obj);
          skyItems.push({ spec: sp, obj, propellers: [] });
        } else {
          const isAir = sp.entityId === 'helicopter' || sp.entityId === 'prop_plane' || sp.entityId === 'light_jet';
          const rig = buildEntityRig(sp.entityId, isAir ? 3.4 : 0.95);
          if (rig) { root.add(rig.root); skyItems.push({ spec: sp, obj: rig.root, propellers: rig.propellers }); }
        }
      }
      if (!skipGround) {
        for (const gp of plan.ground) {
          const rig = buildEntityRig(gp.entityId, gp.kind === 'vehicle' ? 3.6 : 1.15);
          if (rig) { root.add(rig.root); groundItems.push({ spec: gp, rig }); }
        }
      }
    }

    for (let i = 0; i < skyItems.length; i++) {
      const s = skyItems[i];
      const dirX = i % 2 === 0 ? 1 : -1;
      if (skipGround) {
        // Cross visibly left-to-right / right-to-left right inside the upper 34% wallpaper band!
        const xSpan = 56;
        const speedX = s.spec.kind === 'balloon' ? 1.8 : Math.max(3.6, s.spec.speedMps * 0.9);
        const x = (((dirX * (timeSec * speedX + s.spec.phase * 14) + xSpan * 0.5) % xSpan) + xSpan) % xSpan - xSpan * 0.5;
        const z = -28 - (i % 3) * 8;
        const altY = s.spec.kind === 'balloon'
          ? 7.8 + (i % 2) * 2.1 + Math.sin(timeSec * 0.7 + s.spec.phase) * 0.55
          : 9.2 + (i % 3) * 1.4 + Math.sin(timeSec * 6.2 + s.spec.phase) * 0.22;
        s.obj.position.set(x, altY, z);
        if (s.spec.kind === 'balloon') {
          s.obj.rotation.y = timeSec * 0.14 + s.spec.phase;
        } else {
          s.obj.rotation.set(0.03, dirX > 0 ? -Math.PI * 0.5 : Math.PI * 0.5, Math.sin(timeSec * 1.4 + s.spec.phase) * 0.08);
          for (const p of s.propellers) p.rotation.y = timeSec * 24;
        }
      } else {
        const zTravel = (((timeSec * s.spec.speedMps + s.spec.phase * 8) % 64) + 64) % 64 - 32;
        if (s.spec.kind === 'balloon') {
          s.obj.position.set(s.spec.sideX + Math.sin(timeSec * 0.28 + s.spec.phase) * 2.2, s.spec.altitudeM + Math.sin(timeSec * 0.65 + s.spec.phase) * 0.6, -zTravel - 16);
          s.obj.rotation.y = timeSec * 0.1 + s.spec.phase;
        } else {
          const flapBob = Math.sin(timeSec * 6.5 + s.spec.phase) * 0.16;
          s.obj.position.set(s.spec.sideX + Math.sin(timeSec * 0.4 + s.spec.phase) * 1.8, s.spec.altitudeM + flapBob, -zTravel - 12);
          s.obj.rotation.set(0.04, Math.PI, Math.sin(timeSec * 1.1 + s.spec.phase) * 0.1);
          for (const p of s.propellers) p.rotation.y = timeSec * 22;
        }
      }
    }

    for (const g of groundItems) {
      const zRaw = g.spec.baseZ + g.spec.dir * timeSec * g.spec.speedMps - scrollZ;
      const z = (((zRaw + 32) % 64) + 64) % 64 - 32;
      const bounce = g.spec.kind === 'animal' ? Math.abs(Math.sin(timeSec * 6.2 + g.spec.phase)) * 0.08 : 0;
      g.rig.root.position.set(g.spec.laneX, bounce, z);
      // Entities in src/entities/{vehicles,animals}/ face -Z at rotY=0, so moving toward +Z requires rotY=PI
      g.rig.root.rotation.set(0, getEntityWorldYawForZDir(g.spec.dir), 0);
      if (g.spec.kind === 'vehicle') {
        const wheelAng = -(timeSec * g.spec.speedMps) / 0.35;
        for (const w of g.rig.wheels) w.rotation.x = wheelAng;
      }
    }
    root.visible = true;
  };

  return { update, dispose: () => { clear(); scene.remove(root); } };
}
