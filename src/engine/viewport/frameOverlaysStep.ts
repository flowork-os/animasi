import type * as THREE from 'three';
import { sampleRecordedLayer } from '../../sim/physics.ts';
import type { AppMode, RecordedLayer, SceneObject } from '../../sim/types.ts';
import { buildSceneObjectRig, type ModelRig } from '../models.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { ParticleItem } from './types.ts';

export interface BubbleItem {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  vy: number;
  driftX: number;
  driftZ: number;
  phase: number;
}

export interface FrameOverlaysDeps {
  ghostsGroup: THREE.Group;
  ghostRigs: Map<string, ModelRig>;
  particles: ParticleItem[];
  bubbles: BubbleItem[];
  partyState: { rainbowTimer: number };
  rainbowMats: THREE.MeshBasicMaterial[];
  rainbowGroup: THREE.Group;
  rigMap: Map<string, SceneRigEntry>;
  quizBeaconGroup: THREE.Group;
  quizRing: THREE.Mesh;
  quizDiamond: THREE.Mesh;
}

export function stepFrameOverlays(
  deps: FrameOverlaysDeps,
  recordedLayers: RecordedLayer[],
  mode: AppMode,
  quizTargetId: string | null | undefined,
  layerReplayElapsed: number,
  dt: number,
  clockElapsed: number,
): number {
  let nextReplayElapsed = layerReplayElapsed;
  if (recordedLayers.length > 0 && mode === 'play') {
    nextReplayElapsed += dt;
    const keepGhosts = new Set(recordedLayers.map((l) => l.id));
    deps.ghostRigs.forEach((g, gid) => {
      if (!keepGhosts.has(gid)) {
        deps.ghostsGroup.remove(g.root);
        deps.ghostRigs.delete(gid);
      }
    });
    for (const layer of recordedLayers) {
      let g = deps.ghostRigs.get(layer.id);
      if (!g) {
        const dummyMeta: SceneObject = {
          id: layer.id,
          name: layer.name,
          assetId: layer.assetId,
          category: 'kendaraan',
          interaction: 'vehicle',
          position: { x: 0, y: 0, z: 0 },
          rotationY: 0,
          scale: 1,
          color: layer.color,
          visible: true,
          waypoints: [],
          halfExtents: { x: 1, y: 1, z: 2 },
          mass: 1000,
          maxSpeed: 20,
        };
        g = buildSceneObjectRig(dummyMeta);
        g.root.traverse((c) => {
          if ((c as THREE.Mesh).isMesh) {
            const m = (c as THREE.Mesh).material as THREE.MeshStandardMaterial;
            if (m && 'transparent' in m) {
              const cloned = m.clone();
              cloned.transparent = true;
              cloned.opacity = 0.58;
              (c as THREE.Mesh).material = cloned;
            }
          }
        });
        deps.ghostsGroup.add(g.root);
        deps.ghostRigs.set(layer.id, g);
      }
      const sample = sampleRecordedLayer(layer.frames, nextReplayElapsed, true);
      if (sample) {
        g.root.position.set(sample.x, sample.y, sample.z);
        g.root.rotation.y = sample.rotY;
        g.bodyGroup.rotation.set(sample.pitch, 0, sample.roll);
        g.wheels.forEach((w) => {
          w.rotation.x -= (sample.speed * dt) / 0.48;
        });
      }
    }
  } else if (deps.ghostRigs.size > 0) {
    deps.ghostRigs.forEach((g) => deps.ghostsGroup.remove(g.root));
    deps.ghostRigs.clear();
    nextReplayElapsed = 0;
  }

  for (const p of deps.particles) {
    if (!p.mesh.visible) continue;
    p.life += dt;
    if (p.life >= p.maxLife) {
      p.mesh.visible = false;
      continue;
    }
    p.vel.y -= 18 * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.rotation.x += 5 * dt;
    p.mesh.rotation.y += 4 * dt;
    const s = 1 - p.life / p.maxLife;
    p.mesh.scale.setScalar(Math.max(0.05, s));
  }

  for (const b of deps.bubbles) {
    if (!b.mesh.visible) continue;
    b.life += dt;
    if (b.life >= b.maxLife) {
      b.mesh.visible = false;
      continue;
    }
    b.mesh.position.y += b.vy * dt;
    b.mesh.position.x += (b.driftX + Math.sin(clockElapsed * 2.2 + b.phase) * 0.6) * dt;
    b.mesh.position.z += (b.driftZ + Math.cos(clockElapsed * 1.9 + b.phase) * 0.6) * dt;
    const fade = b.life > b.maxLife - 0.5 ? (b.maxLife - b.life) / 0.5 : 1;
    (b.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.55 * fade);
  }

  if (deps.partyState.rainbowTimer > 0) {
    deps.partyState.rainbowTimer = Math.max(0, deps.partyState.rainbowTimer - dt);
    const alpha =
      deps.partyState.rainbowTimer > 7.5
        ? (8.5 - deps.partyState.rainbowTimer) * 0.68
        : deps.partyState.rainbowTimer < 2.0
          ? (deps.partyState.rainbowTimer / 2.0) * 0.68
          : 0.68;
    for (const rm of deps.rainbowMats) {
      rm.opacity = alpha;
    }
    if (deps.partyState.rainbowTimer <= 0) {
      deps.rainbowGroup.visible = false;
    }
  }

  if (quizTargetId) {
    const targetEntry = deps.rigMap.get(quizTargetId);
    if (targetEntry && targetEntry.rig.root.visible) {
      deps.quizBeaconGroup.visible = true;
      const tp = targetEntry.rig.root.position;
      deps.quizBeaconGroup.position.set(tp.x, tp.y, tp.z);
      const pulse = 1 + Math.sin(clockElapsed * 5.2) * 0.14;
      deps.quizRing.scale.set(pulse, pulse, 1);
      deps.quizDiamond.rotation.y += 2.2 * dt;
      deps.quizDiamond.position.y = 6.6 + Math.sin(clockElapsed * 3.8) * 0.6;
    } else {
      deps.quizBeaconGroup.visible = false;
    }
  } else {
    deps.quizBeaconGroup.visible = false;
  }

  return nextReplayElapsed;
}
