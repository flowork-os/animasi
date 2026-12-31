import * as THREE from 'three';
import { DEFAULT_EMPTY_WASH_AD_ITEM, type AdBillboardItem } from '../sim/adBillboards.ts';
import { createSceneObjectFromCatalog } from '../sim/catalog.ts';
import type { DominoEvent, DominoPlan, DominoState } from '../sim/dominoChain/index.ts';
import { computeDominoGantryPlacement } from '../sim/dominoChain/gantryPlacement.ts';
import { sampleTerrainHeight } from '../sim/physics.ts';
import type { SceneObject, TerrainState } from '../sim/types.ts';
import { createOverheadGantryRig } from './adBillboards/overheadGantry.ts';
import type { AdBillboardRig } from './adBillboards3d.ts';
import { createCrashRaceFxPool } from './crashRaceFx.ts';
import { buildSceneObjectRig, type ModelRig } from './models.ts';

export type DominoGroundSampler = (x: number, z: number) => number;

export function makeDominoGroundSampler(
  terrain: TerrainState | null,
  minWaterY: number,
): DominoGroundSampler {
  return (x: number, z: number): number => {
    const ty = terrain ? sampleTerrainHeight(terrain, x, z) : 0;
    return Math.max(minWaterY + 0.35, ty);
  };
}

/** Kept as compatibility helper returning the average ground elevation at origin. */
export function computeSafeDominoBaseY(
  terrain: TerrainState | null,
  _plan: DominoPlan,
  _sceneObjects: readonly SceneObject[],
  minWaterY: number,
): number {
  return makeDominoGroundSampler(terrain, minWaterY)(0, 0);
}

