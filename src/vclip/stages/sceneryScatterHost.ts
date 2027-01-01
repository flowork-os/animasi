import * as THREE from 'three';
import { buildSceneryScatterPlan, type SceneryItemKind } from '../../sim/vclip/sceneryScatter.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface VClipSceneryScatterHost {
  update: (active: boolean, seed: number, slotIndex: number, mapId: string, scrollZ: number) => void;
  dispose: () => void;
}

function makePropMesh(kind: SceneryItemKind, tintHex: string): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.85 });

  if (kind === 'rock') {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.94 }));
    r.scale.set(1.25, 0.72, 1.0);
    r.position.y = 0.34;
    g.add(r);
  } else if (kind === 'bush') {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), leafMat);
    b.scale.set(1.3, 0.72, 1.15);
    b.position.y = 0.35;
    g.add(b);
  } else if (kind === 'lamp') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 3.6, 8), new THREE.MeshStandardMaterial({ color: '#27303f', metalness: 0.7, roughness: 0.35 }));
    pole.position.y = 1.8;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffcf7d', emissiveIntensity: 1.5 }));
    head.position.set(0.18, 3.55, 0);
    g.add(pole, head);
  } else if (kind === 'pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 1.2, 6), trunkMat);
    trunk.position.y = 0.6;
    const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 2.2, 7), leafMat);
    c1.position.y = 2.0;
    const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.8, 7), leafMat);
    c2.position.y = 3.2;
    g.add(trunk, c1, c2);
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.8, 7), trunkMat);
    trunk.position.y = 0.9;
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 1), leafMat);
    canopy.scale.set(1.1, 0.85, 1.05);
    canopy.position.y = 2.6;
    g.add(trunk, canopy);
  }
  return g;
}

export function createVClipSceneryScatterHost(scene: THREE.Scene): VClipSceneryScatterHost {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  let builtKey = '';
  let entries: { obj: THREE.Group; baseZ: number }[] = [];

  const clear = () => {
    for (const e of entries) {
      root.remove(e.obj);
      disposeObject3D(e.obj);
    }
    entries = [];
  };

  const update = (active: boolean, seed: number, slotIndex: number, mapId: string, scrollZ: number) => {
    if (!active) { root.visible = false; return; }
    const key = `${seed}|${slotIndex}|${mapId}`;
    if (builtKey !== key) {
      builtKey = key;
      clear();
      for (const item of buildSceneryScatterPlan(seed, slotIndex, mapId)) {
        const obj = makePropMesh(item.kind, item.tintHex);
        obj.position.set(item.x, 0, item.z);
        obj.rotation.y = item.rotY;
        obj.scale.setScalar(item.scale);
        root.add(obj);
        entries.push({ obj, baseZ: item.z });
      }
    }
    for (const e of entries) {
      e.obj.position.z = (((e.baseZ - scrollZ + 26) % 52) + 52) % 52 - 26;
    }
    root.visible = true;
  };

  const dispose = () => {
    clear();
    scene.remove(root);
  };

  return { update, dispose };
}
