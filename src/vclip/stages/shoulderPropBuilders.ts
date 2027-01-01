import * as THREE from 'three';
import { ENTITY_MANIFESTS } from '../../entities/registry.generated.ts';
import { buildSceneObjectRig, type ModelRig } from '../../engine/models.ts';
import type { SceneObject } from '../../sim/types.ts';
import type { ShoulderScatterItem } from '../../sim/vclip/index.ts';

export function addContactShadow(parent: THREE.Object3D, radius: number) {
  const sh = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 14),
    new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.34, depthWrite: false }),
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.012;
  parent.add(sh);
}

export function buildColorfulBall(tintHex: string): { root: THREE.Group; ball: THREE.Group } {
  const root = new THREE.Group();
  const ball = new THREE.Group();
  const r = 0.42;
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.32, metalness: 0.05 }));
  const stripe = new THREE.Mesh(new THREE.TorusGeometry(r * 0.99, 0.045, 8, 18), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 }));
  stripe.rotation.x = Math.PI * 0.5;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10), new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.38 }));
  cap.position.y = r - 0.01;
  ball.add(sphere, stripe, cap); ball.position.y = r;
  root.add(ball); addContactShadow(root, 0.55);
  return { root, ball };
}

export function buildSwingSet(tintHex: string): { root: THREE.Group; pivot: THREE.Group } {
  const root = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.42, metalness: 0.65 });
  const accentMat = new THREE.MeshStandardMaterial({ color: tintHex, roughness: 0.48, metalness: 0.1 });
  const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.2, 8), steelMat);
  topBar.rotation.z = Math.PI * 0.5; topBar.position.y = 2.25; root.add(topBar);
  for (const sx of [-1.05, 1.05]) {
    for (const sz of [-0.65, 0.65]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.45, 8), steelMat);
      leg.position.set(sx, 1.15, sz * 0.5); leg.rotation.x = sz > 0 ? -0.26 : 0.26; root.add(leg);
    }
  }
  const pivot = new THREE.Group(); pivot.position.set(0, 2.24, 0);
  const ropeMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.78 });
  for (const rx of [-0.34, 0.34]) {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.58, 6), ropeMat);
    rope.position.set(rx, -0.79, 0); pivot.add(rope);
  }
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.08, 0.36), accentMat); seat.position.y = -1.58; pivot.add(seat);
  root.add(pivot); addContactShadow(root, 1.35);
  return { root, pivot };
}

export function buildParkBenchProp(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: '#8a5a33', roughness: 0.86 });
  const iron = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.72 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.08, 0.48), wood); seat.position.y = 0.46;
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.42, 0.08), wood); back.position.set(0, 0.78, -0.22); back.rotation.x = -0.14;
  for (const lx of [-0.72, 0.72]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.44), iron); leg.position.set(lx, 0.23, 0); g.add(leg);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.46), iron); arm.position.set(lx, 0.66, 0); g.add(arm);
  }
  g.add(seat, back); addContactShadow(g, 1.05);
  return g;
}

export function buildNaturalProp(item: ShoulderScatterItem): THREE.Group {
  const g = new THREE.Group();
  if (item.kind === 'rock') {
    const r1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), new THREE.MeshStandardMaterial({ color: item.tintHex, roughness: 0.94 }));
    r1.scale.set(1.28, 0.68, 0.96); r1.position.y = 0.34;
    const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), new THREE.MeshStandardMaterial({ color: item.tintHex, roughness: 0.96 }));
    r2.position.set(0.55, 0.2, 0.26); r2.scale.set(1.1, 0.75, 0.9);
    g.add(r1, r2); addContactShadow(g, 1.0);
  } else if (item.kind === 'bush') {
    const mat = new THREE.MeshStandardMaterial({ color: item.tintHex, roughness: 0.88 });
    const b1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.52, 1), mat); b1.scale.set(1.25, 0.78, 1.08); b1.position.y = 0.35;
    const b2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), mat); b2.position.set(0.38, 0.26, -0.18);
    g.add(b1, b2); addContactShadow(g, 0.78);
  } else if (item.kind === 'lamp') {
    const poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.72, roughness: 0.35 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 3.8, 8), poleMat); pole.position.y = 1.9;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.06, 0.06), poleMat); arm.position.set(0.34, 3.74, 0);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshStandardMaterial({ color: '#fff3c4', emissive: '#ffcf7d', emissiveIntensity: 1.6 })); bulb.position.set(0.64, 3.62, 0);
    g.add(pole, arm, bulb); addContactShadow(g, 0.38);
  } else {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 1.9, 7), new THREE.MeshStandardMaterial({ color: '#5c4033', roughness: 0.92 })); trunk.position.y = 0.95;
    const crownMat = new THREE.MeshStandardMaterial({ color: item.tintHex, roughness: 0.84 });
    const c1 = new THREE.Mesh(new THREE.DodecahedronGeometry(1.18, 1), crownMat); c1.position.y = 2.55; c1.scale.set(1.1, 0.9, 1.05);
    const c2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.84, 1), crownMat); c2.position.set(0.55, 2.95, 0.25);
    g.add(trunk, c1, c2); addContactShadow(g, 1.45);
  }
  return g;
}

export function buildEntityRigForShoulder(item: ShoulderScatterItem): { rig: ModelRig; legs: THREE.Object3D[] } | null {
  const entityId = item.entityId ?? '';
  const manifest = ENTITY_MANIFESTS[entityId];
  if (!manifest) return null;
  const obj: SceneObject = {
    id: item.id, assetId: entityId, name: manifest.name,
    category: item.kind === 'animal' ? 'hewan' : 'kendaraan',
    kind: item.kind === 'animal' ? 'animal' : 'vehicle',
    position: { x: 0, y: 0, z: 0 }, rotationY: 0, scale: 1,
    color: item.kind === 'parked_car' ? item.tintHex : manifest.defaultColor,
    halfExtents: manifest.halfExtents ?? { x: 0.6, y: 0.6, z: 0.6 },
    isSolid: false, physicsMode: 'static', interaction: 'decor', mass: 100, maxSpeed: 0,
    motionPreset: 'idle', waypointIds: [], tags: ['vclip_shoulder'],
  };
  try {
    const rig = buildSceneObjectRig(obj);
    rig.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rig.root);
    const size = new THREE.Vector3(); box.getSize(size);
    const target = item.kind === 'parked_car' ? 4.2 : 1.3;
    const s = Math.min(1.6, target / Math.max(size.x, size.y, size.z, 0.3));
    rig.root.scale.setScalar(s);
    rig.root.position.y = -box.min.y * s;
    const legs: THREE.Object3D[] = [];
    if (item.kind === 'animal') rig.root.traverse((ch) => { if (/leg|kaki|hoof|paw|foot/i.test(ch.name)) legs.push(ch); });
    return { rig, legs };
  } catch { return null; }
}
