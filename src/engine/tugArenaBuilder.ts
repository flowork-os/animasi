import * as THREE from 'three';
import { DEFAULT_EMPTY_WASH_AD_ITEM, type AdBillboardItem } from '../sim/adBillboards.ts';
import { sampleTerrainHeight } from '../sim/physics.ts';
import type { TerrainState } from '../sim/types.ts';
import type { TugPlan } from '../sim/tugOfWar/index.ts';
import { createAdBillboardRig, type AdBillboardRig } from './adBillboards3d.ts';

export interface BuiltTugArena {
  cableMesh: THREE.Mesh;
  markerGroup: THREE.Group;
  pushBarMesh: THREE.Mesh;
  leftLight: THREE.Mesh;
  rightLight: THREE.Mesh;
  dispose: () => void;
}

export function computeSafeTugArenaBaseY(
  terrain: TerrainState | null,
  plan: TugPlan,
  minWaterY: number,
): number {
  let maxY = Math.max(-2, minWaterY + 2.4);
  if (terrain) {
    const halfL = plan.bridgeLength * 0.5;
    for (let z = -halfL; z <= halfL; z += 10) {
      for (const x of [-plan.bridgeWidth * 0.45, 0, plan.bridgeWidth * 0.45]) {
        maxY = Math.max(maxY, sampleTerrainHeight(terrain, x, z));
      }
    }
  }
  const extraAbyssHeight = plan.clashStyle === 'push' ? 14 : 0;
  return maxY + 2.6 + extraAbyssHeight;
}

function makeStripeMat(color: number, roughness = 0.78): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.08 });
}

