import * as THREE from 'three';
import { createSceneObjectFromCatalog } from '../sim/catalog.ts';
import type { DominoEvent, DominoPlan, DominoState } from '../sim/dominoChain/index.ts';
import { sampleTerrainHeight } from '../sim/physics.ts';
import type { SceneObject, TerrainState } from '../sim/types.ts';
import { createCrashRaceFxPool } from './crashRaceFx.ts';
import { buildSceneObjectRig, type ModelRig } from './models.ts';

export function computeSafeDominoBaseY(
  terrain: TerrainState | null,
  plan: DominoPlan,
  sceneObjects: readonly SceneObject[],
  minWaterY: number,
): number {
  let maxY = Math.max(-2, minWaterY + 2.4);
  const halfW = plan.arenaWidth * 0.52;
  const halfL = plan.arenaLength * 0.52;
  if (terrain) {
    for (let z = -halfL; z <= halfL; z += 14) {
      for (let x = -halfW; x <= halfW; x += 14) {
        maxY = Math.max(maxY, sampleTerrainHeight(terrain, x, z));
      }
    }
  }
  let baseY = maxY + 11.5;
  for (const obj of sceneObjects) {
    if (!obj.visible) continue;
    if (Math.abs(obj.position.x) <= halfW + 8 && Math.abs(obj.position.z) <= halfL + 8) {
      const estTop = obj.position.y + Math.max(8.5, (obj.scale || 1) * 7.5);
      baseY = Math.max(baseY, estTop + 4.5);
    }
  }
  return baseY;
}

