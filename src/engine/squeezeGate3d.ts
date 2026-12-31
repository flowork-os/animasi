import * as THREE from 'three';
import { DEFAULT_EMPTY_WASH_AD_ITEM, type AdBillboardItem } from '../sim/adBillboards.ts';
import { createSceneObjectFromCatalog } from '../sim/catalog.ts';
import { sampleTerrainHeight } from '../sim/physics.ts';
import type { SqueezeGateEvent, SqueezeGatePlan, SqueezeGateState } from '../sim/squeezeGate/index.ts';
import type { SceneObject, TerrainState } from '../sim/types.ts';
import { createOverheadGantryRig } from './adBillboards/overheadGantry.ts';
import type { AdBillboardRig } from './adBillboards3d.ts';
import { createCrashRaceFxPool } from './crashRaceFx.ts';
import { buildSceneObjectRig, type ModelRig } from './models.ts';

export type SqueezeGroundSampler = (x: number, z: number) => number;

export function makeSqueezeGroundSampler(
  terrain: TerrainState | null,
  minWaterY: number,
): SqueezeGroundSampler {
  return (x: number, z: number): number => {
    const ty = terrain ? sampleTerrainHeight(terrain, x, z) : 0;
    return Math.max(minWaterY + 0.35, ty);
  };
}

