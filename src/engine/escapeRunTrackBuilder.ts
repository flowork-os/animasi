import * as THREE from 'three';
import { DEFAULT_EMPTY_WASH_AD_ITEM, type AdBillboardItem } from '../sim/adBillboards.ts';
import { sampleTerrainHeight } from '../sim/physics.ts';
import type { TerrainState } from '../sim/types.ts';
import type { EscapeHazardSpec, EscapeRunPlan } from '../sim/escapeRun/index.ts';
import { createAdBillboardRig, type AdBillboardRig } from './adBillboards3d.ts';
import {
  buildRampWedgeGeo,
  makeCheckerTexture,
  makeCurbTexture,
  makeHighResAsphaltTexture,
  spawnPluginPropMesh,
} from './crashRaceTextures.ts';

export interface BuiltEscapeTrackBundle {
  hazardMeshes: Map<string, THREE.Object3D>;
  adRigs: AdBillboardRig[];
  chaserMesh: THREE.Group;
  dispose: () => void;
}

export function computeSafeEscapeTrackBaseY(
  terrain: TerrainState | null,
  plan: EscapeRunPlan,
  minWaterY = -999,
): number {
  if (!terrain) return Math.max(0.8, minWaterY + 3.2);
  let maxH = sampleTerrainHeight(terrain, 0, 0);
  const xs = [-plan.roadHalfWidth - 6, 0, plan.roadHalfWidth + 6];
  for (let z = -60; z <= plan.finishZ + 80; z += 20) {
    for (const x of xs) {
      const h = sampleTerrainHeight(terrain, x, z);
      if (h > maxH) maxH = h;
    }
  }
  return Math.max(maxH + 1.8, minWaterY + 3.5);
}

function makePhysicsBallTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const cx = c.getContext('2d');
  if (cx) {
    const colors = ['#ef4444', '#facc15', '#38bdf8', '#f97316', '#22c55e', '#f8fafc'];
    for (let i = 0; i < 6; i++) {
      cx.fillStyle = colors[i];
      cx.fillRect((i * 256) / 6, 0, 256 / 6 + 2, 128);
    }
    cx.fillStyle = '#0f172a';
    cx.fillRect(0, 56, 256, 16);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildChaserMesh(kind: EscapeRunPlan['chaserKind'], radius: number): THREE.Group {
  const group = new THREE.Group();
  if (kind === 'physics_ball') {
    const tex = makePhysicsBallTexture();
    const ball = new THREE.Mesh(
      new THREE.SphereGeometry(radius, 32, 24),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72, metalness: 0.02 }),
    );
    ball.castShadow = true;
    ball.userData.disposeTex = tex;
    group.add(ball);
  } else {
    const geo = new THREE.IcosahedronGeometry(radius, 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const vz = pos.getZ(i);
      const bump = 1 + 0.08 * Math.sin(vx * 1.4 + vz * 1.1) * Math.cos(vy * 1.7);
      pos.setXYZ(i, vx * bump, vy * bump, vz * bump);
    }
    geo.computeVertexNormals();
    const rock = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: '#78716c', roughness: 0.94, metalness: 0.04, flatShading: true }),
    );
    rock.castShadow = true;
    group.add(rock);
    const accent = new THREE.Mesh(
      new THREE.DodecahedronGeometry(radius * 0.92, 0),
      new THREE.MeshStandardMaterial({ color: '#57534e', roughness: 0.96, flatShading: true }),
    );
    group.add(accent);
  }
  return group;
}

function buildHazardObject(spec: EscapeHazardSpec, baseY: number): THREE.Object3D {
  const group = new THREE.Group();
  group.position.set(spec.laneOffset, baseY, spec.z);

  if (spec.kind === 'ramp') {
    const wedge = new THREE.Mesh(
      buildRampWedgeGeo(spec.width, spec.height, spec.length),
      new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.62, metalness: 0.12 }),
    );
    wedge.position.set(0, 0, -spec.length * 0.5);
    group.add(wedge);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width + 0.1, 0.14, 0.8),
      new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#ca8a04', emissiveIntensity: 0.35 }),
    );
    stripe.position.set(0, spec.height - 0.06, spec.length * 0.44);
    group.add(stripe);
  } else if (spec.kind === 'trampoline') {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.width * 0.48, spec.width * 0.52, 0.45, 20),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', roughness: 0.4, metalness: 0.3 }),
    );
    base.position.y = 0.22;
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(spec.width * 0.41, spec.width * 0.41, 0.52, 20),
      new THREE.MeshStandardMaterial({ color: '#ec4899', emissive: '#be185d', emissiveIntensity: 0.35 }),
    );
    pad.position.y = 0.25;
    group.add(base, pad);
  } else if (spec.kind === 'wobble_bridge') {
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(spec.width, 0.16, spec.length),
      new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.82 }),
    );
    plank.position.y = 0.08;
    group.add(plank);
  } else if (spec.kind === 'ring_gate') {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(spec.width * 0.52, 0.34, 12, 28),
      new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.9 }),
    );
    ring.position.y = spec.height * 0.52;
    group.add(ring);
  } else {
    const mat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.52 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 });
    for (let i = -1; i <= 1; i++) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 1.4, 12), i === 0 ? stripeMat : mat);
      barrel.position.set(i * 1.15, 0.7, i % 2 === 0 ? 0.3 : -0.3);
      group.add(barrel);
    }
  }
  return group;
}