export function createDominoChainStage() {
  const root = new THREE.Group();
  root.name = 'domino_chain_stage';
  const arenaGroup = new THREE.Group();
  const dominoGroup = new THREE.Group();
  const finaleGroup = new THREE.Group();
  const heroGroup = new THREE.Group();
  root.add(arenaGroup, dominoGroup, finaleGroup, heroGroup);

  const fx = createCrashRaceFxPool(root);
  let disposables: Array<{ dispose: () => void }> = [];
  let blockPivots: THREE.Group[] = [];
  let debrisMeshes: THREE.Mesh[] = [];
  let heroRig: ModelRig | null = null;
  let heroLift = 0;
  let baseGroundY = 0;
  let activePlan: DominoPlan | null = null;

  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  function clearAll(): void {
    while (arenaGroup.children.length > 0) arenaGroup.remove(arenaGroup.children[0]);
    while (dominoGroup.children.length > 0) dominoGroup.remove(dominoGroup.children[0]);
    while (finaleGroup.children.length > 0) finaleGroup.remove(finaleGroup.children[0]);
    while (heroGroup.children.length > 0) heroGroup.remove(heroGroup.children[0]);
    for (const d of disposables) d.dispose();
    disposables = [];
    blockPivots = [];
    debrisMeshes = [];
    heroRig = null;
    fx.clear();
    activePlan = null;
  }

  function populate(plan: DominoPlan, groundY: number): void {
    clearAll();
    activePlan = plan;
    baseGroundY = groundY;

    // Clean elevated asphalt deck & support piers with extra runway behind hero launch
    const deckW = plan.arenaWidth + 12;
    const deckL = plan.arenaLength + 18;
    const deckGeo = track(new THREE.BoxGeometry(deckW, 1.8, deckL));
    const deckMat = track(new THREE.MeshStandardMaterial({ color: 0x2c3340, roughness: 0.88, metalness: 0.08 }));
    const deck = new THREE.Mesh(deckGeo, deckMat);
    deck.position.set(0, groundY - 0.9, 0);
    deck.receiveShadow = true;
    arenaGroup.add(deck);

    const pierGeo = track(new THREE.BoxGeometry(3.2, 60, 3.2));
    const pierMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }));
    for (const sx of [-0.38, 0.38]) {
      for (const sz of [-0.38, 0.38]) {
        const pier = new THREE.Mesh(pierGeo, pierMat);
        pier.position.set(sx * deckW, groundY - 31.8, sz * deckL);
        arenaGroup.add(pier);
      }
    }

    // Alternating bright red/white rim curbs
    const curbMatR = track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.72 }));
    const curbMatW = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 }));
    const railH = 0.75;
    const zRailGeo = track(new THREE.BoxGeometry(0.65, railH, deckL));
    const xRailGeo = track(new THREE.BoxGeometry(deckW, railH, 0.65));
    for (const s of [-1, 1]) {
      const zr = new THREE.Mesh(zRailGeo, s < 0 ? curbMatR : curbMatW);
      zr.position.set(s * (deckW * 0.5 - 0.32), groundY + railH * 0.5, 0);
      const xr = new THREE.Mesh(xRailGeo, s < 0 ? curbMatW : curbMatR);
      xr.position.set(0, groundY + railH * 0.5, s * (deckL * 0.5 - 0.32));
      arenaGroup.add(zr, xr);
    }

    // Glowing guide ribbon along the domino curve underneath blocks
    const dotGeo = track(new THREE.CylinderGeometry(0.28, 0.28, 0.05, 8));
    const dotMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 }));
    for (const b of plan.blocks) {
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.set(b.x, groundY + 0.03, b.z);
      arenaGroup.add(dot);
    }

    // Rainbow giant domino blocks pivoting cleanly at their front-bottom edge
    const unitBlockGeo = track(new THREE.BoxGeometry(1, 1, 1));
    const pipGeo = track(new THREE.BoxGeometry(0.45, 0.08, 0.52));
    const pipMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }));
    for (const b of plan.blocks) {
      const pivot = new THREE.Group();
      pivot.position.set(b.x, groundY, b.z);
      pivot.rotation.order = 'YXZ';
      pivot.rotation.y = b.yawRad;

      const bodyMat = track(new THREE.MeshStandardMaterial({ color: b.colorHex, roughness: 0.42, metalness: 0.08 }));
      const mesh = new THREE.Mesh(unitBlockGeo, bodyMat);
      mesh.scale.set(b.width, b.height, b.thickness);
      mesh.position.set(0, b.height * 0.5, 0);
      mesh.castShadow = true;

      const stripe = new THREE.Mesh(pipGeo, pipMat);
      stripe.position.set(0, b.height * 0.52, 0);
      stripe.scale.set(b.width * 1.4, 1, 1);

      pivot.add(mesh, stripe);
      dominoGroup.add(pivot);
      blockPivots.push(pivot);
    }

    // Finale pyramid pieces (barrels / crates / shape blocks)
    const barrelGeo = track(new THREE.CylinderGeometry(0.55, 0.55, 1.25, 14));
    const crateGeo = track(new THREE.BoxGeometry(1.18, 1.18, 1.18));
    for (const p of plan.finalePieces) {
      const mat = track(new THREE.MeshStandardMaterial({ color: p.colorHex, roughness: 0.5, metalness: 0.15 }));
      const mesh = new THREE.Mesh(p.kind === 'barrel_pack' ? barrelGeo : crateGeo, mat);
      mesh.position.set(p.homeX, groundY + p.homeY, p.homeZ);
      finaleGroup.add(mesh);
      debrisMeshes.push(mesh);
    }

    // Trigger hero vehicle
    const obj = createSceneObjectFromCatalog(plan.heroAssetId, { x: 0, y: 0, z: 0 }, { visible: true });
    const rig = buildSceneObjectRig(obj);
    rig.root.scale.setScalar(obj.scale || 1);
    rig.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rig.root);
    heroLift = box.isEmpty() ? 0 : Math.max(0, -box.min.y);
    heroRig = rig;
    heroGroup.add(rig.root);
  }

  function applyState(state: DominoState, events: DominoEvent[], dt: number): { x: number; y: number; z: number } {
    const plan = activePlan;
    if (!plan) return { x: 0, y: baseGroundY + 2, z: 0 };

    if (heroRig) {
      heroRig.root.position.set(state.heroX, baseGroundY + heroLift, state.heroZ);
      // Catalog rigs face -Z, so add PI to align nose with +yaw travel vector
      heroRig.root.rotation.set(0, state.heroYawRad + Math.PI, 0);
    }

    for (let i = 0; i < blockPivots.length; i++) {
      const pivot = blockPivots[i];
      const bs = state.blocks[i];
      if (!bs) continue;
      pivot.rotation.x = bs.angleRad;
    }

    for (let i = 0; i < debrisMeshes.length; i++) {
      const m = debrisMeshes[i];
      const d = state.debris[i];
      if (!d) continue;
      m.position.set(d.x, baseGroundY + d.y, d.z);
      m.rotation.set(d.rotX, 0, d.rotZ);
    }

    for (const ev of events) {
      if (ev.type === 'domino_hit' && ev.index % 3 === 0) {
        fx.emitSmoke(ev.x, baseGroundY + 1.2, ev.z, false);
      } else if (ev.type === 'finale_boom') {
        fx.emitBurst(ev.x, baseGroundY + 2.4, ev.z, 36);
      }
    }
    fx.step(dt, () => baseGroundY);

    if (state.phase === 'countdown' || state.phase === 'launch') {
      return { x: state.heroX, y: baseGroundY + 1.8, z: state.heroZ };
    }
    if (state.phase === 'finale_slowmo' || state.phase === 'done') {
      return { x: plan.finaleCenterX, y: baseGroundY + 2.2, z: plan.finaleCenterZ };
    }
    const wave = plan.blocks[Math.min(plan.blocks.length - 1, state.activeWaveIdx)];
    return { x: wave.x, y: baseGroundY + 1.8, z: wave.z };
  }

  return { root, populate, applyState, dispose: clearAll };
}

export type DominoChainStage = ReturnType<typeof createDominoChainStage>;