export function createDominoChainStage() {
  const root = new THREE.Group();
  root.name = 'domino_chain_stage';
  const propsGroup = new THREE.Group();
  const dominoGroup = new THREE.Group();
  const finaleGroup = new THREE.Group();
  const heroGroup = new THREE.Group();
  root.add(propsGroup, dominoGroup, finaleGroup, heroGroup);

  const fx = createCrashRaceFxPool(root);
  let disposables: Array<{ dispose: () => void }> = [];
  let adRigs: AdBillboardRig[] = [];
  let blockPivots: THREE.Group[] = [];
  let debrisMeshes: THREE.Mesh[] = [];
  let heroRig: ModelRig | null = null;
  let heroLift = 0;
  let sampleY: DominoGroundSampler = () => 0;
  let finaleBaseY = 0;
  let activePlan: DominoPlan | null = null;

  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  function clearAll(): void {
    while (propsGroup.children.length > 0) propsGroup.remove(propsGroup.children[0]);
    while (dominoGroup.children.length > 0) dominoGroup.remove(dominoGroup.children[0]);
    while (finaleGroup.children.length > 0) finaleGroup.remove(finaleGroup.children[0]);
    while (heroGroup.children.length > 0) heroGroup.remove(heroGroup.children[0]);
    for (const rig of adRigs) rig.dispose();
    adRigs = [];
    for (const d of disposables) d.dispose();
    disposables = [];
    blockPivots = [];
    debrisMeshes = [];
    heroRig = null;
    fx.clear();
    activePlan = null;
  }

  function populate(
    plan: DominoPlan,
    groundSamplerOrY: DominoGroundSampler | number,
    adItems: readonly AdBillboardItem[] = [],
    minWaterY = -999,
    terrain: TerrainState | null = null,
  ): void {
    clearAll();
    activePlan = plan;
    sampleY = typeof groundSamplerOrY === 'function' ? groundSamplerOrY : () => groundSamplerOrY;
    finaleBaseY = sampleY(plan.finaleCenterX, plan.finaleCenterZ);

    // Subtle ground guide dots hugging the real map terrain (no floating arena deck!)
    const dotGeo = track(new THREE.CylinderGeometry(0.28, 0.34, 0.08, 8));
    const dotMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 }));
    const padGeo = track(new THREE.CylinderGeometry(1.15, 1.25, 0.32, 12));
    const padMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 }));

    for (const b of plan.blocks) {
      const gy = sampleY(b.x, b.z);
      const dot = new THREE.Mesh(dotGeo, dotMat);
      dot.position.set(b.x, gy + 0.04, b.z);
      propsGroup.add(dot);

      // Only add a tiny stepping buoy under a block if the map ground is underwater here
      if (terrain && minWaterY > -900 && sampleTerrainHeight(terrain, b.x, b.z) < minWaterY + 0.05) {
        const pad = new THREE.Mesh(padGeo, padMat);
        pad.position.set(b.x, gy - 0.16, b.z);
        propsGroup.add(pad);
      }
    }

    // Rainbow giant domino blocks planted straight on the map surface
    const unitBlockGeo = track(new THREE.BoxGeometry(1, 1, 1));
    const pipGeo = track(new THREE.BoxGeometry(0.45, 0.08, 0.52));
    const pipMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.45 }));
    for (const b of plan.blocks) {
      const pivot = new THREE.Group();
      pivot.position.set(b.x, sampleY(b.x, b.z), b.z);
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

    // Finale pyramid pieces resting directly on the map ground
    const barrelGeo = track(new THREE.CylinderGeometry(0.55, 0.55, 1.25, 14));
    const crateGeo = track(new THREE.BoxGeometry(1.18, 1.18, 1.18));
    for (const p of plan.finalePieces) {
      const mat = track(new THREE.MeshStandardMaterial({ color: p.colorHex, roughness: 0.5, metalness: 0.15 }));
      const mesh = new THREE.Mesh(p.kind === 'barrel_pack' ? barrelGeo : crateGeo, mat);
      mesh.position.set(p.homeX, finaleBaseY + p.homeY, p.homeZ);
      finaleGroup.add(mesh);
      debrisMeshes.push(mesh);
    }

    // Single centered overhead sponsor gantry spanning above the domino wave with legs strictly outside the path
    const activeAds = adItems.length > 0 ? adItems : [DEFAULT_EMPTY_WASH_AD_ITEM];
    const gantry = computeDominoGantryPlacement(plan);
    const centerY = sampleY(gantry.x, gantry.z);
    const leftY = sampleY(gantry.leftX, gantry.leftZ);
    const rightY = sampleY(gantry.rightX, gantry.rightZ);
    const gantryItem = { ...activeAds[0], style: 'billboard' as const, scale: 1.0 };
    const gantryRig = createOverheadGantryRig(gantryItem, {
      poleHalfSpan: gantry.poleHalfSpan,
      clearanceY: gantry.clearanceY,
      boardW: gantry.boardW,
      boardH: gantry.boardH,
      leftFootYOffset: leftY - centerY,
      rightFootYOffset: rightY - centerY,
      doubleSided: true,
    });
    gantryRig.group.position.set(gantry.x, centerY, gantry.z);
    gantryRig.group.rotation.y = gantry.yawRad;
    propsGroup.add(gantryRig.group);
    adRigs.push(gantryRig);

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
    if (!plan) return { x: 0, y: 2, z: 0 };

    if (heroRig) {
      const gy = sampleY(state.heroX, state.heroZ);
      const fwdX = Math.sin(state.heroYawRad);
      const fwdZ = Math.cos(state.heroYawRad);
      const gFront = sampleY(state.heroX + fwdX * 1.4, state.heroZ + fwdZ * 1.4);
      const gBack = sampleY(state.heroX - fwdX * 1.4, state.heroZ - fwdZ * 1.4);
      const slopePitch = Math.max(-0.35, Math.min(0.35, Math.atan2(gFront - gBack, 2.8)));
      heroRig.root.position.set(state.heroX, gy + heroLift, state.heroZ);
      // Catalog rigs face -Z, so add PI to align nose with +yaw travel vector
      heroRig.root.rotation.order = 'YXZ';
      heroRig.root.rotation.set(slopePitch, state.heroYawRad + Math.PI, 0);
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
      m.position.set(d.x, finaleBaseY + d.y, d.z);
      m.rotation.set(d.rotX, 0, d.rotZ);
    }

    for (const ev of events) {
      if (ev.type === 'domino_hit' && ev.index % 3 === 0) {
        fx.emitSmoke(ev.x, sampleY(ev.x, ev.z) + 1.2, ev.z, false);
      } else if (ev.type === 'finale_boom') {
        fx.emitBurst(ev.x, sampleY(ev.x, ev.z) + 2.4, ev.z, 36);
      }
    }
    fx.step(dt, (x, z) => sampleY(x, z));

    if (state.phase === 'countdown' || state.phase === 'launch') {
      return { x: state.heroX, y: sampleY(state.heroX, state.heroZ) + 1.8, z: state.heroZ };
    }
    if (state.phase === 'finale_slowmo' || state.phase === 'done') {
      return { x: plan.finaleCenterX, y: finaleBaseY + 2.2, z: plan.finaleCenterZ };
    }
    const wave = plan.blocks[Math.min(plan.blocks.length - 1, state.activeWaveIdx)];
    return { x: wave.x, y: sampleY(wave.x, wave.z) + 1.8, z: wave.z };
  }

  return { root, populate, applyState, dispose: clearAll };
}

export type DominoChainStage = ReturnType<typeof createDominoChainStage>;