export function buildEscapeRunTrack(
  trackGroup: THREE.Group,
  plan: EscapeRunPlan,
  baseY: number,
  terrain: TerrainState | null,
  adItems: readonly AdBillboardItem[] = [],
): BuiltEscapeTrackBundle {
  const hazardMeshes = new Map<string, THREE.Object3D>();
  const adRigs: AdBillboardRig[] = [];

  const zStart = -76;
  const zEnd = plan.finishZ + 96;
  const totalLen = zEnd - zStart;
  const midZ = (zStart + zEnd) * 0.5;
  const deckW = plan.roadHalfWidth * 2;

  const asphaltTex = makeHighResAsphaltTexture(totalLen);
  const curbTex = makeCurbTexture(totalLen);
  const checkerTex = makeCheckerTexture();

  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(deckW, 1.1, totalLen),
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.84, metalness: 0.06 }),
  );
  deck.position.set(0, baseY - 0.55, midZ);
  deck.receiveShadow = true;
  trackGroup.add(deck);

  const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.6 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.38, metalness: 0.65 });
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, totalLen), curbMat);
    curb.position.set(side * (deckW * 0.5 - 0.55), baseY + 0.12, midZ);
    trackGroup.add(curb);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.55, totalLen), railMat);
    rail.position.set(side * (deckW * 0.5 + 0.12), baseY + 0.72, midZ);
    trackGroup.add(rail);
  }

  // Finish arch + checkered strip
  const archMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.4 });
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 8.2, 1.1), archMat);
    pillar.position.set(side * (deckW * 0.48), baseY + 4.1, plan.finishZ);
    trackGroup.add(pillar);
  }
  const banner = new THREE.Mesh(
    new THREE.BoxGeometry(deckW, 1.8, 0.65),
    new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.55 }),
  );
  banner.position.set(0, baseY + 7.6, plan.finishZ);
  trackGroup.add(banner);

  // Mandatory roadside & rear sponsor ads visible from frame 0
  const activeAds = adItems.length > 0 ? adItems : [DEFAULT_EMPTY_WASH_AD_ITEM];
  let adIdx = 0;
  const rearRig = createAdBillboardRig({ ...activeAds[adIdx++ % activeAds.length], style: 'billboard', scale: 0.96 }, true, false, 'side');
  rearRig.group.position.set(0, baseY + 3.4, -30);
  trackGroup.add(rearRig.group);
  adRigs.push(rearRig);
  for (let z = -22; z < plan.finishZ - 12; z += 64) {
    for (const side of [-1, 1]) {
      const rig = createAdBillboardRig({ ...activeAds[adIdx++ % activeAds.length], scale: 0.92 }, true, false, 'side');
      rig.group.position.set(side * (deckW * 0.5 + 4.8), baseY - 0.5, z);
      rig.group.rotation.y = side * -0.42;
      trackGroup.add(rig.group);
      adRigs.push(rig);
      const lamp = spawnPluginPropMesh('street_lamp', { x: side * (deckW * 0.5 + 0.8), y: baseY, z });
      if (lamp) { lamp.root.position.set(side * (deckW * 0.5 + 0.8), baseY, z); trackGroup.add(lamp.root); }
    }
  }

  for (const spec of plan.hazards) {
    const mesh = buildHazardObject(spec, baseY);
    trackGroup.add(mesh);
    hazardMeshes.set(spec.id, mesh);
  }

  const chaserMesh = buildChaserMesh(plan.chaserKind, plan.chaserRadius);
  chaserMesh.position.set(0, baseY + plan.chaserRadius, -14.5);
  trackGroup.add(chaserMesh);

  return {
    hazardMeshes,
    adRigs,
    chaserMesh,
    dispose: () => {
      asphaltTex.dispose();
      curbTex.dispose();
      checkerTex.dispose();
      adRigs.forEach((r) => r.dispose());
      chaserMesh.traverse((child) => {
        const tex = child.userData?.disposeTex as THREE.Texture | undefined;
        tex?.dispose();
      });
      void terrain;
    },
  };
}