function makeHazardBarTexture(text: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = '#111827';
    for (let x = -128; x < 640; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 32, 0);
      ctx.lineTo(x - 16, 128);
      ctx.lineTo(x - 48, 128);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(15,23,42,0.88)';
    ctx.fillRect(110, 22, 292, 84);
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 5;
    ctx.strokeRect(110, 22, 292, 84);
    ctx.fillStyle = '#fef08a';
    ctx.font = '900 50px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 65);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createSqueezeGateStage() {
  const root = new THREE.Group();
  root.name = 'squeeze_gate_stage';
  const trackGroup = new THREE.Group();
  const gateGroup = new THREE.Group();
  const vehicleGroup = new THREE.Group();
  root.add(trackGroup, gateGroup, vehicleGroup);

  const fx = createCrashRaceFxPool(root);
  let disposables: Array<{ dispose: () => void }> = [];
  let adRigs: AdBillboardRig[] = [];
  let contenderRigs: Array<{ rig: ModelRig; lift: number }> = [];
  let swingFlap: THREE.Group | null = null;
  let sampleY: SqueezeGroundSampler = () => 0;
  let gateBaseY = 0;
  let barMat: THREE.MeshStandardMaterial | null = null;
  let activePlan: SqueezeGatePlan | null = null;

  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  function clearAll(): void {
    while (trackGroup.children.length > 0) trackGroup.remove(trackGroup.children[0]);
    while (gateGroup.children.length > 0) gateGroup.remove(gateGroup.children[0]);
    while (vehicleGroup.children.length > 0) vehicleGroup.remove(vehicleGroup.children[0]);
    for (const rig of adRigs) rig.dispose();
    adRigs = [];
    for (const d of disposables) d.dispose();
    disposables = [];
    contenderRigs = [];
    swingFlap = null;
    barMat = null;
    fx.clear();
    activePlan = null;
  }

  function populate(
    plan: SqueezeGatePlan,
    groundSampler: SqueezeGroundSampler,
    adItems: readonly AdBillboardItem[] = [],
  ): void {
    clearAll();
    activePlan = plan;
    sampleY = groundSampler;
    gateBaseY = sampleY(0, plan.gateZ);

    // Asphalt corridor strips conforming closely to the real map contour
    const roadMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }));
    const stripeMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 }));
    const coneMat = track(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 }));
    const coneGeo = track(new THREE.ConeGeometry(0.32, 0.82, 10));
    const curbRedMat = track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.65 }));
    const curbWhiteMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.65 }));
    const segLen = 6;
    const zMin = plan.startZ - 8;
    const zMax = plan.finishZ + 12;
    const segGeo = track(new THREE.BoxGeometry(plan.corridorHalfWidth * 2, 0.14, segLen + 0.15));
    const lineGeo = track(new THREE.BoxGeometry(0.22, 0.16, 2.8));
    const curbGeo = track(new THREE.BoxGeometry(0.42, 0.24, segLen));

    let segIdx = 0;
    for (let z = zMin; z <= zMax; z += segLen) {
      const gy = sampleY(0, z);
      const nextGy = sampleY(0, z + segLen);
      const slopePitch = Math.atan2(gy - nextGy, segLen);
      const slab = new THREE.Mesh(segGeo, roadMat);
      slab.position.set(0, gy + 0.02, z);
      slab.rotation.x = slopePitch;
      slab.receiveShadow = true;
      trackGroup.add(slab);

      const line = new THREE.Mesh(lineGeo, stripeMat);
      line.position.set(0, gy + 0.04, z);
      line.rotation.x = slopePitch;
      trackGroup.add(line);

      const cm = segIdx % 2 === 0 ? curbRedMat : curbWhiteMat;
      for (const side of [-1, 1]) {
        const curb = new THREE.Mesh(curbGeo, cm);
        curb.position.set(side * plan.corridorHalfWidth, gy + 0.08, z);
        curb.rotation.x = slopePitch;
        trackGroup.add(curb);
      }

      if (z > plan.startZ + 4 && z < plan.gateZ - 4 && segIdx % 2 === 0) {
        const t = (z - plan.startZ) / Math.max(1, plan.gateZ - plan.startZ);
        const funnelX = Math.max(plan.gapWidthM * 0.5 + 0.55, plan.corridorHalfWidth - 0.8 - t * (plan.corridorHalfWidth - plan.gapWidthM * 0.5 - 1.2));
        for (const side of [-1, 1]) {
          const cone = new THREE.Mesh(coneGeo, coneMat);
          cone.position.set(side * funnelX, gy + 0.42, z);
          cone.castShadow = true;
          trackGroup.add(cone);
        }
      }
      segIdx += 1;
    }

    // Narrowing Size Gate (left/right concrete pillars + glowing hazard crossbar)
    const wallMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7, metalness: 0.2 }));
    const pillarW = Math.max(1.8, (plan.corridorHalfWidth * 2 - plan.gapWidthM) * 0.5);
    const gateH = Math.max(plan.gapHeightM + 1.4, 5.4);
    const pillarGeo = track(new THREE.BoxGeometry(pillarW, gateH, 1.55));
    for (const side of [-1, 1]) {
      const p = new THREE.Mesh(pillarGeo, wallMat);
      p.position.set(side * (plan.gapWidthM * 0.5 + pillarW * 0.5), gateBaseY + gateH * 0.5, plan.gateZ);
      p.castShadow = true;
      p.receiveShadow = true;
      gateGroup.add(p);
    }

    const barTex = track(makeHazardBarTexture(plan.gateSpec.label));
    barMat = track(new THREE.MeshStandardMaterial({ map: barTex, roughness: 0.45, metalness: 0.1 }));
    const barH = 1.15;
    const bar = new THREE.Mesh(track(new THREE.BoxGeometry(plan.gapWidthM + pillarW * 2 + 0.2, barH, 1.65)), barMat);
    bar.position.set(0, gateBaseY + plan.gapHeightM + barH * 0.5, plan.gateZ);
    bar.castShadow = true;
    gateGroup.add(bar);

    // Lightweight translucent swing flap inside the gate so passing feels tactile
    swingFlap = new THREE.Group();
    swingFlap.position.set(0, gateBaseY + plan.gapHeightM, plan.gateZ + 0.3);
    const flapGeo = track(new THREE.PlaneGeometry(plan.gapWidthM * 0.94, Math.max(0.8, plan.gapHeightM * 0.48)));
    const flapMat = track(new THREE.MeshStandardMaterial({ color: 0x22c55e, transparent: true, opacity: 0.34, side: THREE.DoubleSide }));
    const flapMesh = new THREE.Mesh(flapGeo, flapMat);
    flapMesh.position.set(0, -Math.max(0.4, plan.gapHeightM * 0.24), 0);
    swingFlap.add(flapMesh);
    gateGroup.add(swingFlap);

    // Single centered overhead sponsor gantry spanning strictly OUTSIDE the road curbs (+-corridorHalfWidth)
    const activeAds = adItems.length > 0 ? adItems : [DEFAULT_EMPTY_WASH_AD_ITEM];
    const gantryHalfSpan = plan.corridorHalfWidth + 1.8;
    const leftGroundY = sampleY(-gantryHalfSpan, plan.gateZ);
    const rightGroundY = sampleY(gantryHalfSpan, plan.gateZ);
    const gantryItem = { ...activeAds[0], style: 'billboard' as const, scale: 1.0 };
    const gantryRig = createOverheadGantryRig(gantryItem, {
      poleHalfSpan: gantryHalfSpan,
      clearanceY: Math.max(plan.gapHeightM + 1.4, 5.4) + 1.05,
      boardW: 10.6,
      boardH: 3.9,
      leftFootYOffset: leftGroundY - gateBaseY,
      rightFootYOffset: rightGroundY - gateBaseY,
      doubleSided: true,
    });
    gantryRig.group.position.set(0, gateBaseY, plan.gateZ);
    trackGroup.add(gantryRig.group);
    adRigs.push(gantryRig);

    // Pre-build contender vehicle rigs calibrated to Box3 height; immediately show contender 0 at startZ
    const startGroundY = sampleY(0, plan.startZ);
    plan.contenders.forEach((c, idx) => {
      const obj: SceneObject = createSceneObjectFromCatalog(c.assetId, { x: 0, y: 0, z: 0 }, { visible: true });
      const rig = buildSceneObjectRig(obj);
      rig.root.scale.setScalar(obj.scale || 1);
      rig.root.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(rig.root);
      const lift = box.isEmpty() ? 0 : Math.max(0, -box.min.y);
      rig.root.position.set(0, startGroundY + lift, plan.startZ);
      rig.root.rotation.order = 'YXZ';
      rig.root.rotation.set(0, Math.PI, 0);
      rig.root.visible = idx === 0;
      vehicleGroup.add(rig.root);
      contenderRigs.push({ rig, lift });
    });
  }

  function applyState(state: SqueezeGateState, events: SqueezeGateEvent[], dt: number): { x: number; y: number; z: number } {
    const plan = activePlan;
    if (!plan) return { x: 0, y: 2, z: 0 };

    if (barMat) {
      barMat.emissive.setHex(state.gateImpactFlash > 0.05 ? 0xef4444 : 0x000000);
      barMat.emissiveIntensity = state.gateImpactFlash * 0.9;
    }
    if (swingFlap) {
      swingFlap.rotation.x = -state.swingAngleRad;
    }

    for (let i = 0; i < contenderRigs.length; i++) {
      const entry = contenderRigs[i];
      const active = i === state.activeIndex;
      entry.rig.root.visible = active;
      if (active) {
        const gy = sampleY(state.vehicleX, state.vehicleZ);
        entry.rig.root.position.set(state.vehicleX, gy + entry.lift + state.vehicleY, state.vehicleZ);
        entry.rig.root.rotation.order = 'YXZ';
        // Catalog rigs face -Z so add PI to point nose down +Z towards gateZ
        entry.rig.root.rotation.set(
          state.vehiclePitchRad,
          Math.PI + state.vehicleYawOffsetRad,
          state.vehicleRollRad,
        );
      }
    }

    for (const ev of events) {
      if (ev.type === 'gate_bonk') {
        fx.emitBurst(0, gateBaseY + 2.0, ev.z - 0.6, 28);
      } else if (ev.type === 'gate_pass') {
        fx.emitSmoke(0, gateBaseY + 1.4, ev.z + 1.2, false);
      }
    }
    fx.step(dt, (x, z) => sampleY(x, z));

    const lookZ = state.phase === 'intro_guess' || state.phase === 'countdown'
      ? plan.gateZ - 4
      : state.phase === 'finale' || state.phase === 'done'
        ? plan.gateZ
        : Math.min(plan.gateZ + 4, state.vehicleZ + 6);
    const lookY = state.phase === 'intro_guess' || state.phase === 'countdown'
      ? sampleY(0, lookZ) + 4.4
      : sampleY(0, lookZ) + 1.8;
    return { x: state.vehicleX, y: lookY, z: lookZ };
  }

  return { root, populate, applyState, dispose: clearAll };
}

export type SqueezeGateStage = ReturnType<typeof createSqueezeGateStage>;
