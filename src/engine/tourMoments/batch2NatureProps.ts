import * as THREE from 'three';
import { createSceneObjectFromCatalog } from '../../sim/catalog.ts';
import type { TourMomentSpec } from '../../sim/tourMoments/index.ts';
import { buildSceneObjectRig, type ModelRig } from '../models.ts';
import { disposeBatch1Group, makeBatch1BannerTex, type Batch1PropHandle } from './batch1StageProps.ts';

export function buildMudPitProp(_spec: TourMomentSpec): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_mud_pit';
  const textures: THREE.CanvasTexture[] = [];

  const mudMat = new THREE.MeshStandardMaterial({
    color: '#5c3a21', roughness: 0.22, metalness: 0.12, emissive: '#3b1f0d', emissiveIntensity: 0.15,
  });
  const puddle = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.0, 0.18, 28), mudMat);
  puddle.scale.set(1.05, 1, 1.38);
  puddle.position.y = 0.08;
  puddle.receiveShadow = true;
  group.add(puddle);

  const rimMat = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.9 });
  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2;
    const lump = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (i % 3) * 0.12, 0), rimMat);
    lump.position.set(Math.cos(a) * 4.5, 0.18, Math.sin(a) * 6.2);
    lump.scale.set(1.2, 0.55, 1.0);
    group.add(lump);
  }

  // Warning cones framing the mud hazard on both sides of the lane
  const coneMat = new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.4 });
  const stripeMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  for (const [cx, cz] of [[-4.8, 5.6], [4.8, 5.6], [-4.8, -5.6], [4.8, -5.6]]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.42, 1.15, 10), coneMat);
    cone.position.set(cx, 0.58, cz);
    cone.castShadow = true;
    group.add(cone);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.31, 0.22, 10), stripeMat);
    band.position.set(cx, 0.56, cz);
    group.add(band);
  }

  // Bubbling mud blobs inside the pit
  const bubbles: THREE.Mesh[] = [];
  const bGeo = new THREE.SphereGeometry(0.32, 10, 8);
  const bMat = new THREE.MeshStandardMaterial({ color: '#713f12', roughness: 0.2, metalness: 0.15 });
  for (let i = 0; i < 7; i += 1) {
    const b = new THREE.Mesh(bGeo, bMat);
    b.position.set(((i % 3) - 1) * 1.9, 0.16, (Math.floor(i / 3) - 1) * 2.2);
    group.add(b);
    bubbles.push(b);
  }

  return {
    group,
    update: (clockSec, phase) => {
      const splashing = phase === 'mud_splashing';
      bubbles.forEach((b, idx) => {
        const speed = splashing ? 5.2 : 1.6;
        const pulse = Math.abs(Math.sin(clockSec * speed + idx * 1.1));
        b.scale.set(0.6 + pulse * 0.85, 0.4 + pulse * 0.75, 0.6 + pulse * 0.85);
        b.position.y = 0.14 + pulse * (splashing ? 0.36 : 0.12);
      });
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

export function buildAnimalCrossingProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_animal_crossing';
  const textures: THREE.CanvasTexture[] = [];
  const stageOwned: THREE.Object3D[] = [];
  const animalId = spec.crossingAnimalId ?? 'cow';
  const total = Math.max(2, Math.min(5, spec.crossingCount ?? 3));

  // Painted crosswalk bars across the route
  const barMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  for (let i = -3; i <= 3; i += 1) {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 4.6), barMat);
    bar.rotation.x = -Math.PI / 2;
    bar.position.set(i * 1.55, 0.09, 0);
    group.add(bar);
    stageOwned.push(bar);
  }

  // Yellow diamond roadside sign
  const signPost = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.16, 3.6, 8),
    new THREE.MeshStandardMaterial({ color: '#475569' }),
  );
  signPost.position.set(-5.8, 1.8, 2.2);
  group.add(signPost);
  stageOwned.push(signPost);

  const label = isId ? `AWAS ${spec.targetLabelId ?? 'HEWAN'}`.toUpperCase() : `${spec.targetLabelEn ?? 'ANIMAL'} CROSS`.toUpperCase();
  const signTex = makeBatch1BannerTex(label, '#facc15', '#0f172a');
  textures.push(signTex);
  const signBoard = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.1, 0.18), new THREE.MeshBasicMaterial({ map: signTex }));
  signBoard.position.set(-5.8, 3.8, 2.2);
  group.add(signBoard);
  stageOwned.push(signBoard);

  // Mount real 3D catalog animals lined up ready to walk left -> right across the road
  const rigs: Array<{ root: THREE.Group; rig: ModelRig; idx: number }> = [];
  for (let i = 0; i < total; i += 1) {
    const obj = createSceneObjectFromCatalog(animalId, { x: 0, y: 0, z: 0 });
    if (!obj) continue;
    const rig = buildSceneObjectRig(obj);
    rig.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rig.root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxSpan = Math.max(size.x, size.y, size.z, 0.5);
    const fitScale = Math.max(0.45, Math.min(2.6, 2.35 / maxSpan));
    const holder = new THREE.Group();
    rig.root.scale.setScalar(fitScale);
    rig.root.position.set(-center.x * fitScale, -box.min.y * fitScale, -center.z * fitScale);
    // Face +X (walking direction across the road from left to right)
    holder.rotation.y = -Math.PI / 2;
    holder.add(rig.root);
    holder.position.set(-8.5 - i * 3.4, 0, (i % 2 === 0 ? -0.8 : 0.8));
    group.add(holder);
    rigs.push({ root: holder, rig, idx: i });
  }

  let walkProg = 0;

  return {
    group,
    update: (clockSec, phase, completed, dt) => {
      const waiting = phase === 'animal_waiting';
      const done = phase === 'animal_clear' || completed;
      if (waiting) walkProg = Math.min(1.6, walkProg + dt * 0.34);
      else if (done) walkProg = Math.max(1.25, walkProg + dt * 0.38);
      else walkProg = 0;

      for (const item of rigs) {
        const x = waiting || done
          ? Math.min(10.5 + item.idx * 2.4, -7.2 + walkProg * 14.5 - item.idx * 3.3)
          : -8.2 - item.idx * 3.2;
        const stepping = waiting || done;
        const hop = stepping ? Math.abs(Math.sin(clockSec * 9.5 + item.idx * 1.4)) * 0.24 : 0;
        item.root.position.x = x;
        item.root.position.y = hop;
        item.root.rotation.z = stepping ? Math.sin(clockSec * 9.5 + item.idx * 1.4) * 0.06 : 0;
        if (item.rig.mixer) item.rig.mixer.update(dt);
      }
    },
    dispose: () => {
      for (const item of rigs) group.remove(item.root);
      rigs.length = 0;
      textures.forEach((t) => t.dispose());
      const seenGeo = new Set<THREE.BufferGeometry>();
      const seenMat = new Set<THREE.Material>();
      for (const node of stageOwned) {
        node.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            if (!seenGeo.has(obj.geometry)) { seenGeo.add(obj.geometry); obj.geometry.dispose(); }
            const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
            for (const m of mats) {
              if (!seenMat.has(m)) { seenMat.add(m); m.dispose(); }
            }
          }
        });
      }
      group.clear();
    },
  };
}
