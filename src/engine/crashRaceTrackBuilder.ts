import * as THREE from 'three';
import { DEFAULT_EMPTY_WASH_AD_ITEM, type AdBillboardItem } from '../sim/adBillboards.ts';
import { sampleTerrainHeight } from '../sim/physics.ts';
import type { TerrainState } from '../sim/types.ts';
import type { CrashRacePlan } from '../sim/crashRace/index.ts';
import { createAdBillboardRig, type AdBillboardRig } from './adBillboards3d.ts';
import {
  buildRampWedgeGeo,
  makeCheckerTexture,
  makeCurbTexture,
  makeHighResAsphaltTexture,
  spawnPluginPropMesh,
} from './crashRaceTextures.ts';

export interface BuiltCrashTrackBundle {
  hazardMeshes: Map<string, THREE.Object3D>;
  swingGates: THREE.Object3D[];
  adRigs: AdBillboardRig[];
  dispose: () => void;
}

/** Computes a safe elevated road deck Y above every hill and water plane across the track footprint. */
export function computeSafeCrashTrackBaseY(
  terrain: TerrainState | null,
  plan: CrashRacePlan,
  minWaterY = -999,
): number {
  if (!terrain) return Math.max(0.8, minWaterY + 3.2);
  let maxH = sampleTerrainHeight(terrain, 0, 0);
  const xSamples = [-plan.roadHalfWidth - 6, -plan.laneHalfWidth * 0.5, 0, plan.laneHalfWidth * 0.5, plan.roadHalfWidth + 6];
  for (let z = -48; z <= plan.finishZ + 80; z += 18) {
    for (const x of xSamples) {
      const h = sampleTerrainHeight(terrain, x, z);
      if (h > maxH) maxH = h;
    }
  }
  return Math.max(maxH + 1.8, minWaterY + 3.5);
}

