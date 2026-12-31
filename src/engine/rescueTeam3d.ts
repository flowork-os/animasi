import * as THREE from 'three';
import { DEFAULT_EMPTY_WASH_AD_ITEM, type AdBillboardItem } from '../sim/adBillboards.ts';
import { createSceneObjectFromCatalog } from '../sim/catalog.ts';
import { sampleTerrainHeight } from '../sim/physics.ts';
import type { RescueTeamEvent, RescueTeamPlan, RescueTeamState } from '../sim/rescueTeam/index.ts';
import type { SceneObject, TerrainState } from '../sim/types.ts';
import { createOverheadGantryRig } from './adBillboards/overheadGantry.ts';
import type { AdBillboardRig } from './adBillboards3d.ts';
import { createCrashRaceFxPool } from './crashRaceFx.ts';
import { buildSceneObjectRig, type ModelRig } from './models.ts';

export type RescueGroundSampler = (x: number, z: number) => number;

export function makeRescueGroundSampler(
  terrain: TerrainState | null,
  minWaterY: number,
): RescueGroundSampler {
  return (x: number, z: number): number => {
    const ty = terrain ? sampleTerrainHeight(terrain, x, z) : 0;
    return Math.max(minWaterY + 1.0, ty + 0.2);
  };
}

function makeBannerTex(text: string, bg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#fefce8';
    ctx.font = '900 44px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 66);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createRescueTeamStage() {
  const root = new THREE.Group();
  root.name = 'rescue_team_stage';
  const roadGroup = new THREE.Group();
  const unitGroup = new THREE.Group();
  const washGroup = new THREE.Group();
  root.add(roadGroup, washGroup, unitGroup);

  const fx = createCrashRaceFxPool(root);
  let disposables: Array<{ dispose: () => void }> = [];
  let adRigs: AdBillboardRig[] = [];
  let unitRigs: Array<{ rig: ModelRig; lift: number; beacon: THREE.Mesh }> = [];
  let victimEntry: { rig: ModelRig; lift: number } | null = null;
  let waterJet: THREE.Mesh | null = null;
  let bubbles: THREE.Mesh[] = [];
  let roadY = 1.0;
  let fxTick = 0;
  let activePlan: RescueTeamPlan | null = null;

  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  function clearAll(): void {
    while (roadGroup.children.length > 0) roadGroup.remove(roadGroup.children[0]);
    while (unitGroup.children.length > 0) unitGroup.remove(unitGroup.children[0]);
    while (washGroup.children.length > 0) washGroup.remove(washGroup.children[0]);
    for (const r of adRigs) r.dispose();
    adRigs = [];
    for (const d of disposables) d.dispose();
    disposables = [];
    unitRigs = [];
    victimEntry = null;
    waterJet = null;
    bubbles = [];
    fx.clear();
    fxTick = 0;
    activePlan = null;
  }

  function populate(
    plan: RescueTeamPlan,
    sampleY: RescueGroundSampler,
    adItems: readonly AdBillboardItem[] = [],
  ): void {
    clearAll();
    activePlan = plan;
    roadY = Math.max(sampleY(0, plan.startZ), sampleY(0, plan.accidentZ), sampleY(0, plan.washZ));

    const hw = plan.corridorHalfWidth;
    const len = plan.finishZ - plan.startZ + 28;
    const midZ = (plan.startZ + plan.finishZ) * 0.5;
    const roadMat = track(new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 }));
    const stripeMat = track(new THREE.MeshBasicMaterial({ color: '#facc15' }));
    const road = new THREE.Mesh(track(new THREE.BoxGeometry(hw * 2, 0.5, len)), roadMat);
    road.position.set(0, roadY - 0.25, midZ);
    road.receiveShadow = true;
    roadGroup.add(road);

    for (let z = plan.startZ - 6; z <= plan.finishZ + 6; z += 5.5) {
      const dash = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.04, 2.4)), stripeMat);
      dash.position.set(0, roadY + 0.02, z);
      roadGroup.add(dash);
    }

    // Single centered overhead sponsor gantry with legs strictly OUTSIDE road (±(hw + 3.2))
    const adItem = adItems.length > 0 ? adItems[plan.seed % adItems.length] : DEFAULT_EMPTY_WASH_AD_ITEM;
    const gantry = createOverheadGantryRig(adItem, {
      poleHalfSpan: hw + 3.2,
      clearanceY: 5.8,
      boardW: 11.4,
      boardH: 3.9,
      doubleSided: true,
    });
    gantry.group.position.set(0, roadY, plan.accidentZ + 4);
    gantry.setLitBoost(0.7);
    roadGroup.add(gantry.group);
    adRigs.push(gantry);

    // Foam Car Wash arch at plan.washZ (Act 3 finale!)
    const wMat = track(new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.28 }));
    const roofMat = track(new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.28 }));
    for (const sx of [-(hw - 0.6), hw - 0.6]) {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 5.4, 2.6)), wMat);
      leg.position.set(sx, roadY + 2.7, plan.washZ);
      washGroup.add(leg);
    }
    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(hw * 2 - 0.1, 1.15, 2.8)), roofMat);
    roof.position.set(0, roadY + 5.65, plan.washZ);
    washGroup.add(roof);
    const wTex = track(makeBannerTex(plan.lang === 'id' ? 'CUCI BUSA!' : 'FOAM WASH!', '#0284c7'));
    for (const sz of [-1.45, 1.45]) {
      const sign = new THREE.Mesh(track(new THREE.PlaneGeometry(8.6, 1.35)), track(new THREE.MeshBasicMaterial({ map: wTex })));
      sign.position.set(0, roadY + 5.65, plan.washZ + sz);
      if (sz < 0) sign.rotation.y = Math.PI;
      washGroup.add(sign);
    }
    const bGeo = track(new THREE.SphereGeometry(0.36, 8, 8));
    const bMat = track(new THREE.MeshBasicMaterial({ color: '#e0f2fe' }));
    for (let i = 0; i < 16; i += 1) {
      const b = new THREE.Mesh(bGeo, bMat);
      b.position.set((i % 8 - 3.5) * 1.15, roadY + 1.2 + Math.floor(i / 8) * 1.7, plan.washZ);
      washGroup.add(b);
      bubbles.push(b);
    }

    // Build victim car facing forward (+Z)
    const vObj: SceneObject =
      createSceneObjectFromCatalog(plan.victimAssetId, { x: 0, y: roadY, z: plan.accidentZ }) ??
      createSceneObjectFromCatalog('pickup_raptor', { x: 0, y: roadY, z: plan.accidentZ })!;
    vObj.color = plan.victimColorHex;
    const vRig = buildSceneObjectRig(vObj);
    const vBox = new THREE.Box3().setFromObject(vRig.root);
    const vLift = Number.isFinite(vBox.min.y) ? -vBox.min.y : 0;
    vRig.root.rotation.order = 'YXZ';
    vRig.root.rotation.set(0, Math.PI, 0);
    vRig.root.position.set(0, roadY + vLift, plan.accidentZ);
    unitGroup.add(vRig.root);
    victimEntry = { rig: vRig, lift: vLift };

    // Build water jet spray cone attached to stage (shown during Act 2)
    const jetMat = track(new THREE.MeshBasicMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.72 }));
    waterJet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.14, 9.0, 10)), jetMat);
    waterJet.rotation.x = Math.PI * 0.5;
    waterJet.visible = false;
    unitGroup.add(waterJet);

    // Build 3 rescue units facing FORWARD (+Z via YXZ rotation.y = Math.PI!)
    const beaconGeo = track(new THREE.SphereGeometry(0.28, 8, 8));
    for (const u of plan.units) {
      const obj: SceneObject =
        createSceneObjectFromCatalog(u.assetId, { x: u.laneX, y: roadY, z: plan.startZ }) ??
        createSceneObjectFromCatalog('police_car', { x: u.laneX, y: roadY, z: plan.startZ })!;
      const rig = buildSceneObjectRig(obj);
      const box = new THREE.Box3().setFromObject(rig.root);
      const lift = Number.isFinite(box.min.y) ? -box.min.y : 0;
      rig.root.rotation.order = 'YXZ';
      rig.root.rotation.set(0, Math.PI, 0);
      rig.root.position.set(u.laneX, roadY + lift, plan.startZ);

      const beaconMat = track(new THREE.MeshBasicMaterial({ color: u.colorHex }));
      const beacon = new THREE.Mesh(beaconGeo, beaconMat);
      beacon.position.set(0, 3.1, 0);
      rig.root.add(beacon);

      unitGroup.add(rig.root);
      unitRigs.push({ rig, lift, beacon });
    }
  }

  function applyState(state: RescueTeamState, events: RescueTeamEvent[], dt: number): THREE.Vector3 {
    if (!activePlan) return new THREE.Vector3();

    fxTick += dt;
    if (state.fireLevel > 0.05 && fxTick >= 0.11) {
      fxTick = 0;
      fx.emitFire(0, roadY + 1.1, state.victimZ + 1.2, state.fireLevel * 0.85);
      fx.emitSmoke(0, roadY + 1.8, state.victimZ + 1.0, state.fireLevel > 0.45);
    }
    for (const ev of events) {
      if (ev.type === 'fire_extinguished' || ev.type === 'wash_complete' || ev.type === 'finale_start') {
        fx.emitBurst(0, roadY + 2.4, state.victimZ, 26);
      }
    }
    fx.step(dt, () => roadY);

    // Update bubbles in Foam Car Wash
    bubbles.forEach((b, idx) => {
      b.position.y = roadY + 0.9 + ((state.elapsedSec * 2.4 + idx * 0.4) % 3.8);
    });

    // Update victim pose
    if (victimEntry) {
      const wobble = state.phase === 'act3_wash' && state.washProgress > 0 && state.washProgress < 1
        ? Math.sin(state.elapsedSec * 14) * 0.05
        : 0;
      victimEntry.rig.root.position.set(0, roadY + victimEntry.lift, state.victimZ);
      victimEntry.rig.root.rotation.order = 'YXZ';
      victimEntry.rig.root.rotation.set(0, Math.PI, wobble);
    }

    // Update rescue units + flashing emergency beacons
    unitRigs.forEach((entry, idx) => {
      const us = state.unitStates[idx];
      if (!us) return;
      entry.rig.root.position.set(us.x, roadY + entry.lift, us.z);
      entry.rig.root.rotation.order = 'YXZ';
      entry.rig.root.rotation.set(0, Math.PI, 0);
      const pulse = us.sirenOn && Math.sin(state.elapsedSec * 18 + idx * 2.1) > 0;
      entry.beacon.visible = us.sirenOn;
      entry.beacon.scale.setScalar(pulse ? 1.6 : 0.9);
    });

    // Fire truck water spray stream during Act 2
    if (waterJet) {
      const fireUnit = state.unitStates[0];
      const spraying = state.phase === 'act2_rescue' && state.fireLevel > 0.02 && Boolean(fireUnit);
      waterJet.visible = spraying;
      if (spraying && fireUnit) {
        const midX = fireUnit.x * 0.5;
        const midZ = (fireUnit.z + state.victimZ) * 0.5 + 1.0;
        waterJet.position.set(midX, roadY + 2.0 + Math.sin(state.elapsedSec * 22) * 0.14, midZ);
        waterJet.rotation.z = Math.atan2(fireUnit.x, state.victimZ - fireUnit.z);
      }
    }

    if (state.phase === 'intro_guess' || state.phase === 'countdown') {
      return new THREE.Vector3(0, roadY + 2.8, activePlan.accidentZ - 4);
    }
    if (state.phase === 'act2_rescue') {
      return new THREE.Vector3(0, roadY + 1.8, state.victimZ - 2);
    }
    return new THREE.Vector3(0, roadY + 1.8, state.phase === 'act3_wash' ? state.victimZ : (state.unitStates[activePlan.fastestIndex]?.z ?? state.victimZ));
  }

  return {
    root,
    populate,
    applyState,
    getRoadY: () => roadY,
    dispose: clearAll,
  };
}

export type RescueTeamStage = ReturnType<typeof createRescueTeamStage>;
