import * as THREE from 'three';
import { DEFAULT_EMPTY_WASH_AD_ITEM, type AdBillboardItem } from '../sim/adBillboards.ts';
import { sampleTerrainHeight } from '../sim/physics.ts';
import type { TerrainState } from '../sim/types.ts';
import { getHazardLength, type CrashRacePlan } from '../sim/crashRace/index.ts';
import { createAdBillboardRig, type AdBillboardRig } from './adBillboards3d.ts';
import { buildCrashEduGatesAndGantry } from './crashRaceEduGates.ts';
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

  // 1. Continuous full-length asphalt highway (top EXACTLY at y = baseY)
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

  for (let z = zStart + 18; z <= zEnd - 18; z += 34) {
    for (const side of [-1, 1]) {
      const px = side * (deckW * 0.42);
      const groundH = terrain ? sampleTerrainHeight(terrain, px, z) : baseY - 8;
      const pierH = Math.max(4, (baseY - 1.1) - (groundH - 3));
      const pier = new THREE.Mesh(new THREE.BoxGeometry(1.9, pierH, 2.2), pierMat);
      pier.position.set(px, baseY - 1.1 - pierH * 0.5, z);
      trackGroup.add(pier);
    }
  }

  // 2. Centered overhead sponsor gantry + roadside Reklame banners STRICTLY outside guardrails
  const eduGateBundle = buildCrashEduGatesAndGantry(trackGroup, plan, baseY, adItems);
  adRigs.push(...eduGateBundle.adRigs);
  const activeAds: readonly AdBillboardItem[] = adItems.length > 0 ? adItems : [DEFAULT_EMPTY_WASH_AD_ITEM];
  let adIdx = 1;
  if (plan.variant !== 'edu') {
    for (let z = 62; z < plan.finishZ - 20; z += 56) {
      for (const side of [-1, 1]) {
        const rig = createAdBillboardRig({ ...activeAds[adIdx++ % activeAds.length], scale: 0.98 }, true, false, 'side');
        rig.group.position.set(side * (deckW * 0.5 + 6.8), baseY - 0.4, z);
        rig.group.rotation.y = side * -0.36;
        trackGroup.add(rig.group);
        adRigs.push(rig);
      }
    }
  }

  // 3. Roadside world scenery plugins (outside road deck)
  const sideScenery = ['oak_tree', 'pine_tree', 'house', 'barn', 'counting_tower'];
  for (let z = 12; z < plan.finishZ + 40; z += 42) {
    for (const side of [-1, 1]) {
      const lamp = spawnPluginPropMesh('street_lamp', { x: side * (deckW * 0.5 + 0.8), y: baseY, z });
      if (lamp) {
        lamp.root.position.set(side * (deckW * 0.5 + 0.8), baseY, z);
        lamp.root.rotation.y = side > 0 ? Math.PI : 0;
        trackGroup.add(lamp.root);
      }
      if (Math.round(z) % 84 === 12) {
        const sp = sideScenery[(Math.round(z) + (side > 0 ? 1 : 0)) % sideScenery.length];
        const sx = side * (deckW * 0.5 + 17);
        const sy = terrain ? Math.min(baseY - 0.5, sampleTerrainHeight(terrain, sx, z)) : baseY - 1;
        const prop = spawnPluginPropMesh(sp, { x: sx, y: sy, z: z + 10 });
        if (prop) { prop.root.position.set(sx, sy, z + 10); trackGroup.add(prop.root); }
      }
    }
  }
  if (plan.variant !== 'edu') {
    for (let i = 0; i < 4; i++) {
      const bx = (i % 2 === 0 ? -1 : 1) * (deckW * 0.85 + 15);
      const bz = 65 + i * (plan.finishZ * 0.22);
      const balloon = spawnPluginPropMesh('hot_air_balloon', { x: bx, y: baseY + 22, z: bz });
      if (balloon) { balloon.root.position.set(bx, baseY + 22 + (i % 2) * 5, bz); balloon.root.scale.setScalar(1.8); trackGroup.add(balloon.root); }
    }
  }

  // 4. Ramps, Steel Bridge Jumps & Dense Real Plugin Obstacles
  const rampMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.72, metalness: 0.14 });
  const rampLipMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#b45309', emissiveIntensity: 0.28, roughness: 0.35 });
  const bridgeRailMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.18, roughness: 0.4, metalness: 0.65 });
  const barrelMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.45, metalness: 0.35 });

  for (const hz of plan.hazards) {
    if (hz.kind === 'ramp' || hz.kind === 'bridge_jump') {
      const len = getHazardLength(hz, plan);
      const isBridge = hz.kind === 'bridge_jump';
      const wedge = new THREE.Mesh(buildRampWedgeGeo(hz.width, hz.height, len), isBridge ? new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.68, metalness: 0.35 }) : rampMat);
      wedge.position.set(hz.laneX, baseY, hz.z - len);
      wedge.castShadow = true; wedge.receiveShadow = true;
      trackGroup.add(wedge);

      const lip = new THREE.Mesh(new THREE.BoxGeometry(hz.width + 0.12, 0.26, 0.9), isBridge ? bridgeRailMat : rampLipMat);
      lip.position.set(hz.laneX, baseY + hz.height - 0.1, hz.z - 0.35);
      trackGroup.add(lip);

      if (isBridge) {
        for (const s of [-1, 1]) {
          const truss = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.3, len), bridgeRailMat);
          truss.position.set(hz.laneX + s * (hz.width * 0.5 + 0.1), baseY + hz.height * 0.48 + 0.65, hz.z - len * 0.5);
          truss.rotation.x = -Math.atan2(hz.height, len);
          trackGroup.add(truss);
        }
      }
      // Floating glowing stunt ring right along the ballistic flight arc past the crest
      const ring = spawnPluginPropMesh('ring_gate', { x: hz.laneX, y: baseY + hz.height + 3.8, z: hz.z + 10 });
      if (ring) { ring.root.position.set(hz.laneX, baseY + hz.height + 3.8, hz.z + 10); trackGroup.add(ring.root); }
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
      if (hz.propId === 'domino_block' || hz.propId === 'traffic_cone') {
        const grp = new THREE.Group();
        const n = 3;
        for (let k = 0; k < n; k++) {
          const sub = spawnPluginPropMesh(hz.propId, { x: 0, y: 0, z: 0 }, hz.variantId);
          if (sub) { sub.root.position.set((k - 1) * 1.35, 0, k * 0.9); grp.add(sub.root); }
        }
        grp.position.set(hz.laneX, baseY, hz.z);
        trackGroup.add(grp);
        hazardMeshes.set(hz.id, grp);
      } else {
        const rig = spawnPluginPropMesh(hz.propId, { x: hz.laneX, y: baseY, z: hz.z }, hz.variantId);
        if (rig) {
          rig.root.position.set(hz.laneX, baseY, hz.z);
          if (hz.propId === 'swing_gate' || hz.propId === 'color_tunnel') { rig.root.scale.setScalar(hz.propId === 'color_tunnel' ? 1.85 : 1.55); swingGates.push(rig.root); }
          else if (hz.propId === 'barrier') { rig.root.scale.setScalar(1.2); }
          else if (hz.propId === 'trampoline') { rig.root.scale.setScalar(1.1); }
          trackGroup.add(rig.root);
          hazardMeshes.set(hz.id, rig.root);
        }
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
  const finishBanner = new THREE.Mesh(new THREE.BoxGeometry(deckW - 1.2, 2.5, 0.9), new THREE.MeshStandardMaterial({ map: checkerTex, roughness: 0.3 }));
  finishBanner.position.set(0, baseY + 11.2, plan.finishZ);
  trackGroup.add(finishBanner);

  return {
    hazardMeshes, swingGates, adRigs,
    dispose: () => {
      for (const rig of adRigs) rig.dispose();
      for (const tex of eduGateBundle.textures) tex.dispose();
      asphaltTex.dispose(); curbTex.dispose(); checkerTex.dispose();
    },
  };
}