export function buildCrashRaceTrack(
  trackGroup: THREE.Group,
  plan: CrashRacePlan,
  baseY: number,
  terrain: TerrainState | null,
  adItems: readonly AdBillboardItem[] = [],
): BuiltCrashTrackBundle {
  const hazardMeshes = new Map<string, THREE.Object3D>();
  const swingGates: THREE.Object3D[] = [];
  const adRigs: AdBillboardRig[] = [];

  const zStart = -56;
  const zEnd = plan.finishZ + 96;
  const totalLen = zEnd - zStart;
  const midZ = (zStart + zEnd) * 0.5;
  const deckW = plan.roadHalfWidth * 2;

  const asphaltTex = makeHighResAsphaltTexture(totalLen);
  const curbTex = makeCurbTexture(totalLen);
  const checkerTex = makeCheckerTexture();

  // 1. Continuous full-length asphalt highway deck (top surface sits EXACTLY at y = baseY)
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(deckW, 1.1, totalLen),
    new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.84, metalness: 0.06 }),
  );
  deck.position.set(0, baseY - 0.55, midZ);
  deck.receiveShadow = true;
  trackGroup.add(deck);

  const startStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(plan.laneHalfWidth * 2, 2.6),
    new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.65, polygonOffset: true, polygonOffsetFactor: -1 }),
  );
  startStrip.rotation.x = -Math.PI / 2;
  startStrip.position.set(0, baseY + 0.03, 0);
  trackGroup.add(startStrip);

  const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, roughness: 0.6, metalness: 0.1 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.38, metalness: 0.65 });
  const pierMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.9, metalness: 0.05 });

  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, totalLen), curbMat);
    curb.position.set(side * (deckW * 0.5 - 0.55), baseY + 0.12, midZ);
    trackGroup.add(curb);

    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.55, totalLen), railMat);
    rail.position.set(side * (deckW * 0.5 + 0.12), baseY + 0.72, midZ);
    trackGroup.add(rail);
  }

  for (let z = zStart + 18; z <= zEnd - 18; z += 30) {
    for (const side of [-1, 1]) {
      const px = side * (deckW * 0.42);
      const groundH = terrain ? sampleTerrainHeight(terrain, px, z) : baseY - 8;
      const pierH = Math.max(4, (baseY - 1.1) - (groundH - 3));
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.9, pierH, 2.2), pierMat);
      pier.position.set(px, baseY - 1.1 - pierH * 0.5, z);
      trackGroup.add(pier);
    }
  }

  // 2. Roadside Monetizable Reklame Banners strictly outside the guardrails (never in the road!)
  const activeAds: readonly AdBillboardItem[] = adItems.length > 0 ? adItems : [DEFAULT_EMPTY_WASH_AD_ITEM];
  let adIdx = 0;
  for (let z = 30; z < plan.finishZ - 16; z += 48) {
    for (const side of [-1, 1]) {
      const item = activeAds[adIdx % activeAds.length];
      adIdx += 1;
      const rig = createAdBillboardRig({ ...item, scale: 0.96 }, true, false, 'side');
      rig.group.position.set(side * (deckW * 0.5 + 6.4), baseY - 0.4, z);
      rig.group.rotation.y = side * -0.36;
      trackGroup.add(rig.group);
      adRigs.push(rig);
    }
  }

  // 3. Roadside scenery plugins: street_lamp & hot_air_balloon
  for (let z = 8; z < plan.finishZ + 32; z += 36) {
    for (const side of [-1, 1]) {
      const lamp = spawnPluginPropMesh('street_lamp', { x: side * (deckW * 0.5 + 0.8), y: baseY, z });
      if (lamp) {
        lamp.root.position.set(side * (deckW * 0.5 + 0.8), baseY, z);
        lamp.root.rotation.y = side > 0 ? Math.PI : 0;
        trackGroup.add(lamp.root);
      }
    }
  }
  for (let i = 0; i < 4; i++) {
    const bx = (i % 2 === 0 ? -1 : 1) * (deckW * 0.85 + 14);
    const bz = 55 + i * (plan.finishZ * 0.22);
    const balloon = spawnPluginPropMesh('hot_air_balloon', { x: bx, y: baseY + 20, z: bz });
    if (balloon) {
      balloon.root.position.set(bx, baseY + 20 + (i % 2) * 5, bz);
      balloon.root.scale.setScalar(1.8);
      trackGroup.add(balloon.root);
    }
  }

  // 4. Hazards: 1:1 ExtrudeGeometry asphalt stunt ramps + real plugin prop obstacles
  const rampMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.72, metalness: 0.14 });
  const rampLipMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#b45309', emissiveIntensity: 0.22, roughness: 0.4 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45, metalness: 0.35 });

  for (const hz of plan.hazards) {
    if (hz.kind === 'ramp') {
      const rampMesh = new THREE.Mesh(buildRampWedgeGeo(hz.width, hz.height, plan.rampLength), rampMat);
      rampMesh.position.set(hz.laneX, baseY, hz.z - plan.rampLength);
      rampMesh.castShadow = true; rampMesh.receiveShadow = true;
      trackGroup.add(rampMesh);

      const lip = new THREE.Mesh(new THREE.BoxGeometry(hz.width + 0.1, 0.24, 0.8), rampLipMat);
      lip.position.set(hz.laneX, baseY + hz.height - 0.1, hz.z - 0.3);
      trackGroup.add(lip);

      const ring = spawnPluginPropMesh('ring_gate', { x: hz.laneX, y: baseY + hz.height + 2.4, z: hz.z + 3.2 });
      if (ring) { ring.root.position.set(hz.laneX, baseY + hz.height + 2.4, hz.z + 3.2); trackGroup.add(ring.root); }
    } else if (hz.kind === 'barrel_pack') {
      const grp = new THREE.Group();
      for (let k = -1; k <= 1; k++) {
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.55, 12), barrelMat);
        br.position.set(k * 1.15, 0.78, k === 0 ? -0.4 : 0.3);
        br.castShadow = true;
        grp.add(br);
      }
      grp.position.set(hz.laneX, baseY, hz.z);
      trackGroup.add(grp);
      hazardMeshes.set(hz.id, grp);
    } else if (hz.kind === 'plugin_prop' && hz.propId) {
      const rig = spawnPluginPropMesh(hz.propId, { x: hz.laneX, y: baseY, z: hz.z }, hz.variantId);
      if (rig) {
        rig.root.position.set(hz.laneX, baseY, hz.z);
        if (hz.propId === 'swing_gate') { rig.root.scale.setScalar(1.35); swingGates.push(rig.root); }
        else if (hz.propId === 'barrier') { rig.root.scale.setScalar(1.15); }
        trackGroup.add(rig.root);
        hazardMeshes.set(hz.id, rig.root);
      }
    }
  }

  // 5. Checkered Finish Arch
  const postMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3, metalness: 0.25 });
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(1.2, 12, 1.2), postMat);
    post.position.set(side * (deckW * 0.5 - 1.2), baseY + 6, plan.finishZ);
    trackGroup.add(post);
  }
  const finishBanner = new THREE.Mesh(
    new THREE.BoxGeometry(deckW - 1.2, 2.5, 0.9),
    new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.3 }),
  );
  finishBanner.position.set(0, baseY + 11.2, plan.finishZ);
  trackGroup.add(finishBanner);

  return {
    hazardMeshes,
    swingGates,
    adRigs,
    dispose: () => {
      for (const rig of adRigs) rig.dispose();
      asphaltTex.dispose(); curbTex.dispose(); checkerTex.dispose();
    },
  };
}
