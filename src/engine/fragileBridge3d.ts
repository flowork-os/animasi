import * as THREE from 'three';
import { DEFAULT_EMPTY_WASH_AD_ITEM, type AdBillboardItem } from '../sim/adBillboards.ts';
import { createSceneObjectFromCatalog } from '../sim/catalog.ts';
import type { FragileBridgeEvent, FragileBridgePlan, FragileBridgeState } from '../sim/fragileBridge/index.ts';
import { sampleTerrainHeight } from '../sim/physics.ts';
import type { SceneObject, TerrainState } from '../sim/types.ts';
import { createOverheadGantryRig } from './adBillboards/overheadGantry.ts';
import type { AdBillboardRig } from './adBillboards3d.ts';
import { createCrashRaceFxPool } from './crashRaceFx.ts';
import { buildSceneObjectRig, type ModelRig } from './models.ts';

export type BridgeGroundSampler = (x: number, z: number) => number;

export function makeBridgeGroundSampler(
  terrain: TerrainState | null,
  minWaterY: number,
): BridgeGroundSampler {
  return (x: number, z: number): number => {
    const ty = terrain ? sampleTerrainHeight(terrain, x, z) : 0;
    return Math.max(minWaterY + 1.2, ty + 2.2);
  };
}

function makeWashBannerTex(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0284c7';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#e0f2fe';
    ctx.font = '900 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 66);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFragileBridgeStage() {
  const root = new THREE.Group();
  root.name = 'fragile_bridge_stage';
  const deckGroup = new THREE.Group();
  const washGroup = new THREE.Group();
  const vehicleGroup = new THREE.Group();
  root.add(deckGroup, washGroup, vehicleGroup);

  const fx = createCrashRaceFxPool(root);
  let disposables: Array<{ dispose: () => void }> = [];
  let adRigs: AdBillboardRig[] = [];
  let plankMeshes: Array<{ group: THREE.Group; mat: THREE.MeshStandardMaterial; baseY: number }> = [];
  let contenderRigs: Array<{ rig: ModelRig; lift: number }> = [];
  let bubbles: THREE.Mesh[] = [];
  let deckY = 2.0;
  let activePlan: FragileBridgePlan | null = null;

  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  function clearAll(): void {
    while (deckGroup.children.length > 0) deckGroup.remove(deckGroup.children[0]);
    while (washGroup.children.length > 0) washGroup.remove(washGroup.children[0]);
    while (vehicleGroup.children.length > 0) vehicleGroup.remove(vehicleGroup.children[0]);
    for (const r of adRigs) r.dispose();
    adRigs = [];
    for (const d of disposables) d.dispose();
    disposables = [];
    plankMeshes = [];
    contenderRigs = [];
    bubbles = [];
    fx.clear();
    activePlan = null;
  }

  function populate(
    plan: FragileBridgePlan,
    sampleY: BridgeGroundSampler,
    adItems: readonly AdBillboardItem[] = [],
  ): void {
    clearAll();
    activePlan = plan;
    deckY = Math.max(sampleY(0, plan.startZ), sampleY(0, plan.bridgeStartZ), sampleY(0, plan.bridgeEndZ));

    const roadMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }));
    const railMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 }));
    const postMat = track(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 }));
    const hw = plan.bridgeHalfWidth;

    // Approach & exit decks
    const appLen = plan.bridgeStartZ - (plan.startZ - 10);
    const appMesh = new THREE.Mesh(track(new THREE.BoxGeometry(hw * 2 + 1.2, 0.7, appLen)), roadMat);
    appMesh.position.set(0, deckY - 0.35, plan.startZ - 10 + appLen * 0.5);
    appMesh.receiveShadow = true;
    deckGroup.add(appMesh);

    const exitLen = (plan.finishZ + 12) - plan.bridgeEndZ;
    const exitMesh = new THREE.Mesh(track(new THREE.BoxGeometry(hw * 2 + 1.2, 0.7, exitLen)), roadMat);
    exitMesh.position.set(0, deckY - 0.35, plan.bridgeEndZ + exitLen * 0.5);
    exitMesh.receiveShadow = true;
    deckGroup.add(exitMesh);

    // Water / Mud / Lava pit beneath the bridge
    const pitLen = plan.bridgeEndZ - plan.bridgeStartZ + 8;
    const pitCenterZ = (plan.bridgeStartZ + plan.bridgeEndZ) * 0.5;
    const pitMat = track(new THREE.MeshStandardMaterial({
      color: plan.surfaceColorHex,
      emissive: plan.surfaceKind === 'lava' ? '#dc2626' : '#000000',
      emissiveIntensity: plan.surfaceKind === 'lava' ? 0.55 : 0,
      roughness: plan.surfaceKind === 'water' ? 0.16 : 0.72,
      metalness: plan.surfaceKind === 'water' ? 0.25 : 0.05,
    }));
    const pitPlane = new THREE.Mesh(track(new THREE.BoxGeometry(hw * 2 + 16, 0.8, pitLen)), pitMat);
    pitPlane.position.set(0, deckY - plan.pitDepthM, pitCenterZ);
    deckGroup.add(pitPlane);

    // Side pylons & rope guide rails kept clear of vehicle path
    const railGeo = track(new THREE.BoxGeometry(0.24, 0.24, plan.bridgeEndZ - plan.bridgeStartZ));
    for (const sx of [-(hw + 0.55), hw + 0.55]) {
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(sx, deckY + 1.15, pitCenterZ);
      deckGroup.add(rail);
      for (const pz of [plan.bridgeStartZ, pitCenterZ, plan.bridgeEndZ]) {
        const pylon = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.38, plan.pitDepthM + 2.2, 8)), postMat);
        pylon.position.set(sx, deckY - plan.pitDepthM * 0.5 + 0.8, pz);
        deckGroup.add(pylon);
      }
    }

    // Segmented crumbling wooden planks
    const plankGeo = track(new THREE.BoxGeometry(hw * 2, 0.48, 4.18));
    for (const p of plan.planks) {
      const g = new THREE.Group();
      const mat = track(new THREE.MeshStandardMaterial({
        color: p.initialHp === 1 ? '#b45309' : p.initialHp === 2 ? '#92400e' : '#78350f',
        roughness: 0.78,
      }));
      const plank = new THREE.Mesh(plankGeo, mat);
      plank.castShadow = true;
      plank.receiveShadow = true;
      g.add(plank);
      g.position.set(0, deckY - 0.24, p.zCenter);
      deckGroup.add(g);
      plankMeshes.push({ group: g, mat, baseY: deckY - 0.24 });
    }

    // Foam Car Wash finish arch at plan.washZ
    const wMat = track(new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.3 }));
    const whiteMat = track(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 }));
    for (const sx of [-(hw + 0.2), hw + 0.2]) {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 5.4, 2.2)), wMat);
      leg.position.set(sx, deckY + 2.7, plan.washZ);
      washGroup.add(leg);
    }
    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(hw * 2 + 1.5, 1.1, 2.4)), whiteMat);
    roof.position.set(0, deckY + 5.6, plan.washZ);
    washGroup.add(roof);
    const wTex = track(makeWashBannerTex(plan.lang === 'id' ? 'CUCI BUSA!' : 'FOAM WASH!'));
    for (const sz of [-1.24, 1.24]) {
      const sign = new THREE.Mesh(track(new THREE.PlaneGeometry(7.8, 1.25)), track(new THREE.MeshBasicMaterial({ map: wTex })));
      sign.position.set(0, deckY + 5.6, plan.washZ + sz);
      if (sz < 0) sign.rotation.y = Math.PI;
      washGroup.add(sign);
    }
    const bGeo = track(new THREE.SphereGeometry(0.32, 8, 8));
    const bMat = track(new THREE.MeshBasicMaterial({ color: '#e0f2fe' }));
    for (let i = 0; i < 14; i += 1) {
      const b = new THREE.Mesh(bGeo, bMat);
      b.position.set((i % 7 - 3) * 1.25, deckY + 1.4 + Math.floor(i / 7) * 1.6, plan.washZ);
      washGroup.add(b);
      bubbles.push(b);
    }

    // Single centered overhead sponsor gantry with legs strictly OUTSIDE the bridge (±9.0m)
    const adItem = adItems.length > 0 ? adItems[plan.seed % adItems.length] : DEFAULT_EMPTY_WASH_AD_ITEM;
    const gantry = createOverheadGantryRig(adItem, {
      poleHalfSpan: hw + 4.2,
      clearanceY: 5.5,
      boardW: 11.4,
      boardH: 3.9,
      doubleSided: true,
    });
    gantry.group.position.set(0, deckY, pitCenterZ);
    gantry.setLitBoost(0.7);
    deckGroup.add(gantry.group);
    adRigs.push(gantry);

    // Pre-build all 3 catalog contenders; contender [0] visible immediately at startZ
    for (const c of plan.contenders) {
      const obj: SceneObject =
        createSceneObjectFromCatalog(c.assetId, { x: 0, y: deckY, z: plan.startZ }) ??
        createSceneObjectFromCatalog('sport_car', { x: 0, y: deckY, z: plan.startZ })!;
      obj.color = c.colorHex;
      const rig = buildSceneObjectRig(obj);
      const box = new THREE.Box3().setFromObject(rig.root);
      const lift = Number.isFinite(box.min.y) ? -box.min.y : 0;
      rig.root.position.set(0, deckY + lift, plan.startZ);
      rig.root.rotation.order = 'YXZ';
      rig.root.rotation.set(0, Math.PI, 0);
      rig.root.visible = c.index === 0;
      vehicleGroup.add(rig.root);
      contenderRigs.push({ rig, lift });
    }
  }

  function applyState(state: FragileBridgeState, events: FragileBridgeEvent[], dt: number): THREE.Vector3 {
    if (!activePlan) return new THREE.Vector3();

    for (const ev of events) {
      if (ev.type === 'splash_fall') {
        fx.emitBurst(0, deckY - 0.5, state.vehicleZ, 24);
        fx.emitSmoke(0, deckY - 0.2, state.vehicleZ, activePlan.surfaceKind !== 'water');
        if (activePlan.surfaceKind === 'lava') fx.emitFire(0, deckY - 0.3, state.vehicleZ, 0.9);
      } else if (ev.type === 'wash_enter') {
        fx.emitBurst(0, deckY + 2.0, activePlan.washZ, 20);
      } else if (ev.type === 'contender_pass' || ev.type === 'finale_start') {
        fx.emitBurst(0, deckY + 2.6, activePlan.washZ, 24);
      }
    }
    fx.step(dt * state.timeScale, () => deckY - activePlan!.pitDepthM);

    // Update plank crack tint, shake & gravity drop
    for (let i = 0; i < plankMeshes.length; i += 1) {
      const pm = plankMeshes[i];
      const ps = state.plankStates[i];
      if (!ps) continue;
      pm.group.position.y = pm.baseY + ps.dropY;
      pm.group.position.x = ps.shake > 0 ? Math.sin(state.elapsedSec * 42 + i) * 0.14 * ps.shake : 0;
      pm.group.rotation.set(ps.tiltX, 0, ps.tiltZ);
      if (ps.fallen) pm.mat.color.set('#451a03');
      else if (ps.cracked) pm.mat.color.set('#d97706');
      else pm.mat.color.set('#78350f');
    }

    // Swirling bubbles in Car Wash arch
    bubbles.forEach((b, idx) => {
      b.position.y = deckY + 1.0 + ((state.elapsedSec * 2.2 + idx * 0.43) % 3.6);
    });

    // Update active contender rig visibility & pose
    contenderRigs.forEach((entry, idx) => {
      const show = state.phase === 'finale' || state.phase === 'done'
        ? idx === activePlan!.winnerIndex
        : idx === state.activeIndex;
      entry.rig.root.visible = show;
      if (!show) return;
      if (state.phase === 'finale' || state.phase === 'done') {
        entry.rig.root.position.set(0, deckY + entry.lift, activePlan!.washZ + 5);
        entry.rig.root.rotation.set(0, state.elapsedSec * 0.9, 0);
      } else {
        entry.rig.root.position.set(0, deckY + entry.lift + state.vehicleY, state.vehicleZ);
        entry.rig.root.rotation.order = 'YXZ';
        // Catalog rigs face -Z, so yaw Math.PI points nose forward down +Z along the bridge
        entry.rig.root.rotation.set(-state.vehiclePitch, Math.PI, state.vehicleRoll);
      }
    });

    if (state.phase === 'intro_guess' || state.phase === 'countdown') {
      return new THREE.Vector3(0, deckY + 2.9, activePlan.bridgeStartZ + 4);
    }
    return new THREE.Vector3(0, deckY + Math.max(-2.5, state.vehicleY) + 1.4, state.vehicleZ);
  }

  return {
    root,
    populate,
    applyState,
    getDeckY: () => deckY,
    dispose: clearAll,
  };
}

export type FragileBridgeStage = ReturnType<typeof createFragileBridgeStage>;