export function buildTugArena(
  parent: THREE.Group,
  plan: TugPlan,
  baseY: number,
  adItems: readonly AdBillboardItem[],
): BuiltTugArena {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const arena = new THREE.Group();
  const len = plan.bridgeLength;
  const w = plan.bridgeWidth;
  const deckGeo = track(new THREE.BoxGeometry(w, 1.8, len));
  const deckMat = track(makeStripeMat(0x2f3540, 0.88));
  const deck = new THREE.Mesh(deckGeo, deckMat);
  deck.position.set(0, baseY - 0.9, 0);
  deck.receiveShadow = true;
  arena.add(deck);

  // Support piers dropping down beneath the bridge deck (deeper for cliff abyss push mode)
  const isPush = plan.clashStyle === 'push';
  const pierHeight = isPush ? 56 : 32;
  const pierGeo = track(new THREE.BoxGeometry(2.8, pierHeight, 2.8));
  const pierMat = track(makeStripeMat(0x475569, 0.85));
  for (const pz of [-len * 0.36, 0, len * 0.36]) {
    for (const px of [-w * 0.36, w * 0.36]) {
      const pier = new THREE.Mesh(pierGeo, pierMat);
      pier.position.set(px, baseY - (pierHeight * 0.5 + 1.8), pz);
      arena.add(pier);
    }
  }

  // Alternating red/white curbs along both sides
  const curbLen = 3.2;
  const curbGeo = track(new THREE.BoxGeometry(0.95, 0.4, curbLen));
  const redMat = track(makeStripeMat(0xef4444, 0.72));
  const whiteMat = track(makeStripeMat(0xf8fafc, 0.75));
  const steps = Math.floor(len / curbLen);
  for (let i = 0; i < steps; i++) {
    const z = -len * 0.5 + (i + 0.5) * curbLen;
    const mat = i % 2 === 0 ? redMat : whiteMat;
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(curbGeo, mat);
      curb.position.set(side * (w * 0.5 - 0.48), baseY + 0.2, z);
      arena.add(curb);
    }
  }

  // Guardrails
  const railGeo = track(new THREE.BoxGeometry(0.32, 0.9, len));
  const railMat = track(makeStripeMat(0xcbd5e1, 0.55));
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(railGeo, railMat);
    rail.position.set(side * (w * 0.5 + 0.16), baseY + 0.9, 0);
    arena.add(rail);
  }

  // Center lane dashes & arena threshold markings
  const dashGeo = track(new THREE.BoxGeometry(0.38, 0.04, 2.8));
  for (let z = -len * 0.46; z <= len * 0.46; z += 5.4) {
    const dash = new THREE.Mesh(dashGeo, whiteMat);
    dash.position.set(0, baseY + 0.03, z);
    arena.add(dash);
  }

  const centerLineGeo = track(new THREE.BoxGeometry(w - 1.8, 0.06, 0.75));
  const yellowMat = track(makeStripeMat(0xfacc15, 0.62));
  const centerLine = new THREE.Mesh(centerLineGeo, yellowMat);
  centerLine.position.set(0, baseY + 0.04, 0);
  arena.add(centerLine);

  const threshGeo = track(new THREE.BoxGeometry(w - 1.8, 0.06, 0.65));
  const pylonGeo = track(new THREE.CylinderGeometry(0.32, 0.42, 3.4, 12));
  const darkMetal = track(makeStripeMat(0x1e293b, 0.6));
  for (const sign of [-1, 1]) {
    const tz = sign * plan.winThresholdM;
    const line = new THREE.Mesh(threshGeo, redMat);
    line.position.set(0, baseY + 0.04, tz);
    arena.add(line);
    for (const px of [-w * 0.5 + 0.6, w * 0.5 - 0.6]) {
      const pylon = new THREE.Mesh(pylonGeo, redMat);
      pylon.position.set(px, baseY + 1.7, tz);
      arena.add(pylon);
    }
    const farWinPost = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 6.2, 0.55)), darkMetal);
    farWinPost.position.set(w * 0.5 + 0.65, baseY + 3.1, tz);
    const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.45, 12, 10)), redMat);
    beacon.position.set(w * 0.5 + 0.65, baseY + 6.45, tz);
    arena.add(farWinPost, beacon);
  }

  // Open cliff-edge hazard warning stripes for push mode
  if (isPush) {
    const hazardCount = 8;
    const tileW = (w - 0.8) / hazardCount;
    const hazardGeo = track(new THREE.BoxGeometry(tileW, 0.14, 1.35));
    const lipGeo = track(new THREE.BoxGeometry(w, 0.42, 0.42));
    for (const sign of [-1, 1]) {
      const edgeZ = sign * (len * 0.5 - 0.72);
      for (let i = 0; i < hazardCount; i++) {
        const hx = -w * 0.5 + 0.4 + (i + 0.5) * tileW;
        const stripe = new THREE.Mesh(hazardGeo, i % 2 === 0 ? yellowMat : redMat);
        stripe.position.set(hx, baseY + 0.08, edgeZ);
        arena.add(stripe);
      }
      const lip = new THREE.Mesh(lipGeo, redMat);
      lip.position.set(0, baseY - 0.15, sign * (len * 0.5 + 0.12));
      arena.add(lip);
    }
  }

  // Far-side central VS scoreboard backdrop (keeps camera side at -X completely open)
  const boardPostGeo = track(new THREE.BoxGeometry(0.8, 8.8, 0.8));
  for (const pz of [-5.2, 5.2]) {
    const post = new THREE.Mesh(boardPostGeo, darkMetal);
    post.position.set(w * 0.5 + 1.1, baseY + 4.4, pz);
    arena.add(post);
  }
  const boardPanel = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 1.8, 12.0)), darkMetal);
  boardPanel.position.set(w * 0.5 + 1.1, baseY + 8.1, 0);
  arena.add(boardPanel);

  const lightGeo = track(new THREE.BoxGeometry(0.35, 0.72, 4.6));
  const leftLightMat = track(new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xf97316, emissiveIntensity: 0.75, roughness: 0.35 }));
  const rightLightMat = track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x38bdf8, emissiveIntensity: 0.75, roughness: 0.35 }));
  const leftLight = new THREE.Mesh(lightGeo, leftLightMat);
  leftLight.position.set(w * 0.5 + 0.7, baseY + 8.1, -2.7);
  const rightLight = new THREE.Mesh(lightGeo, rightLightMat);
  rightLight.position.set(w * 0.5 + 0.7, baseY + 8.1, 2.7);
  arena.add(leftLight, rightLight);

  // Braided tow cable (tug mode) & central marker flag
  const cableGeo = track(new THREE.CylinderGeometry(0.18, 0.18, 1, 10));
  cableGeo.rotateX(Math.PI * 0.5);
  const cableMat = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65, metalness: 0.2 }));
  const cableMesh = new THREE.Mesh(cableGeo, cableMat);
  cableMesh.visible = plan.clashStyle === 'tug';
  arena.add(cableMesh);

  const markerGroup = new THREE.Group();
  const poleGeo = track(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 8));
  const pole = new THREE.Mesh(poleGeo, whiteMat);
  pole.position.y = 1.4;
  const flagGeo = track(new THREE.BoxGeometry(0.12, 0.95, 1.45));
  const flagMat = track(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.35, roughness: 0.6 }));
  const flag = new THREE.Mesh(flagGeo, flagMat);
  flag.position.set(0, 2.35, 0.7);
  const knotGeo = track(new THREE.SphereGeometry(0.38, 14, 12));
  const knot = new THREE.Mesh(knotGeo, yellowMat);
  knot.position.y = 0.85;
  markerGroup.add(pole, flag, knot);
  arena.add(markerGroup);

  // Heavy steel bumper bar (push mode)
  const pushGeo = track(new THREE.BoxGeometry(4.6, 1.4, 0.7));
  const pushMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5, metalness: 0.4 }));
  const pushBarMesh = new THREE.Mesh(pushGeo, pushMat);
  pushBarMesh.visible = plan.clashStyle === 'push';
  arena.add(pushBarMesh);

  // Mandatory textured sponsor billboards on far side (+X) facing the -X camera
  const activeAds = adItems.length > 0 ? adItems : [DEFAULT_EMPTY_WASH_AD_ITEM];
  const adRigs: AdBillboardRig[] = [];
  const adZ = isPush ? 11.4 : 15.2;
  const billboardSlots: Array<{ x: number; y: number; z: number; scale: number }> = [
    { x: w * 0.5 + 2.8, y: baseY - 0.7, z: -adZ, scale: 0.94 },
    { x: w * 0.5 + 2.8, y: baseY - 0.7, z: adZ, scale: 0.94 },
  ];
  billboardSlots.forEach((slot, idx) => {
    const item = { ...activeAds[idx % activeAds.length], style: 'billboard' as const, scale: slot.scale };
    const rig = createAdBillboardRig(item, true, false, 'side');
    rig.group.position.set(slot.x, slot.y, slot.z);
    rig.group.rotation.y = -Math.PI * 0.5;
    arena.add(rig.group);
    adRigs.push(rig);
  });

  parent.add(arena);

  return {
    cableMesh,
    markerGroup,
    pushBarMesh,
    leftLight,
    rightLight,
    dispose: () => {
      parent.remove(arena);
      for (const rig of adRigs) rig.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}
